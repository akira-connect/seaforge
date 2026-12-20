/**
 * Shared Rovo Agent Actions - Provider-agnostic tools.
 *
 * These actions are NOT tied to any specific provider (Runway or BabySea).
 * They read from the unified quota system and provider preference.
 *
 * Authorization: every action that calls asApp() (via quota.js) must first
 * verify the user is an authenticated site member using authorizeUser().
 */
import { canGenerate, getProvider } from './quota.js';
import promptBuilder from './prompt-builder.js';
import { authorizeUser, authFailedResponse } from './authorize-user.js';

/**
 * Action: check-quota
 * Check active provider, remaining free generations, and API key status.
 * The agent calls this FIRST to know which generation tool to use.
 */
/**
 * @param {Record<string, any>} payload
 * @param {{ accountId?: string } | undefined} context
 */
export async function checkQuota(payload, context) {
  // Forge action handlers: accountId lives at payload.context.accountId
  const accountId =
    context?.accountId || payload?.context?.accountId || 'anonymous';

  // ── Authorization: verify user before asApp() calls ──
  try {
    await authorizeUser(accountId);
  } catch {
    return authFailedResponse();
  }

  try {
    const activeProvider = await getProvider(accountId);
    const quota = await canGenerate(accountId, activeProvider);

    const providerLabel = activeProvider === 'runway' ? 'Runway' : 'BabySea';
    const toolName =
      activeProvider === 'runway' ? 'runway-generate' : 'babysea-generate';

    if (quota.isOwnKey) {
      return {
        success: true,
        message: `🔑 Active provider: **${providerLabel}** (use ${toolName}). You are using your own API key. You have **unlimited** generations.`,
      };
    }

    if (quota.allowed) {
      return {
        success: true,
        message: `🖼️ Active provider: **${providerLabel}** (use ${toolName}). You have **${quota.remaining}** of **${quota.limit}** free generations remaining (shared across all providers).\n\nAdd your own API key in the SeaForge panel for unlimited access.`,
      };
    }

    return {
      success: true,
      message: `Active provider: **${providerLabel}** (use ${toolName}). You've used all **${quota.limit}** free generations.\n\nTo continue, add your own API key in the SeaForge panel for unlimited access.`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        'Unable to check quota. Try generating an image to see your status.',
    };
  }
}

/**
 * Action: suggest-prompt
 * Suggest a detailed image generation prompt based on context.
 */
/**
 * @param {{ context?: string, style?: string }} payload
 */
export async function suggestPrompt(payload) {
  try {
    return promptBuilder.buildPrompt(payload?.context, payload?.style);
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : 'Could not build prompt suggestion.',
    };
  }
}
