/**
 * Resolver - backend handler for UI Kit 2 frontend invoke() calls.
 *
 * Free-tier flow:
 * - Service key (env var) gives 20 free images per Atlassian user
 * - User's own key (KVS) gives unlimited access
 * - Quota tracked exclusively via unified quota.js (sf:slot: namespace)
 */
import api, { fetch, route } from '@forge/api';
import { kvs } from '@forge/kvs';
import Resolver from '@forge/resolver';

import { authorizeUser, authFailedResponse } from '../authorize-user.js';
import { hasUserKey, validateApiKey } from '../babysea-client.js';
import promptBuilder from '../prompt-builder.js';
import provenance from '../provenance.js';
import {
  canGenerate as canGenerateUnified,
  hasOwnKey,
  reserveSlot,
  completeSlot,
  releaseSlot,
} from '../quota.js';
import {
  RUNWAY_DEFAULT_TEXT_MODEL,
  generateRunwayImage,
  hasRunwayUserKey,
  listRunwayModels,
  validateRunwayKey,
} from '../runway-client.js';
import { acquireDedup, releaseDedup } from '../seaforge-utils.js';

const resolver = new Resolver();

// ── Context-Aware Suggestion ──────────────────────────────

/**
 * Extract plain text from Atlassian Document Format (ADF).
 */
function extractAdfText(/** @type {any} */ adf) {
  if (!adf) return '';
  if (typeof adf === 'string') return adf;
  let text = '';
  function walk(/** @type {any} */ node) {
    if (node.text) text += node.text;
    if (node.content) node.content.forEach(walk);
  }
  walk(adf);
  return text.trim();
}

/**
 * Strip HTML tags for simple text extraction.
 */
function stripHtml(/** @type {string} */ html) {
  if (!html) return '';
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 2000);
}

/**
 * Detect the best aspect ratio from labels, issue type, or content keywords.
 */
function detectRatio(
  /** @type {string[]} */ labels,
  /** @type {string} */ text,
) {
  const all = [...labels.map((l) => l.toLowerCase()), text.toLowerCase()];
  const joined = all.join(' ');

  if (
    /\b(banner|header|hero|cover|landscape|16.?9|widescreen|youtube|thumbnail)\b/.test(
      joined,
    )
  )
    return '16:9';
  if (/\b(story|stories|reel|mobile|vertical|9.?16|tiktok)\b/.test(joined))
    return '9:16';
  if (/\b(portrait|poster|3.?4|a4|flyer)\b/.test(joined)) return '3:4';
  if (/\b(photo|4.?3|presentation|slide)\b/.test(joined)) return '4:3';
  if (/\b(square|1.?1|instagram|profile|avatar|icon|logo)\b/.test(joined))
    return '1:1';

  return '1:1';
}

