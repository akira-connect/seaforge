/**
 * Unified Quota System for SeaForge - v4 (App Properties)
 *
 * Each Atlassian user gets 20 free image generations TOTAL (not per provider).
 *
 * Storage: Forge App Properties REST API - site-scoped, shared across products.
 *   - Jira and Confluence functions on the same site see the SAME properties.
 *   - Previous versions used @forge/kvs which is product-scoped (Jira and
 *     Confluence had separate slot namespaces, causing double-counting).
 *
 * Architecture:
 *   - 20 property keys per user: sf-q-{accountId}-{1..20}
 *   - reserveSlot: PUT each key → 201 (created) = slot acquired,
 *     200 (updated) = slot already taken → try next
 *   - canGenerate: GET each key → 200 = taken, 404 = free
 *   - completeSlot: NO-OP (property is permanent)
 *   - releaseSlot: DELETE the property on generation failure
 *   - resetQuota: DELETE all 20 properties
 *
 * @module quota
 */
import api, { route } from '@forge/api';

import { hasUserKey as hasBabyseaKey } from './babysea-client.js';
import { hasRunwayUserKey } from './runway-client.js';

const FREE_TIER_LIMIT = 20;

/**
 * Build the app property key for a slot.
 * Max 127 chars. accountId is typically ~50 chars.
 * @param {string} accountId
 * @param {number} slot
 * @returns {string}
 */
function slotKey(accountId, slot) {
  return `sf-q-${accountId}-${slot}`;
}

// ── App Property Helpers ─────────────────────────────────

/**
 * PUT a Forge app property. Returns the HTTP status code.
 * 201 = created (new key), 200 = updated (key already existed).
 * @param {string} key
 * @param {unknown} value
 * @returns {Promise<number>}
 */
async function putAppProp(key, value) {
  const res = await api
    .asApp()
    .requestJira(route`/rest/forge/1/app/properties/${key}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value),
    });
  return res.status;
}

/**
 * GET a Forge app property. Returns true if it exists, false if 404.
 * @param {string} key
 * @returns {Promise<boolean>}
 */
async function hasAppProp(key) {
  const res = await api
    .asApp()
    .requestJira(route`/rest/forge/1/app/properties/${key}`, { method: 'GET' });
  return res.status === 200;
}

/**
 * DELETE a Forge app property. No-op if not found.
 * @param {string} key
 */
async function deleteAppProp(key) {
  try {
    await api.asApp().requestJira(route`/rest/forge/1/app/properties/${key}`, {
      method: 'DELETE',
    });
  } catch {}
}

// ── Slot Reservation ─────────────────────────────────────

/**
 * Reserve a slot using GET-then-PUT on app properties.
 *
 * Site-scoped: both Jira and Confluence see the same properties.
 * Cross-product safety: Rovo's dual-dispatch is blocked by the dedup lock
 * (acquireDedup in action handlers), so reserveSlot is never called
 * concurrently for the same user from dual-dispatch.
 *
 * For each slot 1→20:
 *   1. GET to check if the slot exists (fast, read-only, no side effects)
 *   2. If exists → skip to next slot (no write, preserves original data)
 *   3. If GET fails → fall through to PUT (don't skip a potentially free slot)
 *   4. PUT to create. 201 = acquired, 200 = already taken → try next
 *
 * @param {string} accountId
 * @returns {Promise<number>} slot number (1-20)
 * @throws {Error} QUOTA_EXCEEDED when all 20 slots are taken
 */
export async function reserveSlot(accountId) {
  for (let slot = 1; slot <= FREE_TIER_LIMIT; slot += 1) {
    const key = slotKey(accountId, slot);

    // Fast check: skip slots that already exist (read-only, no overwrite).
    // On GET failure, fall through to PUT instead of skipping the slot.
    try {
      const exists = await hasAppProp(key);
      if (exists) continue;
    } catch {
      // GET failed (transient network error) - don't skip, try PUT below
    }

    // Slot appears free - try to claim it with PUT.
    // 201 = we created it (slot acquired).
    // 200 = slot was already taken (lost race or GET missed it).
    const status = await putAppProp(key, { ts: Date.now(), slot });
    if (status === 201) {
      return slot;
    }
    // 200 = slot taken, try next
  }
  throw new Error('QUOTA_EXCEEDED');
}

/**
 * No-op. Property is permanent once reserved.
 * @param {string} _accountId
 * @param {number | string | undefined} _slot
 * @param {{ provider: string, model: string }} _meta
 */
export async function completeSlot(_accountId, _slot, _meta) {}

/**
 * Delete slot property on generation failure (rollback).
 * @param {string} accountId
 * @param {number | string | undefined} slot
 */
export async function releaseSlot(accountId, slot) {
  if (!slot) return;
  try {
    await deleteAppProp(slotKey(accountId, Number(slot)));
  } catch {}
}

// ── Own-Key Check ────────────────────────────────────────

/**
 * Check if the user has their own API key for the given provider.
 * Users with their own key bypass quota entirely.
 *
 * @param {string} accountId
 * @param {"runway" | "babysea"} provider
 * @returns {Promise<boolean>}
 */
export async function hasOwnKey(accountId, provider) {
  return provider === 'runway'
    ? hasRunwayUserKey(accountId)
    : hasBabyseaKey(accountId);
}

// ── Quota Check (read-only, informational) ───────────────

/**
 * Count used slots via GET app property (site-scoped, strongly consistent).
 * Both Jira and Confluence see the same count.
 *
 * @param {string} accountId
 * @returns {Promise<number>} count of used slots
 */
async function countUsedSlots(accountId) {
  let used = 0;
  for (let slot = 1; slot <= FREE_TIER_LIMIT; slot += 1) {
    try {
      const exists = await hasAppProp(slotKey(accountId, slot));
      if (exists) used += 1;
    } catch {
      // Read error - don't count
    }
  }
  return used;
}

/**
 * Informational quota check.
 *
 * @param {string} accountId
 * @param {"runway" | "babysea"} [provider]
 * @returns {Promise<{ allowed: boolean, remaining: number, used: number, limit: number, isOwnKey: boolean, provider: string }>}
 */
export async function canGenerate(accountId, provider) {
  const activeProvider = provider || (await getProvider(accountId));
  const isOwnKey = await hasOwnKey(accountId, activeProvider);

  if (isOwnKey) {
    return {
      allowed: true,
      remaining: -1,
      used: 0,
      limit: FREE_TIER_LIMIT,
      isOwnKey: true,
      provider: activeProvider,
    };
  }

  const used = await countUsedSlots(accountId);
  const remaining = Math.max(0, FREE_TIER_LIMIT - used);

  return {
    allowed: remaining > 0,
    remaining,
    used,
    limit: FREE_TIER_LIMIT,
    isOwnKey: false,
    provider: activeProvider,
  };
}

// ── Provider Auto-Detection ──────────────────────────────

/**
 * Auto-detect provider from user's API keys.
 * @param {string} accountId
 * @returns {Promise<"runway" | "babysea">}
 */
export async function getProvider(accountId) {
  const hasBabysea = await hasBabyseaKey(accountId);
  if (hasBabysea) return 'babysea';
  return 'runway';
}

// ── Quota Reset ──────────────────────────────────────────

/**
 * Reset quota for a user (dev/test helper).
 * Deletes all 20 app property slot keys.
 *
 * @param {string} accountId
 * @returns {Promise<void>}
 */
export async function resetQuota(accountId) {
  for (let s = 1; s <= FREE_TIER_LIMIT; s += 1) {
    try {
      await deleteAppProp(slotKey(accountId, s));
    } catch {}
  }
}
