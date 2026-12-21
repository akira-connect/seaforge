/**
 * Atlassian-integrated actions for the BabySea Rovo Agent.
 *
 * These actions use @forge/api to call Atlassian REST APIs,
 * giving the agent context from Jira issues, Confluence pages,
 * and user/team information.
 *
 * Platform tools like "Search Teamwork Graph", "People tool",
 * "Suggest assignee" etc. are Atlassian first-party only.
 * We build equivalent functionality using REST APIs.
 */
import api, { route } from '@forge/api';

// ── Jira Issue Tools ─────────────────────────────────────

/**
 * Action: read-issue
 * Read a Jira issue's full details for context.
 * Uses api.asUser().requestJira() for user-scoped authentication (matches readPage).
 */
/** @param {{ issueKey?: string }} payload */
export async function readIssue(payload) {
  const { issueKey } = payload;

  if (!issueKey) {
    return {
      success: false,
      message:
        'No issue key provided. Ask the user to attach the Jira issue to the Rovo conversation using the **+** button in Rovo Chat, then call read-issue again with the issue key from the attachment.',
    };
  }

  try {
    const response = await api
      .asUser()
      .requestJira(
        route`/rest/api/3/issue/${issueKey}?fields=summary,description,labels,priority,status,assignee,reporter,issuetype,project,comment`,
      );

    if (!response.ok) {
      const status = response.status;
      if (status === 404) {
        return {
          success: false,
          message: `Issue ${issueKey} was not found. The user must attach the Jira issue to the Rovo conversation so you can read the correct issue key. Ask them to click the + button in Rovo Chat and attach the issue.`,
        };
      }
      if (status === 403) {
        return {
          success: false,
          message: `Permission denied for issue ${issueKey}. The user does not have read access to this issue.`,
        };
      }
      return {
        success: false,
        message: `Could not read issue ${issueKey} (HTTP ${status}). Ask the user to attach the issue to the Rovo conversation and try again.`,
      };
    }

    const issue = await response.json();
    const fields = issue.fields;

    // Extract text from ADF description
    const descText = extractAdfText(fields.description);

    // Extract recent comments
    const comments = (fields.comment?.comments || [])
      .slice(-3)
      .map((/** @type {{ body?: any }} */ c) => extractAdfText(c.body))
      .filter(Boolean);

    return {
      success: true,
      message: [
        `**${issueKey}: ${fields.summary}**`,
        '',
        `**Type:** ${fields.issuetype?.name || 'Unknown'}`,
        `**Status:** ${fields.status?.name || 'Unknown'}`,
        `**Priority:** ${fields.priority?.name || 'None'}`,
        `**Assignee:** ${fields.assignee?.displayName || 'Unassigned'}`,
        `**Reporter:** ${fields.reporter?.displayName || 'Unknown'}`,
        `**Labels:** ${fields.labels?.length ? fields.labels.join(', ') : 'None'}`,
        `**Project:** ${fields.project?.name || 'Unknown'}`,
        '',
        `**Description:**`,
        descText || '(No description)',
        comments.length
          ? `\n**Recent comments:**\n${comments.map((/** @type {string} */ c) => `> ${c}`).join('\n')}`
          : '',
      ].join('\n'),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, message: `Error reading issue: ${message}` };
  }
}

/**
 * Action: search-issues
 * Search Jira issues using JQL.
 * Uses api.asUser().requestJira() for user-scoped authentication (matches readPage).
 */
/** @param {{ jql?: string, maxResults?: number }} payload */
export async function searchIssues(payload) {
  const { jql, maxResults } = payload;

  if (!jql) {
    return {
      success: false,
      message:
        'Please provide a JQL query (e.g. \'project = KAN AND status = "To Do"\').',
    };
  }

  try {
    const response = await api
      .asUser()
      .requestJira(
        route`/rest/api/3/search?jql=${jql}&maxResults=${maxResults || 10}&fields=summary,status,priority,assignee,issuetype`,
      );

    if (!response.ok) {
      const status = response.status;
      if (status === 400) {
        return {
          success: false,
          message: 'Invalid JQL query syntax. Check the query and try again.',
        };
      }
      if (status === 403) {
        return {
          success: false,
          message:
            'Permission denied for this search. The user may not have access to the specified project.',
        };
      }
      return {
        success: false,
        message: `Jira search failed (HTTP ${status}). Try a simpler query.`,
      };
    }

    const data = await response.json();
    const issues = data.issues || [];

    if (issues.length === 0) {
      return { success: true, message: 'No issues found matching that query.' };
    }

    const list = issues
      .map((/** @type {{ key: string, fields: any }} */ i) => {
        const f = i.fields;
        return `- **${i.key}**: ${f.summary} [${f.status?.name}] (${f.priority?.name || 'None'}) - ${f.assignee?.displayName || 'Unassigned'}`;
      })
      .join('\n');

    return {
      success: true,
      message: `**Found ${data.total} issue${data.total !== 1 ? 's' : ''}** (showing ${issues.length}):\n\n${list}`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, message: `Search error: ${message}` };
  }
}

// ── Confluence Tools ─────────────────────────────────────

/**
 * Action: read-page
 * Read a Confluence page's content for context.
 * Uses api.asUser().requestConfluence() for user-scoped authentication.
 */
