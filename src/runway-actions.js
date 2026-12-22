/**
 * Runway Rovo Actions - Multi-model image generation via Runway API.
 *
 * Models (6 total, 2 per inference):
 *   Google:    nano_banana_3, nano_banana_2.1
 *   OpenAI:    gpt_image_2_6_sunburst, gpt_image_2_5_flare
 *   Runway:    gen4_image, gen4_image_turbo
 *
 * All actions return { success, message } for Rovo conversation display.
 *
 * Quota enforcement:
 *   - reserveSlot is called DIRECTLY (no prior canGenerate check).
 *   - reserveSlot uses FAIL_IF_EXISTS which is atomic/strongly-consistent.
 *   - This eliminates TOCTOU races between check and reserve.
 *
 * Authorization:
 *   - Every action that calls asApp() (via quota.js) must first verify the
 *     user is an authenticated site member using authorizeUser().
 *
 * Dedup:
 *   - Rovo dispatches actions to both Jira and Confluence installations.
 *   - acquireDedup() prevents the second call from generating + burning quota.
 */
import provenance from './provenance.js';
import { hasOwnKey, reserveSlot, completeSlot, releaseSlot } from './quota.js';
import {
  RUNWAY_DEFAULT_TEXT_MODEL,
  generateRunwayImage,
  hasRunwayUserKey,
  listRunwayModels,
} from './runway-client.js';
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
 * Friendly error matching BabySea's 2-error pattern.
 * @param {unknown} error @param {string | undefined} accountId
 */
async function friendlyRunwayError(error, accountId) {
  const message = error instanceof Error ? error.message : String(error || '');
  if (message.includes('RUNWAY_TASK_TIMEOUT')) {
    return 'The image is taking longer than expected to generate. Runway servers may be busy. Please try again in a few seconds - the same prompt usually works on retry.';
  }
  if (message.includes('RUNWAY_TASK_FAILED')) {
    return 'Runway could not generate this image. Try a different prompt or model.';
  }
  if (message.includes('RUNWAY_TASK_CANCELLED')) {
    return 'The generation was cancelled. Please try again.';
  }
  if (message.includes('NO_RUNWAY_KEY')) {
    const userHasKey = await hasRunwayUserKey(accountId);
    if (userHasKey) {
      return 'Could not read your Runway API key. Please delete and re-save it in the SeaForge panel.';
    }
    return 'No Runway API key found. Add your key in the SeaForge panel, or use the free tier (20 images).';
  }
  if (message.includes('requires a reference image')) {
    return message;
  }
  return 'An unexpected error occurred. Please try again in a few seconds.';
}

/**
 * Action: runway-generate
 *
 * Quota enforcement is atomic: we check isOwnKey first, then call
 * reserveSlot (FAIL_IF_EXISTS) directly. No TOCTOU gap.
 *
 * @param {{ prompt?: string, model?: string, ratio?: string, outputFormat?: string, referenceImageUrl?: string, sourceIssue?: string, sourcePage?: string, sourceType?: string, context?: { accountId?: string } }} payload
 * @param {{ accountId?: string } | undefined} context
 */
export async function runwayGenerate(payload, context) {
  const accountId =
    context?.accountId || payload?.context?.accountId || 'anonymous';
  const { prompt, model } = payload;

  console.log(
    `[SeaForge Runway] accountId=${accountId}, prompt=${prompt?.substring(0, 50)}`,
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
    console.log(`[SeaForge Runway] dedup: already in-flight for ${accountId}`);
    // Wait for the real generation to finish so this response arrives AFTER
    // the primary dispatch's image response. Rovo shows whichever responds
    // first, so we must not beat the real one.
    await waitForDedupRelease(accountId);
    console.log(
      `[SeaForge Runway] dedup: lock released, returning no-op for ${accountId}`,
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
  const isOwnKey = await hasOwnKey(accountId, 'runway');
  let reservedSlot;

  if (!isOwnKey) {
    try {
      reservedSlot = await reserveSlot(accountId);
      // Read remaining for logging (informational, not a gate)
      const remaining = 20 - reservedSlot; // approximate, for logging only
      console.log(
        `[SeaForge Runway] reserved genId=${reservedSlot}, remaining≈${remaining}`,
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
  } else {
    console.log(`[SeaForge Runway] isOwnKey=true, skipping quota`);
  }

  try {
    const result = await generateRunwayImage({
      prompt,
      model: model || RUNWAY_DEFAULT_TEXT_MODEL,
      ratio: payload.ratio || '1:1',
      outputFormat: payload.outputFormat,
      referenceImageUrl: payload.referenceImageUrl,
      accountId,
      isOwnKey,
    });

    // Mark slot as completed (no-op, slot key is permanent)
    if (reservedSlot) {
      await completeSlot(accountId, reservedSlot, {
        provider: 'runway',
        model: result.model || model || RUNWAY_DEFAULT_TEXT_MODEL,
      });
      console.log(
        `[SeaForge Runway] completed genId=${reservedSlot} for ${accountId}`,
      );
    } else {
      console.log(`[SeaForge Runway] no slot reserved (isOwnKey=${isOwnKey})`);
    }

    // Record provenance
    try {
      await provenance.ingestGeneration({
        generationId: result.taskId,
        prompt,
        model: result.model,
        outputUrl: result.outputUrl || undefined,
        creatorAccountId: accountId,
        sourceIssue: payload.sourceIssue,
        sourcePage: payload.sourcePage,
        sourceType: payload.sourceType || 'rovo',
        ratio: payload.ratio || '1:1',
        outputFormat: payload.outputFormat || 'png',
        provider: `runway:${result.inference}`,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      console.warn(
        '[SeaForge Provenance] Could not record Runway generation:',
        err instanceof Error ? err.message : String(err),
      );
    }

    const response = {
      success: true,
      message: result.outputUrl
        ? `Your AI image was successfully generated!\n\n![Generated Image](${result.outputUrl})\n\n**Prompt:** ${prompt}`
        : `Runway generation started (task: ${result.taskId}). Processing...`,
      taskId: result.taskId,
      outputUrl: result.outputUrl,
      model: result.model,
      inference: result.inference,
    };

    // Store result so the dedup dispatch can replay it
    await storeDedupResult(accountId, response);

    return response;
  } catch (error) {
    // Release slot on failure
    await releaseSlot(accountId, reservedSlot);
    console.error(
      `[SeaForge Runway] Generate error:`,
      error instanceof Error ? error.message : String(error),
    );
    return {
      success: false,
      message: await friendlyRunwayError(error, accountId),
    };
  } finally {
    // Always release dedup lock so the user can generate again
    await releaseDedup(lockKey);
  }
}

/**
 * Action: runway-models
 */
export async function runwayListModels() {
  const models = listRunwayModels();
  const list = models
    .map(
      (m) =>
        `- **${m.name}** (\`${m.slug}\`) - ${m.inference} | Edit: ${m.supportsEdit ? '✅' : '❌'}${m.requiresRef ? ' (requires reference image)' : ''}`,
    )
    .join('\n');

  return {
    success: true,
    message: `**Runway Image Models (via Runway API):**\n\n${list}`,
  };
}
