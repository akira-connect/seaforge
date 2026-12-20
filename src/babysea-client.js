/**
 * BabySea API Client for Forge
 *
 * Uses the same API contract as the `babysea` SDK (npm: babysea@2.1.0)
 * but through @forge/api fetch, since Forge's egress sandbox blocks
 * direct globalThis.fetch used by the SDK internally.
 *
 * API key resolution:
 * 1. User's own key (Forge KVS `babysea-api-key:<accountId>`) - unlimited
 * 2. Service key (Forge env `BABYSEA_API_KEY`) - 20 free images per user
 * 3. No key → error
 *
 * Free-tier tracking is handled by the unified quota system in quota.js.
 * This client only resolves API keys and makes HTTP calls.
 */
import { fetch } from '@forge/api';
import { kvs } from '@forge/kvs';

import { randomSeed } from './seaforge-utils.js';

const BABYSEA_API_BASE = process.env.BABYSEA_API_BASE_URL
  ? `${process.env.BABYSEA_API_BASE_URL}/v1`
  : 'https://api.us.babysea.ai/v1';
const POLL_INTERVAL_MS = 2000;
const MAX_POLL_ATTEMPTS = 20; // 40s max polling (Forge function timeout is 55s)

// ── Key Resolution ───────────────────────────────────────

/**
 * Check if user has their own API key set.
 */
/** @param {string | undefined} accountId */
export async function hasUserKey(accountId) {
  if (!accountId) return false;

  try {
    const key = await kvs.getSecret(`babysea-api-key:${accountId}`);
    return !!key;
  } catch {
    return false;
  }
}

/**
 * Get the API key to use. User key takes priority over service key.
 * Returns { key, isServiceKey } so caller knows if quota applies.
 */
/**
 * @param {string | undefined} accountId
 * @param {boolean} [requireUserKey] If true, refuse to fall back to service key
 */
async function resolveApiKey(accountId, requireUserKey = false) {
  // 1. User's own key (unlimited)
  try {
    if (accountId) {
      const userKey = await kvs.getSecret(`babysea-api-key:${accountId}`);
      if (userKey) return { key: userKey, isServiceKey: false };
    }
  } catch {}

  // If caller knows the user has a key, don't fall back to service key
  // (Forge KVS read may fail transiently across function instances)
  if (requireUserKey) {
    throw new Error('NO_API_KEY');
  }

  // 2. Service key (free tier, quota-limited)
  const serviceKey = process.env.BABYSEA_API_KEY;
  if (serviceKey) return { key: serviceKey, isServiceKey: true };

  // 3. No key
  throw new Error('NO_API_KEY');
}

// ── API Calls ────────────────────────────────────────────

/**
 * @param {string} path
 * @param {{ method?: string, headers?: Record<string, string>, body?: string }} options
 * @param {string | undefined} [accountId]
 * @param {boolean} [requireUserKey]
 */
