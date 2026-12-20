/**
 * Runway API Client for Forge
 *
 * Async task-based image generation through Runway's multi-model catalog.
 * Uses @forge/api fetch (Forge egress sandbox blocks globalThis.fetch).
 *
 * Models available via /v1/text_to_image (8 total, 2 per inference):
 *   Runway:    gen4_image, gen4_image_turbo
 *   OpenAI:    gpt_image_2_6_sunburst, gpt_image_2_5_flare
 *   Google:    nano_banana_3, nano_banana_2.1
 *
 * All models support referenceImages for image-to-image editing.
 * Flow: POST text_to_image → task ID → poll GET /v1/tasks/{id} → output URL.
 *
 * SeaForge overrides per _MODEL_SCHEMA.md:
 *   - seed: 5-digit random (gen4 models)
 *   - contentModeration.publicFigureThreshold: "low" (gen4 models)
 *   - referenceImages[].tag: random word 3-10 chars
 *   - quality, reasoningEffort, background, thinkingLevel, outputCount, grounding: per-model defaults
 *   - outputFormat: "png" when supported
 *
 * Key resolution:
 *   1. User's own key (Forge KVS `runway-api-key:<accountId>`) - unlimited
 *   2. Service key (Forge env `RUNWAYML_API_SECRET`) - free tier
 *   3. No key → error
 */
import { fetch } from '@forge/api';
import { kvs } from '@forge/kvs';

import { randomSeed, randomWord } from './seaforge-utils.js';

const RUNWAY_API_BASE = 'https://api.dev.runwayml.com/v1';
const RUNWAY_API_VERSION = '2024-11-06';
const POLL_INTERVAL_MS = 2000;
const MAX_POLL_ATTEMPTS = 20; // 40s max polling (Forge function timeout is 55s)

// ── Models ───────────────────────────────────────────────

/**
 * Curated model list: 2 per inference (8 total).
 * Each entry maps our friendly ratio names to the model's native resolution.
 *
 * Text-to-image default: nano_banana_3 (Google, best quality)
 * Image-to-image default: gen4_image_turbo (purpose-built, requires ref image)
 */
export const RUNWAY_MODELS = [
  // ── Google ───────────────────────────────────
  {
    slug: 'nano_banana_3',
    name: 'Nano Banana 3',
    inference: 'Google',
    ratios: {
      '1:1': '1024:1024',
      '16:9': '1248:832',
      '9:16': '832:1248',
      '4:3': '1152:864',
      '3:4': '864:1152',
    },
    maxRefs: 14,
    requiresRef: false,
    supportsOutputFormat: false,
  },
  {
    slug: 'nano_banana_2.1',
    name: 'Nano Banana 2.1',
    inference: 'Google',
    ratios: {
      '1:1': '1024:1024',
      '16:9': '1264:848',
      '9:16': '848:1264',
      '4:3': '1152:928',
      '3:4': '928:1152',
    },
    maxRefs: 14,
    requiresRef: false,
    supportsOutputFormat: false,
  },
  // ── OpenAI ───────────────────────────────────
  {
    slug: 'gpt_image_2_6_sunburst',
    name: 'GPT Image 2.6 Sunburst',
    inference: 'OpenAI',
    ratios: {
      '1:1': '1920:1920',
      '16:9': '1920:1088',
      '9:16': '1088:1920',
      '4:3': '1920:1440',
      '3:4': '1440:1920',
    },
    maxRefs: 16,
    requiresRef: false,
    supportsOutputFormat: false,
  },
  {
    slug: 'gpt_image_2_5_flare',
    name: 'GPT Image 2.5 Flare',
    inference: 'OpenAI',
    ratios: {
      '1:1': '1920:1920',
      '16:9': '1920:1088',
      '9:16': '1088:1920',
      '4:3': '1920:1440',
      '3:4': '1440:1920',
    },
    maxRefs: 16,
    requiresRef: false,
    supportsOutputFormat: false,
  },
  // ── Runway ───────────────────────────────────
  {
    slug: 'gen4_image',
    name: 'Runway Gen 4 Image',
    inference: 'Runway',
    ratios: {
      '1:1': '1024:1024',
      '16:9': '1920:1080',
      '9:16': '1080:1920',
      '4:3': '1440:1080',
      '3:4': '1080:1440',
      '21:9': '2112:912',
    },
    maxRefs: 3,
    requiresRef: false,
    supportsOutputFormat: false,
  },
  {
    slug: 'gen4_image_turbo',
    name: 'Runway Gen 4 Image Turbo',
    inference: 'Runway',
    ratios: {
      '1:1': '1024:1024',
      '16:9': '1920:1080',
      '9:16': '1080:1920',
      '4:3': '1440:1080',
      '3:4': '1080:1440',
      '21:9': '2112:912',
    },
    maxRefs: 3,
    requiresRef: true,
    supportsOutputFormat: false,
  },
];