resolver.define('suggestFromContext', async (req) => {
  const issueKey =
    req.context?.extension?.issue?.key ||
    req.context?.extension?.issueKey ||
    req.payload?.issueKey;
  const pageId = req.payload?.pageId;

  // ── Jira Issue Context ──────────────────────────────────
  if (issueKey) {
    try {
      const response = await api
        .asUser()
        .requestJira(
          route`/rest/api/3/issue/${issueKey}?fields=summary,description,labels,issuetype,project`,
          { headers: { Accept: 'application/json' } },
        );

      if (!response.ok) {
        return { success: false, message: `Could not read issue ${issueKey}.` };
      }

      const issue = await response.json();
      const fields = issue.fields;
      const summary = fields.summary || '';
      const descText = extractAdfText(fields.description);
      const labels = fields.labels || [];
      const issueType = fields.issuetype?.name || '';
      const project = fields.project?.name || '';

      const contextParts = [summary, descText, labels.join(', ')].filter(
        Boolean,
      );
      const contextText = contextParts.join('. ');
      const result = promptBuilder.buildPrompt(contextText);
      const ratio = detectRatio(labels, `${summary} ${descText} ${issueType}`);

      return {
        success: true,
        suggestedPrompt: result.suggestedPrompt || '',
        ratio,
        missing: result.missing || [],
        contextSummary: {
          type: 'jira_issue',
          key: issueKey,
          title: summary,
          issueType,
          project,
          labels,
        },
      };
    } catch (error) {
      return {
        success: false,
        message:
          error instanceof Error ? error.message : 'Could not read issue.',
      };
    }
  }

  // ── Confluence Page Context ─────────────────────────────
  if (pageId) {
    try {
      const response = await api
        .asUser()
        .requestConfluence(
          route`/wiki/rest/api/content/${encodeURIComponent(pageId)}?expand=body.storage,space`,
        );

      if (!response.ok) {
        return { success: false, message: 'Could not read the page.' };
      }

      const page = await response.json();
      const title = page.title || '';
      const space = page.space?.name || page.space?.key || '';
      const bodyText = stripHtml(page.body?.storage?.value || '');
      const contextText = `${title}. ${bodyText}`.substring(0, 2000);
      const result = promptBuilder.buildPrompt(contextText);
      const ratio = detectRatio([], `${title} ${bodyText}`);

      return {
        success: true,
        suggestedPrompt: result.suggestedPrompt || '',
        ratio,
        missing: result.missing || [],
        contextSummary: {
          type: 'confluence_page',
          id: pageId,
          title,
          space,
        },
      };
    } catch (error) {
      return {
        success: false,
        message:
          error instanceof Error ? error.message : 'Could not read page.',
      };
    }
  }

  return { success: false, message: 'No issue or page context available.' };
});

// ── Jira Attachment ───────────────────────────────────────