async function babyseaFetch(
  path,
  options = {},
  accountId,
  requireUserKey = false,
) {
  const { key } = await resolveApiKey(accountId, requireUserKey);

  const response = await fetch(`${BABYSEA_API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
      'User-Agent': 'SeaForge/8.23.0 (Atlassian Forge App)',
      'X-BabySea-SDK-Name': 'seaforge',
      'X-BabySea-SDK-Version': '2.1.0',
      'X-BabySea-SDK-Runtime': 'forge',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const status = response.status;
    if (status === 401 || status === 403) {
      throw new Error('NO_API_KEY');
    }
    let detail = '';
    try {
      const body = await response.json();
      detail = body.error?.message || body.message || body.error || '';
    } catch {}
    throw new Error(`BABYSEA_API_ERROR: ${status} ${detail}`.trim());
  }

  return response.json();
}

// ── Polling ──────────────────────────────────────────────

/**
 * Poll a BabySea generation until succeeded or failed.
 * BabySea flow: POST → generation_initialized → poll GET until generation_status === 'succeeded'.
 * @param {string} generationId
 * @param {string | undefined} accountId
 */
async function pollGeneration(generationId, accountId, isOwnKey = false) {
  const startTime = Date.now();
  const MAX_POLL_TIME_MS = 45000; // 45s hard limit (leave 10s buffer for Forge)

  for (let i = 0; i < MAX_POLL_ATTEMPTS; i++) {
    if (Date.now() - startTime > MAX_POLL_TIME_MS) {
      throw new Error(
        `BABYSEA_TIMEOUT: Generation is still processing (id: ${generationId}). Please try again.`,
      );
    }

    const result = await babyseaFetch(
      `/content/${generationId}`,
      { method: 'GET' },
      accountId,
      isOwnKey,
    );

    const gen = result.data || result;

    if (gen.generation_status === 'succeeded') return gen;
    if (gen.generation_status === 'failed') {
      throw new Error(
        `BABYSEA_GENERATION_FAILED: ${gen.generation_error || 'Unknown error'}`,
      );
    }

    // Wait before next poll
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }

  throw new Error(
    `BABYSEA_TIMEOUT: Generation is still processing (id: ${generationId}). Please try again.`,
  );
}

// ── Generation ───────────────────────────────────────────

/**
 * Generate an image. POST to initialize, then poll until complete.
 *
 * BabySea unified schema (generation_* fields):
 * - generation_prompt        (required) text prompt
 * - generation_ratio          (optional) '1:1', '3:4', '4:3', '9:16', '16:9', '21:9'
 * - generation_output_format  (optional) 'png' or 'jpg'
 */
/**
 * @param {{ prompt: string, model?: string, ratio?: string, size?: string, outputFormat?: string, outputNumber?: number, inputFiles?: string[], moderation?: boolean, seed?: number, resolution?: string, providerOrder?: string, accountId?: string, isOwnKey?: boolean }} options
 */
export async function generateImage({
  prompt,
  model = 'runway/gen-4-image',
  ratio = '16:9',
  size,
  outputFormat = 'png',
  outputNumber = 1,
  inputFiles = [],
  moderation = false,
  seed,
  resolution = '720p',
  providerOrder = 'fastest',
  accountId,
  isOwnKey = false,
}) {
  // 1. POST to initialize generation (use own key only when confirmed)
  const initResult = await babyseaFetch(
    `/generate/image/${model}`,
    {
      method: 'POST',
      body: JSON.stringify({
        generation_prompt: prompt,
        generation_ratio: ratio,
        generation_output_format: outputFormat,
        generation_output_number: outputNumber,
        generation_input_file: inputFiles,
        ...(size ? { generation_size: size } : {}),
        ...(resolution ? { generation_resolution: resolution } : {}),
        generation_moderation: moderation,
        generation_seed: seed !== undefined ? seed : randomSeed(),
        generation_provider_order: providerOrder,
      }),
    },
    accountId,
    isOwnKey,
  );

  const initData = initResult.data || initResult;
  const generationId = initData.generation_id;
  if (!generationId) {
    throw new Error('BabySea API did not return a generation ID.');
  }

  console.log(
    `[SeaForge BabySea] generation initialized, id=${generationId}, polling...`,
  );

  // 2. Poll until complete (pass isOwnKey so poll uses the same key)
  const completed = await pollGeneration(generationId, accountId, isOwnKey);

  return {
    generationId,
    outputUrl: completed.generation_output_file?.[0] || null,
    provider:
      completed.generation_provider_used ||
      completed.generation_provider ||
      'babysea',
    createdAt: completed.generation_created_at || completed.created_at,
    model,
  };
}

/**
 * List available models.
 */
export async function listModels() {
  return babyseaFetch('/health/inference/models', { method: 'GET' });
}

/** @param {string} apiKey */
export async function validateApiKey(apiKey) {
  if (!apiKey) return false;
  try {
    const response = await fetch(
      `${BABYSEA_API_BASE}/health/inference/models`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'User-Agent': 'SeaForge/8.23.0 (Atlassian Forge App)',
        },
      },
    );
    return response.ok;
  } catch {
    return false;
  }
}