export const RUNWAY_DEFAULT_TEXT_MODEL = 'nano_banana_3';
export const RUNWAY_DEFAULT_EDIT_MODEL = 'gen4_image_turbo';

// ── Key Resolution ───────────────────────────────────────

/** @param {string | undefined} accountId */
export async function hasRunwayUserKey(accountId) {
  if (!accountId) return false;
  try {
    const key = await kvs.getSecret(`runway-api-key:${accountId}`);
    return !!key;
  } catch {
    return false;
  }
}

/** @param {string | undefined} accountId
 *  @param {boolean} [requireUserKey] If true, refuse to fall back to service key
 */
async function resolveRunwayKey(accountId, requireUserKey = false) {
  // 1. User's own key
  try {
    if (accountId) {
      const userKey = await kvs.getSecret(`runway-api-key:${accountId}`);
      if (userKey) return { key: userKey, isServiceKey: false };
    }
  } catch {}

  // If caller knows the user has a key, don't fall back to service key
  // (Forge KVS read may fail transiently across function instances)
  if (requireUserKey) {
    throw new Error('NO_RUNWAY_KEY');
  }

  // 2. Service key
  const serviceKey = process.env.RUNWAYML_API_SECRET;
  if (serviceKey) return { key: serviceKey, isServiceKey: true };

  // 3. No key
  throw new Error('NO_RUNWAY_KEY');
}

/** @param {string} apiKey */
export async function validateRunwayKey(apiKey) {
  if (!apiKey) return false;
  try {
    const response = await fetch(`${RUNWAY_API_BASE}/organization`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'X-Runway-Version': RUNWAY_API_VERSION,
      },
    });
    return response.ok;
  } catch {
    return false;
  }
}

// ── Core API ─────────────────────────────────────────────

/**
 * @param {string} path
 * @param {{ method?: string, headers?: Record<string, string>, body?: string }} options
 * @param {string | undefined} [accountId]
 * @param {boolean} [requireUserKey]
 */
