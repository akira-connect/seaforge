/**
 * SeaForge Utilities
 *
 * Random generators and helpers used by both Runway and BabySea clients.
 * Values here match the _MODEL_SCHEMA.md Execution column exactly.
 */
import { kvs } from '@forge/kvs';

// ── Random Seed ──────────────────────────────────────────

/**
 * Generate a random 5-digit seed number.
 * Range: 10000-99999 (always exactly 5 digits).
 * Used for: Runway `seed`, BabySea `generation_seed`.
 * @returns {number}
 */
export function randomSeed() {
  return Math.floor(Math.random() * 90000) + 10000;
}

// ── Random Word ──────────────────────────────────────────

const WORD_CHARS = 'abcdefghijklmnopqrstuvwxyz';

/**
 * Generate a random word 3-10 characters.
 * Starts with a letter, uses only lowercase letters.
 * Satisfies Runway's tag pattern: ^[a-zA-Z][a-zA-Z0-9_]+$
 * Used for: Runway `referenceImages[].tag`.
 * @returns {string}
 */
export function randomWord() {
  const length = Math.floor(Math.random() * 8) + 3; // 3-10
  let word = '';
  for (let i = 0; i < length; i++) {
    word += WORD_CHARS[Math.floor(Math.random() * WORD_CHARS.length)];
  }
  return word;
}

// ── Dedup Lock ───────────────────────────────────────────
//
// Rovo dispatches the same action to both Jira and Confluence
// installations simultaneously. The dual-dispatch gap can be 20-30s+
// (not 1-5s as originally assumed), so time-bucket dedup breaks.
//
// Strategy: single lock per accountId with TTL-based expiry.
//   Key: `sf:dedup:{accountId}`
//   - First call wins the lock via FAIL_IF_EXISTS → generates
//   - Second call sees existing lock → returns "already in progress"
//   - Lock is released in `finally` after generation completes
//   - Stale locks (from crashed functions) auto-expire after 60s
//     by checking the timestamp on read

const DEDUP_LOCK_TTL_MS = 60_000; // 60s safety TTL for crashed functions

/**
 * Try to acquire a dedup lock. Returns true if this caller won the lock.
 *
 * Lock is per-accountId (not per-prompt) because Rovo's dual-dispatch
 * sends different prompt wording from Jira vs Confluence for the same
 * user request.
 *
 * @param {string} accountId
 * @param {string} _prompt - unused (kept for caller API compat)
 * @returns {Promise<{ acquired: boolean, lockKey: string }>}
 */
export async function acquireDedup(accountId, _prompt) {
  const lockKey = `sf:dedup:${accountId}`;

  try {
    // Fast path: atomic set - if no lock exists, we win
    await kvs.set(lockKey, { ts: Date.now() }, { keyPolicy: 'FAIL_IF_EXISTS' });
    return { acquired: true, lockKey };
  } catch {
    // Lock exists - check if it's stale (crashed function that never released)
    try {
      const existing = await kvs.get(lockKey);
      if (existing?.ts && Date.now() - existing.ts > DEDUP_LOCK_TTL_MS) {
        // Stale. Overwrite unconditionally - worst case in a race, two
        // callers both overwrite a stale lock, but this only happens
        // during crash recovery, not normal dual-dispatch.
        await kvs.set(lockKey, { ts: Date.now() });
        return { acquired: true, lockKey };
      }
    } catch {
      // Can't read existing lock - treat as held
    }
    return { acquired: false, lockKey };
  }
}

/**
 * Release a dedup lock after generation completes (success or failure).
 * @param {string} lockKey
 */
export async function releaseDedup(lockKey) {
  try {
    await kvs.delete(lockKey);
  } catch {
    // Best-effort cleanup
  }
}

/**
 * Store the generation result so the dedup dispatch can replay it.
 * Called by the primary dispatch right before releasing the lock.
 * Key TTL is short - only needs to survive until the dedup dispatch reads it.
 *
 * @param {string} accountId
 * @param {object} result - The full action response object ({ success, message, ... })
 */
export async function storeDedupResult(accountId, result) {
  try {
    await kvs.set(`sf:dedup-result:${accountId}`, result);
  } catch {
    // Best-effort - if this fails, dedup dispatch returns a generic message
  }
}

/**
 * Read the stored generation result left by the primary dispatch.
 * Called by the dedup dispatch after the lock is released.
 *
 * @param {string} accountId
 * @returns {Promise<object | null>}
 */
export async function getDedupResult(accountId) {
  try {
    const result = await kvs.get(`sf:dedup-result:${accountId}`);
    return result || null;
  } catch {
    return null;
  }
}

/**
 * Delete the stored dedup result after it has been read.
 * Prevents orphaned keys from accumulating in KVS.
 *
 * @param {string} accountId
 */
export async function clearDedupResult(accountId) {
  try {
    await kvs.delete(`sf:dedup-result:${accountId}`);
  } catch {
    // Best-effort cleanup
  }
}

/**
 * Wait for the dedup lock to be released (i.e. the real generation finished).
 * Polls every 3s, gives up after 50s (Forge timeout is 55s).
 * Used by the duplicate dispatch so its response arrives AFTER the real one.
 *
 * @param {string} accountId
 */
export async function waitForDedupRelease(accountId) {
  const lockKey = `sf:dedup:${accountId}`;
  const POLL_MS = 3000;
  const MAX_WAIT_MS = 50_000; // 50s - leave 5s buffer for Forge's 55s limit
  const start = Date.now();

  while (Date.now() - start < MAX_WAIT_MS) {
    try {
      const existing = await kvs.get(lockKey);
      if (!existing) return; // Lock released - generation is done
    } catch {
      return; // Key doesn't exist - lock released
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  // Timed out waiting - return anyway so we don't hit Forge's 55s limit
}