resolver.define('attachImageToIssue', async (req) => {
  const issueKey =
    req.context?.extension?.issue?.key || req.context?.extension?.issueKey;
  const outputUrl = req.payload?.outputUrl;

  if (!issueKey) {
    return {
      success: false,
      message: 'Could not determine the current Jira issue.',
    };
  }
  if (!outputUrl) {
    return {
      success: false,
      message: 'Generate an image before attaching it.',
    };
  }

  let downloadUrl;
  try {
    downloadUrl = new URL(outputUrl);
  } catch {
    return { success: false, message: 'The generated image URL is invalid.' };
  }

  const allowedHost =
    downloadUrl.protocol === 'https:' &&
    (downloadUrl.hostname === 'babysea.live' ||
      downloadUrl.hostname.endsWith('.babysea.live') ||
      downloadUrl.hostname === 'babysea.ai' ||
      downloadUrl.hostname.endsWith('.babysea.ai'));

  if (!allowedHost) {
    return {
      success: false,
      message: 'The generated image host is not allowed.',
    };
  }

  try {
    const downloadResponse = await fetch(downloadUrl.toString());
    if (!downloadResponse.ok) {
      return {
        success: false,
        message: 'Could not download the generated image.',
      };
    }

    const contentType =
      downloadResponse.headers.get('content-type') || 'image/jpeg';
    const bytes = await downloadResponse.arrayBuffer();
    const extension = contentType.includes('png') ? 'png' : 'jpg';
    const filename = `babysea-${issueKey}-${Date.now()}.${extension}`;
    const form = new FormData();
    form.append('file', new Blob([bytes], { type: contentType }), filename);

    const attachmentResponse = await api
      .asUser()
      .requestJira(route`/rest/api/3/issue/${issueKey}/attachments`, {
        method: 'POST',
        headers: { 'X-Atlassian-Token': 'no-check' },
        body: /** @type {any} */ (form),
      });

    if (!attachmentResponse.ok) {
      return {
        success: false,
        message: 'Could not attach the image to the Jira issue.',
      };
    }

    const attachments = await attachmentResponse.json();
    const attachment = attachments[0];

    return {
      success: true,
      filename,
      attachmentId: attachment?.id || null,
      issueUrl: `${req.context?.siteUrl || ''}/browse/${issueKey}`,
      message: `Attached ${filename} to ${issueKey}.`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return {
      success: false,
      message: `Could not attach the image: ${message}`,
    };
  }
});

// ── Confluence Page Targeting ─────────────────────────────

resolver.define('listConfluencePages', async () => {
  try {
    const response = await api
      .asUser()
      .requestConfluence(
        route`/wiki/rest/api/content?type=page&limit=50&expand=space`,
      );

    if (!response.ok) {
      return { success: false, message: 'Could not load Confluence pages.' };
    }

    const data = await response.json();
    const pages = (data.results || [])
      .slice(0, 50)
      .map((/** @type {any} */ page) => ({
        id: String(page.id),
        title: page.title,
        space: page.space?.name || page.space?.key || '',
      }));

    return { success: true, pages };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return {
      success: false,
      message: `Could not load Confluence pages: ${message}`,
    };
  }
});

resolver.define('insertImageIntoConfluence', async (req) => {
  const pageId = String(req.payload?.pageId || '').trim();
  const outputUrl = req.payload?.outputUrl;
  const prompt = String(req.payload?.prompt || '').trim();
  const model = String(req.payload?.model || '').trim();

  if (!pageId) {
    return { success: false, message: 'Select a Confluence page first.' };
  }
  if (!outputUrl) {
    return {
      success: false,
      message: 'Generate an image before inserting it.',
    };
  }

  let downloadUrl;
  try {
    downloadUrl = new URL(outputUrl);
  } catch {
    return { success: false, message: 'The generated image URL is invalid.' };
  }

  const allowedHost =
    downloadUrl.protocol === 'https:' &&
    (downloadUrl.hostname === 'babysea.live' ||
      downloadUrl.hostname.endsWith('.babysea.live') ||
      downloadUrl.hostname === 'babysea.ai' ||
      downloadUrl.hostname.endsWith('.babysea.ai'));

  if (!allowedHost) {
    return {
      success: false,
      message: 'The generated image host is not allowed.',
    };
  }

  try {
    const pageResponse = await api
      .asUser()
      .requestConfluence(
        route`/wiki/rest/api/content/${encodeURIComponent(pageId)}?expand=body.storage,version`,
      );
    if (!pageResponse.ok) {
      return {
        success: false,
        message: 'Could not read the selected Confluence page.',
      };
    }

    const page = await pageResponse.json();
    const downloadResponse = await fetch(downloadUrl.toString());
    if (!downloadResponse.ok) {
      return {
        success: false,
        message: 'Could not download the generated image.',
      };
    }

    const contentType =
      downloadResponse.headers.get('content-type') || 'image/jpeg';
    const bytes = await downloadResponse.arrayBuffer();
    const extension = contentType.includes('png') ? 'png' : 'jpg';
    const filename = `babysea-${pageId}-${Date.now()}.${extension}`;
    const form = new FormData();
    form.append('file', new Blob([bytes], { type: contentType }), filename);

    const uploadResponse = await api
      .asUser()
      .requestConfluence(
        route`/wiki/rest/api/content/${encodeURIComponent(pageId)}/child/attachment`,
        {
          method: 'POST',
          headers: { 'X-Atlassian-Token': 'no-check' },
          body: /** @type {any} */ (form),
        },
      );

    if (!uploadResponse.ok) {
      return {
        success: false,
        message: 'Could not upload the image to Confluence.',
      };
    }

    const uploadData = await uploadResponse.json();
    const attachment = uploadData.results?.[0] || uploadData;
    const attachmentId = attachment.id;
    const escapedPrompt = prompt
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
    const existingBody = page.body?.storage?.value || '';
    const attribution =
      '<p><strong>BabySea generated image</strong>' +
      `${model ? `<br/>Model: ${model}` : ''}` +
      `${prompt ? `<br/>Prompt: ${escapedPrompt}` : ''}` +
      '</p>';
    const imageBlock = `<ac:image ac:align="center" ac:layout="center"><ri:attachment ri:filename="${filename}" /></ac:image>`;
    const updatedBody = `${existingBody}${imageBlock}${attribution}`;

    const updateResponse = await api
      .asUser()
      .requestConfluence(
        route`/wiki/rest/api/content/${encodeURIComponent(pageId)}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            id: String(pageId),
            type: 'page',
            title: page.title,
            body: {
              storage: { representation: 'storage', value: updatedBody },
            },
            version: { number: (page.version?.number || 1) + 1 },
          }),
        },
      );

    if (!updateResponse.ok) {
      return {
        success: false,
        filename,
        attachmentId,
        message:
          'The image was uploaded, but the page body could not be updated.',
      };
    }

    const siteUrl = req.context?.siteUrl || '';

    return {
      success: true,
      filename,
      attachmentId,
      pageUrl: `${siteUrl}/wiki/pages/viewpage.action?pageId=${pageId}`,
      message: `Inserted ${filename} into ${page.title}.`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return {
      success: false,
      message: `Could not insert the image: ${message}`,
    };
  }
});

// ── Runway: Generate Image ────────────────────────────────

resolver.define('runwayGenerate', async (req) => {
  const { prompt, model, ratio, outputFormat, referenceImageUrl } = req.payload;
  const accountId = req.context?.accountId || 'anonymous';

  if (!prompt) {
    return { success: false, message: 'Please provide a prompt.' };
  }

  // ── Authorization: verify user before asApp() calls ──
  try {
    await authorizeUser(accountId);
  } catch {
    return authFailedResponse();
  }

  // ── Dedup: prevent duplicate generations ──
  const { acquired, lockKey } = await acquireDedup(accountId, prompt);
  if (!acquired) {
    return {
      success: true,
      message:
        'Your image is already being generated. Please wait a moment for the result.',
    };
  }

  // ── Atomic quota: own-key check → reserve in one path ──
  const isOwnKey = await hasOwnKey(accountId, 'runway');
  let reservedSlot;

  if (!isOwnKey) {
    try {
      reservedSlot = await reserveSlot(accountId);
    } catch (err) {
      await releaseDedup(lockKey);
      if (err instanceof Error && err.message === 'QUOTA_EXCEEDED') {
        return {
          success: false,
          message:
            "You've used all 20 free generations. Add your own API key for unlimited access.",
        };
      }
      throw err;
    }
  }

  try {
    const result = await generateRunwayImage({
      prompt,
      model: model || RUNWAY_DEFAULT_TEXT_MODEL,
      ratio: ratio || '1:1',
      outputFormat,
      referenceImageUrl,
      accountId,
      isOwnKey,
    });

    // Mark slot as completed
    if (reservedSlot) {
      await completeSlot(accountId, reservedSlot, {
        provider: 'runway',
        model: result.model || model || RUNWAY_DEFAULT_TEXT_MODEL,
      });
    }

    // Record provenance
    try {
      await provenance.ingestGeneration({
        generationId: result.taskId,
        prompt,
        model: result.model,
        outputUrl: result.outputUrl || undefined,
        creatorAccountId: accountId,
        sourceIssue:
          req.context?.extension?.issue?.key ||
          req.context?.extension?.issueKey ||
          req.payload?.sourceIssue,
        sourcePage: req.payload?.sourcePage,
        sourceType: req.payload?.sourceType || 'jira_issue',
        ratio: ratio || '1:1',
        outputFormat: outputFormat || 'png',
        provider: `runway:${result.inference}`,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      console.warn(
        '[SeaForge Provenance] Could not record Runway generation:',
        err instanceof Error ? err.message : String(err),
      );
    }

    return {
      success: true,
      outputUrl: result.outputUrl,
      taskId: result.taskId,
      model: result.model,
      inference: result.inference,
      creditsUsed: result.creditsUsed,
    };
  } catch (error) {
    // Release slot on failure
    await releaseSlot(accountId, reservedSlot);
    const message =
      error instanceof Error ? error.message : String(error || '');
    if (message.includes('NO_RUNWAY_KEY')) {
      return {
        success: false,
        message: 'No Runway API key found. Add your key in Advanced Settings.',
      };
    }
    return { success: false, message: `Runway error: ${message}` };
  } finally {
    // Always release dedup lock so the user can generate again
    await releaseDedup(lockKey);
  }
});

// ── Runway: List Models ───────────────────────────────────

resolver.define('runwayListModels', async () => {
  return { success: true, models: listRunwayModels() };
});

// ── Unified Quota ─────────────────────────────────────────

resolver.define('getUnifiedQuota', async (req) => {
  const accountId = req.context?.accountId || 'anonymous';
  try {
    const quota = await canGenerateUnified(accountId);
    return { success: true, ...quota };
  } catch (err) {
    console.warn(
      '[SeaForge Quota] getUnifiedQuota error:',
      err instanceof Error ? err.message : String(err),
    );
    // Return error state - don't fake 20/20 which hides real issues
    return {
      success: false,
      allowed: false,
      remaining: 0,
      used: 0,
      limit: 20,
      isOwnKey: false,
      provider: 'runway',
      error: 'Unable to read quota.',
    };
  }
});

// ── Single API Key (auto-detect provider from prefix) ─────

resolver.define('saveUserKey', async (req) => {
  const { apiKey } = req.payload;
  const accountId = req.context?.accountId;
  if (!accountId) {
    return { success: false, message: 'Unable to identify the current user.' };
  }
  const trimmed = (apiKey || '').trim();
  if (!trimmed) {
    return { success: false, message: 'API key cannot be empty.' };
  }

  // Auto-detect provider from key prefix
  const isBabysea = trimmed.startsWith('bye_');
  const isRunway = trimmed.startsWith('key_');

  if (!isBabysea && !isRunway) {
    return {
      success: false,
      message:
        'Invalid key format. BabySea keys start with bye_, Runway keys start with key_.',
    };
  }

  try {
    if (isBabysea) {
      const valid = await validateApiKey(trimmed);
      if (!valid) {
        return { success: false, message: 'The BabySea API key is invalid.' };
      }
      // Remove any existing Runway key (only one provider at a time)
      try {
        await kvs.deleteSecret(`runway-api-key:${accountId}`);
      } catch {}
      await kvs.setSecret(`babysea-api-key:${accountId}`, trimmed);
      return { success: true, provider: 'babysea' };
    } else {
      const valid = await validateRunwayKey(trimmed);
      if (!valid) {
        return { success: false, message: 'The Runway API key is invalid.' };
      }
      // Remove any existing BabySea key (only one provider at a time)
      try {
        await kvs.deleteSecret(`babysea-api-key:${accountId}`);
      } catch {}
      await kvs.setSecret(`runway-api-key:${accountId}`, trimmed);
      return { success: true, provider: 'runway' };
    }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unable to save.',
    };
  }
});

resolver.define('deleteUserKey', async (req) => {
  const accountId = req.context?.accountId;
  if (!accountId) {
    return { success: false, message: 'Unable to identify the current user.' };
  }
  try {
    // Delete both, only one will exist
    try {
      await kvs.deleteSecret(`babysea-api-key:${accountId}`);
    } catch {}
    try {
      await kvs.deleteSecret(`runway-api-key:${accountId}`);
    } catch {}
    return { success: true };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unable to remove.',
    };
  }
});

resolver.define('getKeyStatus', async (req) => {
  const accountId = req.context?.accountId;
  try {
    const hasBabysea = await hasUserKey(accountId);
    if (hasBabysea) return { hasKey: true, provider: 'babysea' };
    const hasRunway = await hasRunwayUserKey(accountId);
    if (hasRunway) return { hasKey: true, provider: 'runway' };
    return { hasKey: false, provider: '' };
  } catch {
    return { hasKey: false, provider: '' };
  }
});

export const handler = resolver.getDefinitions();
