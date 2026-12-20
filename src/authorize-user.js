/**
 * User Authorization for SeaForge
 *
 * Verifies the calling user is an authenticated Atlassian site member
 * BEFORE making any `asApp()` REST API calls (app properties, etc.).
 *
 * Required by Atlassian EcoScanner:
 *   "Use the authorize API or manually authorize the user via the
 *    product REST APIs."
 *
 * Strategy: call `GET /rest/api/3/myself` via `asUser()`. If the user
 * is not authenticated or not a valid site member, the call returns a
 * non-200 status or throws. This is a lightweight check (~50ms) that
 * confirms the Forge invocation context carries a real user principal.
 *
 * @module authorize-user
 */
import api, { route } from '@forge/api';

/**
 * Verify the current user is an authenticated Atlassian site member.
 * Must be called in every action handler BEFORE any `asApp()` call.
 *
 * @param {string | undefined} accountId - The accountId from the action context
 * @returns {Promise<string>} The verified accountId
 * @throws {Error} AUTH_REQUIRED if the user cannot be verified
 */
export async function authorizeUser(accountId) {
  if (!accountId || accountId === 'anonymous') {
    throw new Error('AUTH_REQUIRED');
  }

  try {
    const res = await api.asUser().requestJira(route`/rest/api/3/myself`, {
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      console.warn(
        `[SeaForge Auth] asUser /myself returned ${res.status} for ${accountId}`,
      );
      throw new Error('AUTH_REQUIRED');
    }

    const user = await res.json();

    // Verify the accountId matches the authenticated user
    if (user.accountId && user.accountId !== accountId) {
      console.warn(
        `[SeaForge Auth] accountId mismatch: context=${accountId}, myself=${user.accountId}`,
      );
      throw new Error('AUTH_REQUIRED');
    }

    return accountId;
  } catch (error) {
    if (error instanceof Error && error.message === 'AUTH_REQUIRED') {
      throw error;
    }
    // Any other error (network, proxy, etc.) also means we can't verify
    console.warn(
      `[SeaForge Auth] Authorization check failed for ${accountId}:`,
      error instanceof Error ? error.message : String(error),
    );
    throw new Error('AUTH_REQUIRED');
  }
}

/**
 * Friendly error message for authorization failures.
 * @returns {{ success: false, message: string }}
 */
export function authFailedResponse() {
  return {
    success: false,
    message:
      'You must be signed in to an Atlassian site to use SeaForge. Please check your permissions and try again.',
  };
}
