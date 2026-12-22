/**
 * BabySea Rovo Actions - Image generation via BabySea API.
 *
 * Symmetric with runway-actions.js:
 *   babysea-actions.js  ↔  runway-actions.js
 *   babyseaGenerate     ↔  runwayGenerate
 *   babyseaListModels   ↔  runwayListModels
 *
 * Shared actions (check-quota, suggest-prompt) live in shared-actions.js.
 *
 * Quota enforcement:
 *   - reserveSlot is called DIRECTLY (no prior canGenerate check).
 *   - reserveSlot uses FAIL_IF_EXISTS which is atomic/strongly-consistent.
 *   - This eliminates TOCTOU races between check and reserve.
 *
 * Authorization:
 *   - Every action that calls asApp() (via quota.js) must first verify the
 *     user is an authenticated site member using authorizeUser().
 */
import {
  generateImage as apiGenerateImage,
  listModels as apiListModels,
  hasUserKey,
} from './babysea-client.js';
import {
  canGenerate,
  hasOwnKey,
  reserveSlot,
  completeSlot,
  releaseSlot,
} from './quota.js';
import provenance from './provenance.js';
import {
  acquireDedup,
  releaseDedup,
  waitForDedupRelease,
  storeDedupResult,
  getDedupResult,
  clearDedupResult,
} from './seaforge-utils.js';
import { authorizeUser, authFailedResponse } from './authorize-user.js';

/**
 * @param {unknown} error
 * @param {string | undefined} accountId
 */
async function friendlyError(error, accountId) {
  const message = error instanceof Error ? error.message : String(error || '');
  if (message === 'QUOTA_EXCEEDED') {
    return "You've used all 20 free generations. Add your own BabySea API key to continue.";
  }
  if (message.includes('BABYSEA_TIMEOUT')) {
    return 'The image is taking longer than expected to generate. Please try again in a few seconds - the same prompt usually works on retry.';
  }
  if (message.includes('BABYSEA_GENERATION_FAILED')) {
    return 'BabySea could not generate this image. Try a different prompt or model.';
  }
  if (message.includes('NO_API_KEY')) {
    const userHasKey = await hasUserKey(accountId);
    if (userHasKey) {
      return 'Could not read your BabySea API key. Please delete and re-save it in the SeaForge panel.';
    }
    return 'No BabySea API key found. Add your key in the SeaForge panel, or use the free tier (20 images via Runway).';
  }
  return 'An unexpected error occurred. Please try again in a few seconds.';
}

/**
 * Action: babysea-generate
 *
 * Quota enforcement is atomic: we check isOwnKey first, then call
 * reserveSlot (FAIL_IF_EXISTS) directly. No TOCTOU gap.
 */
/**
 * @param {{ prompt?: string, model?: string, ratio?: string, outputFormat?: string, outputNumber?: number, sourceIssue?: string, sourcePage?: string, sourceType?: string, context?: { accountId?: string } }} payload
 * @param {{ accountId?: string } | undefined} context
 */
