/**
 * Teamwork Graph Connector - Ingests BabySea-generated assets into
 * Atlassian's Teamwork Graph, making them searchable in Rovo Search
 * and surfaced in Rovo Chat.
 *
 * Key rules (from forge-connector skill):
 * - Use `graph` from `@forge/teamwork-graph` (named export)
 * - Handler args are passed directly, NOT nested under event.payload
 * - Config values at request.configProperties
 * - Use `@forge/kvs` for storage, NOT `@forge/storage`
 * - validateConnectionHandler must return { success, message }
 * - Never ignore setObjects responses - check success AND results.rejected
 * - Scopes: read/write/delete:object:jira (NOT read:graph:teamwork)
 */
import { fetch } from '@forge/api';
import { kvs } from '@forge/kvs';
import { graph } from '@forge/teamwork-graph';

import provenance from './provenance.js';

const BABYSEA_API_BASE = 'https://api.us.babysea.ai/v1';

/**
 * Main connector handler. Called by the platform on connection lifecycle events.
 *
 * Actions:
 * - CREATED: New connection established. Start initial data sync.
 * - UPDATED: Connection config changed. Re-sync.
 * - DELETED: Connection removed. Atlassian deletes graph data automatically;
 *            we only clean up local state (KVS).
 */
/**
 * @param {{ action?: string, connectionId?: string, configProperties?: any }} request
 */
async function onConnectionChangeHandler(request) {
  const { action, connectionId } = request;
  const config = request.configProperties || {};

  console.log(
    `[SeaForge Connector] Action: ${action}, Connection: ${connectionId}`,
  );

  switch (action) {
    case 'CREATED':
    case 'UPDATED':
      if (!connectionId) {
        return {
          success: false,
          message: 'Missing Teamwork Graph connection ID.',
        };
      }
      await provenance.registerConnection(connectionId);
      return await syncGenerations(connectionId, config);

    case 'DELETED':
      await provenance.unregisterConnection(connectionId);
      // Atlassian deletes graph data automatically on disconnect.
      // We only need to clean up local KVS state.
      await kvs.deleteSecret(`connection:${connectionId}`);
      console.log(
        `[SeaForge Connector] Cleaned up local state for ${connectionId}`,
      );
      return { success: true };

    default:
      console.warn(`[SeaForge Connector] Unknown action: ${action}`);
      return { success: true };
  }
}

/**
 * Validate the connection config before saving.
 * Must return { success, message } - do NOT throw.
 */
/** @param {{ configProperties?: any }} request */
async function validateConnectionHandler(request) {
  const config = request.configProperties || {};

  if (!config.apiKey) {
    return {
      success: false,
      message:
        'BabySea API key is required. Get one at https://us.babysea.ai/auth/sign-up',
    };
  }

  const trimmed = config.apiKey.trim();
  if (!trimmed.startsWith('bye_')) {
    return {
      success: false,
      message:
        'Invalid key format. BabySea keys start with bye_. For Runway keys (key_), use the SeaForge panel in Jira or Confluence instead.',
    };
  }

  // Test the API key by hitting an authenticated endpoint
  try {
    const response = await fetch(
      `${BABYSEA_API_BASE}/health/inference/models`,
      {
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'User-Agent': 'SeaForge-Connector/1.0',
        },
      },
    );

    if (!response.ok) {
      return {
        success: false,
        message: `Invalid BabySea API key (HTTP ${response.status}). Get one at https://us.babysea.ai/auth/sign-up`,
      };
    }

    return { success: true, message: 'Connected to BabySea successfully.' };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      message: `Could not reach BabySea API: ${message}`,
    };
  }
}

/**
 * Fetch recent generations from BabySea and ingest them into the Teamwork Graph.
 */
/** @param {string} connectionId
 * @param {{ apiKey?: string }} config
 */