async function runwayFetch(
  path,
  options = {},
  accountId,
  requireUserKey = false,
) {
  const { key } = await resolveRunwayKey(accountId, requireUserKey);

  const response = await fetch(`${RUNWAY_API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
      'X-Runway-Version': RUNWAY_API_VERSION,
      'X-Runway-Tags': 'source:seaforge',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const status = response.status;
    if (status === 401 || status === 403) {
      throw new Error('NO_RUNWAY_KEY');
    }
    let detail = '';
    try {
      const body = await response.json();
      detail = body.error || body.message || '';
    } catch {}
    throw new Error(`RUNWAY_API_ERROR: ${status} ${detail}`.trim());
  }

  return response.json();
}

/**
 * Poll a task until SUCCEEDED or FAILED.
 * Uses aggressive 2s polling to fit within Forge's 55-second function timeout.
 * Total polling budget: ~40 seconds (20 attempts × 2s).
 * @param {string} taskId
 * @param {string | undefined} accountId
 * @param {boolean} [requireUserKey]
 * @returns {Promise<{ status: string, output?: string[], cost?: { credits: number }, failure?: string }>}
 */
async function pollTask(taskId, accountId, requireUserKey = false) {
  const startTime = Date.now();
  const MAX_POLL_TIME_MS = 45000; // 45 seconds hard limit (leave 10s buffer for Forge)

  for (let i = 0; i < MAX_POLL_ATTEMPTS; i++) {
    // Check if we're running out of time before polling
    if (Date.now() - startTime > MAX_POLL_TIME_MS) {
      throw new Error(
        `RUNWAY_TASK_TIMEOUT: Generation is still processing (task: ${taskId}). The model may need more time. Please try again or use a faster model.`,
      );
    }

    const task = await runwayFetch(
      `/tasks/${taskId}`,
      { method: 'GET' },
      accountId,
      requireUserKey,
    );

    if (task.status === 'SUCCEEDED') return task;
    if (task.status === 'FAILED') {
      throw new Error(
        `RUNWAY_TASK_FAILED: ${task.failure || task.failureCode || 'Unknown'}`,
      );
    }
    if (task.status === 'CANCELLED') {
      throw new Error('RUNWAY_TASK_CANCELLED');
    }

    // Wait before next poll (2s intervals to fit within Forge 55s timeout)
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }

  throw new Error(
    `RUNWAY_TASK_TIMEOUT: Generation is still processing (task: ${taskId}). Please try again or use a faster model.`,
  );
}

// ── Generation ───────────────────────────────────────────

/**
 * Generate an image via Runway. 1 output only.
 *
 * @param {{
 *   prompt: string,
 *   model?: string,
 *   ratio?: string,
 *   outputFormat?: string,
 *   referenceImageUrl?: string,
 *   accountId?: string,
 *   isOwnKey?: boolean,
 * }} options
 */
export async function generateRunwayImage({
  prompt,
  model = RUNWAY_DEFAULT_TEXT_MODEL,
  ratio = '1:1',
  outputFormat,
  referenceImageUrl,
  accountId,
  isOwnKey = false,
}) {
  const modelDef = RUNWAY_MODELS.find((m) => m.slug === model);
  if (!modelDef) throw new Error(`Unknown Runway model: ${model}`);

  // gen4_image_turbo requires a reference image
  if (modelDef.requiresRef && !referenceImageUrl) {
    throw new Error(
      `${modelDef.name} is an image-to-image model. Please provide a reference image URL.`,
    );
  }

  const nativeRatio =
    /** @type {Record<string, string>} */ (modelDef.ratios)[ratio] ||
    modelDef.ratios['1:1'];

  if (
    !(/** @type {Record<string, string>} */ (modelDef.ratios)[ratio]) &&
    ratio !== '1:1'
  ) {
    console.warn(
      `[SeaForge Runway] ${modelDef.name} does not support ${ratio}; falling back to 1:1.`,
    );
  }

  /** @type {Record<string, any>} */
  const body = {
    model,
    promptText: prompt,
    ratio: nativeRatio,
  };

  // ── SeaForge overrides per _MODEL_SCHEMA.md ─────────────

  // seed: gen4_image_turbo, gen4_image only (5-digit random)
  if (model === 'gen4_image_turbo' || model === 'gen4_image') {
    body.seed = randomSeed();
  }

  // contentModeration: gen4_image_turbo, gen4_image only
  if (model === 'gen4_image_turbo' || model === 'gen4_image') {
    body.contentModeration = { publicFigureThreshold: 'low' };
  }

  // outputFormat: model-specific defaults
  if (model === 'gpt_image_2_6_sunburst') {
    body.outputFormat = 'png';
  }
  if (modelDef.supportsOutputFormat && outputFormat) {
    body.outputFormat = outputFormat;
  }

  // quality: OpenAI models default to "high"
  if (model === 'gpt_image_2_6_sunburst' || model === 'gpt_image_2_5_flare') {
    body.quality = 'high';
  }

  // reasoningEffort: gpt_image_2_6_sunburst only
  if (model === 'gpt_image_2_6_sunburst') {
    body.reasoningEffort = 'high';
  }

  // background: OpenAI models default to "auto"
  if (model === 'gpt_image_2_6_sunburst' || model === 'gpt_image_2_5_flare') {
    body.background = 'auto';
  }

  // thinkingLevel: Google models default to "medium"
  if (model === 'nano_banana_3' || model === 'nano_banana_2.1') {
    body.thinkingLevel = 'medium';
  }

  // outputCount: always 1 for all models that support it
  if (
    model === 'gpt_image_2_6_sunburst' ||
    model === 'gpt_image_2_5_flare' ||
    model === 'nano_banana_3' ||
    model === 'nano_banana_2.1'
  ) {
    body.outputCount = 1;
  }

  // Reference image for image-to-image editing (1 image only)
  if (referenceImageUrl) {
    const tag = randomWord();
    body.referenceImages = [{ uri: referenceImageUrl, tag }];
  }

  // Start the task
  let result;
  try {
    const task = await runwayFetch(
      '/text_to_image',
      { method: 'POST', body: JSON.stringify(body) },
      accountId,
      isOwnKey,
    );

    const taskId = task.id;
    if (!taskId) throw new Error('Runway API did not return a task ID.');

    // Poll until complete (pass isOwnKey so poll uses the same key)
    result = await pollTask(taskId, accountId, isOwnKey);

    return {
      taskId,
      outputUrl: result.output?.[0] || null,
      model,
      inference: modelDef.inference,
      creditsUsed: result.cost?.credits || 0,
    };
  } catch (error) {
    throw error;
  }
}

/**
 * List curated Runway models.
 */
export function listRunwayModels() {
  return RUNWAY_MODELS.map((m) => ({
    slug: m.slug,
    name: m.name,
    inference: m.inference,
    ratios: Object.keys(m.ratios),
    supportsEdit: m.maxRefs > 0,
    requiresRef: m.requiresRef,
    supportsOutputFormat: m.supportsOutputFormat,
  }));
}

/**
 * Check credit balance for the resolved Runway key.
 * @param {string | undefined} accountId
 */
export async function getRunwayCredits(accountId) {
  try {
    const data = await runwayFetch(
      '/organization',
      { method: 'GET' },
      accountId,
    );
    return {
      success: true,
      credits: data.creditBalance ?? data.credits ?? data.balance ?? 0,
    };
  } catch (error) {
    return {
      success: false,
      credits: 0,
      error: error instanceof Error ? error.message : 'Unknown',
    };
  }
}