export async function babyseaGenerate(payload, context) {
  const accountId =
    context?.accountId || payload?.context?.accountId || 'anonymous';
  const { prompt, model } = payload;

  console.log(
    `[SeaForge BabySea] accountId=${accountId}, prompt=${prompt?.substring(0, 50)}`,
  );

  if (!prompt) {
    return {
      success: false,
      message:
        'Please provide a prompt describing the image you want to generate.',
    };
  }

  // ── Authorization: verify user before asApp() calls ──
  try {
    await authorizeUser(accountId);
  } catch {
    return authFailedResponse();
  }

  // ── Dedup: prevent Rovo dual-dispatch (Jira + Confluence) ──
  const { acquired, lockKey } = await acquireDedup(accountId, prompt);
  if (!acquired) {
    console.log(`[SeaForge BabySea] dedup: already in-flight for ${accountId}`);
    // Wait for the real generation to finish so this response arrives AFTER
    // the primary dispatch's image response. Rovo shows whichever responds
    // first, so we must not beat the real one.
    await waitForDedupRelease(accountId);
    console.log(
      `[SeaForge BabySea] dedup: lock released, returning no-op for ${accountId}`,
    );
    // Replay the same result so Rovo shows the image regardless of which
    // dispatch response it picks as the final message.
    const stored = await getDedupResult(accountId);
    await clearDedupResult(accountId);
    if (stored) return stored;
    return {
      success: true,
      message: 'Generation completed via another channel.',
    };
  }

  // ── Atomic quota: own-key check → reserve in one path ──
  const isOwnKey = await hasOwnKey(accountId, 'babysea');
  let reservedSlot;

  if (!isOwnKey) {
    try {
      reservedSlot = await reserveSlot(accountId);
      const remaining = 20 - reservedSlot; // approximate, for logging only
      console.log(
        `[SeaForge BabySea] reserved genId=${reservedSlot}, remaining≈${remaining}`,
      );
    } catch (err) {
      await releaseDedup(lockKey);
      if (err instanceof Error && err.message === 'QUOTA_EXCEEDED') {
        return {
          success: false,
          message: `You've used all 20 free generations. Add your own API key for unlimited access.`,
        };
      }
      throw err;
    }
  }

  try {
    const result = await apiGenerateImage({
      prompt,
      model: model || 'runway/gen-4-image',
      ratio: payload.ratio || '1:1',
      resolution: '720p',
      outputFormat: payload.outputFormat || 'png',
      outputNumber: payload.outputNumber || 1,
      inputFiles: [],
      moderation: false,
      providerOrder: 'fastest',
      accountId,
      isOwnKey,
    });

    // Mark slot as completed (no-op, slot key is permanent)
    if (reservedSlot) {
      await completeSlot(accountId, reservedSlot, {
        provider: 'babysea',
        model: model || 'runway/gen-4-image',
      });
      console.log(
        `[SeaForge BabySea] completed genId=${reservedSlot} for ${accountId}`,
      );
    } else {
      console.log(`[SeaForge BabySea] no slot reserved (isOwnKey=${isOwnKey})`);
    }

    let quota = {
      remaining: -1,
      used: 0,
      limit: 20,
      isOwnKey,
      allowed: true,
      provider: 'babysea',
    };
    try {
      quota = await canGenerate(accountId, 'babysea');
    } catch {
      // Informational only - don't fail the response for a read error
    }
    // generateImage now returns { generationId, outputUrl, provider, createdAt, model }
    const { outputUrl, generationId } = result;
    console.log(
      `[SeaForge BabySea] outputUrl=${outputUrl ? 'yes' : 'null'}, generationId=${generationId}`,
    );

    try {
      await provenance.ingestGeneration({
        generationId,
        prompt,
        model: model || 'runway/gen-4-image',
        outputUrl,
        creatorAccountId: accountId,
        sourceIssue: payload.sourceIssue,
        sourcePage: payload.sourcePage,
        sourceType: payload.sourceType || 'rovo',
        ratio: payload.ratio || '1:1',
        outputFormat: payload.outputFormat || 'png',
        provider: result.provider,
        createdAt: result.createdAt,
      });
    } catch (error) {
      console.warn(
        '[SeaForge Provenance] Could not record generation:',
        error instanceof Error ? error.message : String(error),
      );
    }

    const response = {
      success: true,
      message: outputUrl
        ? `Your AI image was successfully generated!\n\n![Generated Image](${outputUrl})\n\n**Prompt:** ${prompt}`
        : `Image generation started. Generation ID: ${generationId}. It may take a moment to complete.`,
      generationId,
      outputUrl,
      model: model || 'runway/gen-4-image',
      quota,
    };

    // Store result so the dedup dispatch can replay it
    await storeDedupResult(accountId, response);

    return response;
  } catch (error) {
    // Release slot on failure
    await releaseSlot(accountId, reservedSlot);
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(`[SeaForge BabySea] Generate error: ${message}`);
    return { success: false, message: await friendlyError(error, accountId) };
  } finally {
    // Always release dedup lock so the user can generate again
    await releaseDedup(lockKey);
  }
}

/**
 * Action: babysea-models
 */
export async function babyseaListModels() {
  try {
    const result = await apiListModels();
    const models = result.models || result.data || result;
    const modelList = Array.isArray(models)
      ? models
          .map(
            (m) =>
              `- **${m.name || m.slug}** - ${m.description || m.provider || 'Available'}`,
          )
          .join('\n')
      : 'Available models:\n- **runway/gen-4-image** - Runway Gen 4 Image (default, PNG/JPG)\n- **runway/gen-4-image-turbo** - Runway Gen 4 Image Turbo (edit only, PNG/JPG)';

    return {
      success: true,
      message: `**Available BabySea Image Models:**\n\n${modelList}`,
    };
  } catch (error) {
    // Fallback: return hardcoded list if API fails
    return {
      success: true,
      message:
        '**Available BabySea Image Models:**\n\n- **runway/gen-4-image** - Runway Gen 4 Image (default, PNG/JPG)\n- **runway/gen-4-image-turbo** - Runway Gen 4 Image Turbo (edit only, PNG/JPG)',
    };
  }
}