async function syncGenerations(connectionId, config) {
  const apiKey = config.apiKey;

  if (!apiKey) {
    console.error('[SeaForge Connector] No API key in config');
    return { success: false };
  }

  try {
    // Fetch recent generations from BabySea
    const response = await fetch(`${BABYSEA_API_BASE}/content/list`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'User-Agent': 'SeaForge-Connector/1.0',
      },
    });

    if (!response.ok) {
      console.error(
        `[SeaForge Connector] BabySea API error: ${response.status}`,
      );
      return {
        success: false,
        message: `BabySea API returned ${response.status}`,
      };
    }

    const data = await response.json();
    // BabySea /v1/content/list returns { data: { generations: [...] } }
    // Filter: only succeeded generations that haven't been removed
    const generations = (data.data?.generations || []).filter(
      (/** @type {any} */ g) =>
        g.generation_status === 'succeeded' && !g.generation_removed,
    );

    if (generations.length === 0) {
      console.log('[SeaForge Connector] No generations to sync');
      return { success: true };
    }

    // Map generations to Teamwork Graph objects (v2 schema)
    // BabySea field names: generation_id, model_identifier,
    // generation_output_file (array), generation_prompt (may be absent),
    // created_at (may be absent)
    const objects = generations.map((/** @type {any} */ gen) => ({
      schemaVersion: '1.0',
      id: `babysea-gen-${gen.generation_id}`,
      updateSequenceNumber: Date.now(),
      displayName: gen.generation_prompt
        ? `AI Generated: ${gen.generation_prompt.substring(0, 100)}`
        : `BabySea Generation ${gen.generation_id}`,
      url: gen.generation_output_file?.[0] || 'https://babysea.ai',
      createdAt: gen.generation_created_at || new Date().toISOString(),
      lastUpdatedAt:
        gen.generation_completed_at ||
        gen.generation_created_at ||
        new Date().toISOString(),
      permissions: [
        {
          accessControls: [{ principals: [{ type: 'EVERYONE' }] }],
        },
      ],
      'atlassian:document': {
        type: {
          category: 'IMAGE',
          mimeType: 'image/png',
        },
        content: {
          mimeType: 'text/plain',
          text: [
            gen.generation_prompt || 'AI-generated visual content',
            `Model: ${gen.model_identifier || 'unknown'}`,
            `Provider: BabySea`,
          ]
            .filter(Boolean)
            .join('. '),
        },
      },
    }));

    // Ingest into Teamwork Graph in batches of 100 (API limit per setObjects call)
    // IMPORTANT: Never fire-and-forget. Check response.success AND results.rejected.
    const BATCH_SIZE = 100;
    let totalAccepted = 0;
    let totalRejected = 0;

    for (let i = 0; i < objects.length; i += BATCH_SIZE) {
      const batch = objects.slice(i, i + BATCH_SIZE);
      const ingestResponse = await graph.setObjects({
        objects: batch,
        connectionId,
      });

      if (!ingestResponse.success) {
        console.error(
          `[SeaForge Connector] Batch ${Math.floor(i / BATCH_SIZE) + 1} ingestion failed:`,
          JSON.stringify(ingestResponse),
        );
        return { success: false };
      }

      const rejected = ingestResponse.results?.rejected || [];
      if (rejected.length > 0) {
        console.warn(
          `[SeaForge Connector] Batch ${Math.floor(i / BATCH_SIZE) + 1}: ${rejected.length} objects rejected:`,
          JSON.stringify(rejected.slice(0, 5)),
        );
      }

      totalAccepted += batch.length - rejected.length;
      totalRejected += rejected.length;
    }

    console.log(
      `[SeaForge Connector] Synced ${totalAccepted}/${objects.length} generations (${totalRejected} rejected)`,
    );

    // Store sync metadata in KVS
    await kvs.set(`connection:${connectionId}`, {
      lastSync: new Date().toISOString(),
      totalSynced: totalAccepted,
      totalRejected: totalRejected,
    });

    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[SeaForge Connector] Sync error: ${message}`);
    return { success: false };
  }
}

// Export handlers for manifest.yml function wiring
export const handler = onConnectionChangeHandler;
export const validateConnection = validateConnectionHandler;