/** @param {{ pageId?: string, spaceKey?: string, title?: string }} payload */
export async function readPage(payload) {
  console.log(
    `[SeaForge readPage] Called with payload: ${JSON.stringify(payload)}`,
  );
  const { pageId, spaceKey, title } = payload;

  try {
    if (pageId) {
      // Try asUser() first (preferred - respects user permissions).
      // Fall back to asApp() if user hasn't completed OAuth consent yet.
      // This is the Forge best practice: asUser() by default, asApp() only
      // when asUser() is unavailable (e.g. Rovo actions before consent).
      let response;
      let usedFallback = false;
      try {
        response = await api
          .asUser()
          .requestConfluence(
            route`/wiki/rest/api/content/${pageId}?expand=body.storage`,
          );
      } catch (authError) {
        const authMsg =
          authError instanceof Error ? authError.message : String(authError);
        if (authMsg.includes('Authentication Required')) {
          console.warn(
            `[SeaForge readPage] asUser() consent not granted, falling back to asApp() v2 API`,
          );
          // Use Confluence v2 API for asApp() - the v1 content API returns
          // 401 "scope does not match" with asApp(). The v2 pages API works
          // with the app's granted scopes.
          response = await api
            .asApp()
            .requestConfluence(
              route`/wiki/api/v2/pages/${pageId}?body-format=storage`,
            );
          usedFallback = true;
        } else {
          throw authError;
        }
      }

      console.log(
        `[SeaForge readPage] Response status: ${response.status}, ok: ${response.ok}, fallback: ${usedFallback}`,
      );

      if (!response.ok) {
        const status = response.status;
        const body = await response.text().catch(() => '(no body)');
        console.error(
          `[SeaForge readPage] Error body: ${body.substring(0, 500)}`,
        );
        if (status === 404) {
          return {
            success: false,
            message: `Page ID "${pageId}" was not found. The user must attach the Confluence page to the Rovo conversation so you can read the correct page ID. Ask them to click the + button in Rovo Chat and attach the page.`,
          };
        }
        if (status === 403) {
          return {
            success: false,
            message: `Permission denied for page ID "${pageId}". The user does not have read access to this page.`,
          };
        }
        return {
          success: false,
          message: `Could not read Confluence page (HTTP ${status}). Ask the user to attach the page to the Rovo conversation and try again.`,
        };
      }

      const page = await response.json();
      console.log(
        `[SeaForge readPage] Success: title="${page.title}", bodyLen=${(page.body?.storage?.value || '').length}`,
      );
      return {
        success: true,
        message: `**${page.title}**\n\n${stripHtml(page.body?.storage?.value || '(No content)')}`,
      };
    } else if (spaceKey && title) {
      const response = await api
        .asUser()
        .requestConfluence(
          route`/wiki/rest/api/content?spaceKey=${spaceKey}&title=${title}&limit=1&expand=body.storage`,
        );

      if (!response.ok) {
        const status = response.status;
        return {
          success: false,
          message: `Could not search for page "${title}" in space ${spaceKey} (HTTP ${status}). Ask the user to attach the page to the Rovo conversation instead.`,
        };
      }

      const searchData = await response.json();
      const page = searchData.results?.[0];
      if (!page) {
        return {
          success: false,
          message: `No page found with title "${title}" in space ${spaceKey}. Ask the user to attach the Confluence page to the Rovo conversation so you can read the correct page ID.`,
        };
      }
      return {
        success: true,
        message: `**${page.title}**\n\nSpace: ${spaceKey}\n\n${stripHtml(page.body?.storage?.value || '(No content)')}`,
      };
    } else {
      return {
        success: false,
        message:
          'No page identifier provided. Ask the user to attach the Confluence page to the Rovo conversation using the + button, then call read-page again with the page ID from the attachment.',
      };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(
      `[SeaForge readPage] Exception: ${message}`,
      error instanceof Error ? error.stack : '',
    );
    return { success: false, message: `Error reading page: ${message}` };
  }
}

// ── People Tools ─────────────────────────────────────────

/**
 * Action: find-people
 * Search for Atlassian users by name or email.
 * Uses api.asUser().requestJira() for user-scoped authentication (matches readPage).
 */
/** @param {{ query?: string }} payload */
export async function findPeople(payload) {
  const { query } = payload;

  if (!query) {
    return {
      success: false,
      message: 'Please provide a name or email to search for.',
    };
  }

  try {
    const response = await api
      .asUser()
      .requestJira(route`/rest/api/3/user/search?query=${query}&maxResults=5`);

    if (!response.ok) {
      const status = response.status;
      if (status === 403) {
        return {
          success: false,
          message: 'Permission denied for user search.',
        };
      }
      return {
        success: false,
        message: `User search failed (HTTP ${status}).`,
      };
    }

    const users = await response.json();
    if (users.length === 0) {
      return { success: true, message: `No users found matching "${query}".` };
    }

    const list = users
      .map(
        (
          /** @type {{ displayName?: string, emailAddress?: string, active?: boolean }} */ u,
        ) =>
          `- **${u.displayName || 'Unknown'}** (${u.emailAddress || 'no email'}) - ${u.active ? 'Active' : 'Inactive'}`,
      )
      .join('\n');

    return {
      success: true,
      message: `**Users matching "${query}":**\n\n${list}`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, message: `Error searching users: ${message}` };
  }
}

// ── Helpers ──────────────────────────────────────────────

/**
 * Extract plain text from Atlassian Document Format (ADF).
 */
/** @param {any} adf */
function extractAdfText(adf) {
  if (!adf) return '';
  if (typeof adf === 'string') return adf;

  let text = '';
  /** @param {any} node */
  function walk(node) {
    if (node.text) text += node.text;
    if (node.type === 'hardBreak') text += '\n';
    if (node.type === 'mention' && node.attrs?.text) text += node.attrs.text;
    if (node.content) node.content.forEach(walk);
  }
  walk(adf);
  return text.trim();
}

/**
 * Strip HTML tags for simple text extraction.
 */
/** @param {string} html */
function stripHtml(html) {
  if (!html) return '';
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 4000);
}
