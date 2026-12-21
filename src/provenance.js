// @ts-nocheck
import api, { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { graph } from '@forge/teamwork-graph';

// Store connection IDs in Forge App Properties (site-scoped) instead of KVS
// (product-scoped). The connector runs in Jira context, but generations can
// come from Rovo/Confluence. App Properties are shared across all products.
const CONNECTIONS_PROP_KEY = 'sf-twg-connections';

/** @returns {Promise<string[]>} */
async function getConnectionIds() {
  try {
    const res = await api
      .asApp()
      .requestJira(route`/rest/forge/1/app/properties/${CONNECTIONS_PROP_KEY}`);
    if (!res.ok) return [];
    const data = await res.json();
    const ids = data?.value?.ids;
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}

/** @param {string | undefined} connectionId */
async function registerConnection(connectionId) {
  if (!connectionId) return;

  const connections = await getConnectionIds();
  if (!connections.includes(connectionId)) {
    const updated = [...connections, connectionId];
    await api
      .asApp()
      .requestJira(
        route`/rest/forge/1/app/properties/${CONNECTIONS_PROP_KEY}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: updated }),
        },
      );
  }
}

/** @param {string | undefined} connectionId */
async function unregisterConnection(connectionId) {
  if (!connectionId) return;

  const connections = await getConnectionIds();
  const updated = connections.filter((id) => id !== connectionId);
  await api
    .asApp()
    .requestJira(route`/rest/forge/1/app/properties/${CONNECTIONS_PROP_KEY}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: updated }),
    });
}

/**
 * @param {{
 * generationId: string,
 * prompt?: string,
 * model?: string,
 * status?: string,
 * provider?: string,
 * outputUrl?: string,
 * creatorAccountId?: string,
 * sourceIssue?: string,
 * sourcePage?: string,
 * sourceType?: string,
 * ratio?: string,
 * outputFormat?: string,
 * createdAt?: string
 * }} options
 */
async function ingestGeneration({
  generationId,
  prompt,
  model,
  status = 'completed',
  provider,
  outputUrl,
  creatorAccountId,
  sourceIssue,
  sourcePage,
  sourceType,
  ratio,
  outputFormat,
  createdAt = new Date().toISOString(),
}) {
  if (!generationId)
    return { success: false, message: 'Missing generation ID' };

  const record = {
    generationId,
    prompt,
    model,
    status,
    provider,
    outputUrl,
    creatorAccountId,
    sourceIssue,
    sourcePage,
    sourceType,
    ratio,
    outputFormat,
    createdAt,
  };

  await kvs.set(`generation:${generationId}`, record);

  const connectionIds = await getConnectionIds();
  if (connectionIds.length === 0) {
    return { success: true, ingested: false, record };
  }

  const title = prompt
    ? `AI Generated: ${prompt.substring(0, 100)}`
    : `BabySea Generation ${generationId}`;

  let accepted = 0;
  let rejected = 0;

  for (const connectionId of connectionIds) {
    const response = await graph.setObjects({
      connectionId,
      objects: /** @type {any[]} */ ([
        /** @type {any} */ ({
          schemaVersion: '1.0',
          id: `babysea-gen-${generationId}`,
          updateSequenceNumber: Date.now(),
          displayName: title,
          url: outputUrl || 'https://babysea.ai',
          createdAt,
          lastUpdatedAt: createdAt,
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
                prompt || 'AI-generated visual content',
                `Model: ${model || 'unknown'}`,
                `Provider: ${provider || 'unknown'}`,
                `Source: ${sourceType || 'direct'}`,
                sourceIssue ? `Issue: ${sourceIssue}` : '',
                sourcePage ? `Page: ${sourcePage}` : '',
              ]
                .filter(Boolean)
                .join('. '),
            },
          },
        }),
      ]),
    });

    if (!response.success) {
      rejected += 1;
      console.warn(
        '[SeaForge Provenance] Ingestion failed:',
        JSON.stringify(response),
      );
      continue;
    }

    const rejectedObjects = response.results?.rejected || [];
    if (rejectedObjects.length > 0) {
      rejected += rejectedObjects.length;
    } else {
      accepted += 1;
    }
  }

  return { success: true, ingested: accepted > 0, accepted, rejected, record };
}

export default {
  ingestGeneration,
  registerConnection,
  unregisterConnection,
};
export { ingestGeneration, registerConnection, unregisterConnection };
