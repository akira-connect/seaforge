/**
 * SeaForge Panel - Shared UI component for Jira Issue Panel and Confluence Dashboard.
 *
 * Displays:
 * - Quota badge and status
 * - API key management (save/delete, auto-detect provider from prefix)
 * - Rovo agent usage instructions
 */
import React, { useEffect, useState } from 'react';

import { invoke } from '@forge/bridge';
import {
  Badge,
  Button,
  Inline,
  Link,
  SectionMessage,
  Stack,
  Text,
  Textfield,
} from '@forge/react';

const SeaForgePanel = () => {
  /** @typedef {{ allowed: boolean, remaining: number, used: number, limit: number, isOwnKey: boolean, provider?: string }} Quota */

  const [quota, setQuota] = useState(/** @type {Quota | null} */ (null));
  const [apiKey, setApiKey] = useState('');
  const [hasKey, setHasKey] = useState(false);
  const [keyProvider, setKeyProvider] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(
    /** @type {{ type: "success" | "error", text: string } | null} */ (null),
  );

  const refreshQuota = async () => {
    try {
      const res = /** @type {{ success?: boolean } & Partial<Quota>} */ (
        await invoke('getUnifiedQuota')
      );
      if (res.success) setQuota(/** @type {Quota} */ (res));
    } catch {
      // ignore
    }
  };

  const refreshKeyStatus = async () => {
    try {
      const res = /** @type {{ hasKey?: boolean, provider?: string }} */ (
        await invoke('getKeyStatus')
      );
      setHasKey(!!res.hasKey);
      setKeyProvider(res.provider || '');
    } catch {
      setHasKey(false);
      setKeyProvider('');
    }
  };

  useEffect(() => {
    refreshQuota();
    refreshKeyStatus();

    // Re-fetch quota when panel becomes visible (after Rovo generation)
    const interval = setInterval(refreshQuota, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleSaveKey = async () => {
    const trimmed = apiKey.trim();
    if (!trimmed) return;
    setSaving(true);
    setMessage(null);
    try {
      const res =
        /** @type {{ success?: boolean, message?: string, provider?: string }} */ (
          await invoke('saveUserKey', { apiKey: trimmed })
        );
      if (res.success) {
        setHasKey(true);
        setKeyProvider(res.provider || '');
        setApiKey('');
        setMessage({
          type: 'success',
          text: `${res.provider === 'babysea' ? 'BabySea' : 'Runway'} API key saved.`,
        });
        await refreshQuota();
      } else {
        setMessage({
          type: 'error',
          text: res.message || 'Invalid API key.',
        });
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteKey = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = /** @type {{ success?: boolean }} */ (
        await invoke('deleteUserKey')
      );
      if (res.success) {
        setHasKey(false);
        setKeyProvider('');
        setApiKey('');
        setMessage({ type: 'error', text: 'API key removed.' });
        await refreshQuota();
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to remove.',
      });
    } finally {
      setSaving(false);
    }
  };

  const quotaExceeded = quota && !quota.isOwnKey && !quota.allowed;
  const providerLabel =
    keyProvider === 'babysea'
      ? 'BabySea'
      : keyProvider === 'runway'
        ? 'Runway'
        : '';

  return (
    <Stack space="space.200">
      {/* ── Header ─────────────────────────────────────── */}
      <Stack space="space.050">
        <Inline space="space.100" alignBlock="center">
          <Text weight="bold">SeaForge</Text>
          {quota && (
            <Badge
              appearance={
                quota.isOwnKey ? 'added' : quotaExceeded ? 'removed' : 'primary'
              }
            >
              {quota.isOwnKey ? '∞' : `${quota.remaining}/${quota.limit}`}
            </Badge>
          )}
        </Inline>
        <Text>
          Turn your work context into production visuals. Chat with the SeaForge
          agent in Rovo to generate images from your Jira issues and Confluence
          pages.
        </Text>
      </Stack>

      {/* ── Quota info ──────────────────────────────────── */}
      <SectionMessage appearance="information">
        <Text>
          {quota?.isOwnKey
            ? `Unlimited via your ${providerLabel} API key. `
            : `You have ${quota ? `${quota.remaining}/${quota.limit}` : '...'} free image generations. Need more? Get an API key from `}
          {quota?.isOwnKey ? null : (
            <>
              <Link href="https://login.runwayml.com/sign-up" openNewTab>
                Runway
              </Link>
              {' or '}
              <Link href="https://us.babysea.ai/auth/sign-up" openNewTab>
                BabySea
              </Link>
            </>
          )}
          {!quota?.isOwnKey && '.'}
        </Text>
      </SectionMessage>

      {/* ── API Key ────────────────────────────────────── */}
      <Stack space="space.100">
        <Text weight="bold">
          API Key{hasKey && providerLabel ? ` (${providerLabel})` : ''}
        </Text>
        <Inline space="space.100" alignBlock="center">
          <Textfield
            placeholder={hasKey ? '••••••••••••••••••••' : 'key_xxx or bye_xxx'}
            value={hasKey ? '' : apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            type="password"
            isDisabled={hasKey}
          />
          {!hasKey ? (
            <Button
              appearance="primary"
              onClick={handleSaveKey}
              isDisabled={saving || !apiKey.trim()}
            >
              Save
            </Button>
          ) : (
            <Button
              appearance="danger"
              onClick={handleDeleteKey}
              isDisabled={saving}
            >
              Delete
            </Button>
          )}
        </Inline>
        {message && (
          <SectionMessage
            appearance={message.type === 'success' ? 'success' : 'error'}
          >
            <Text>{message.text}</Text>
          </SectionMessage>
        )}
      </Stack>
    </Stack>
  );
};

export default SeaForgePanel;
