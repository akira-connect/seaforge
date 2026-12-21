---
name: read-context
description: Gather Jira, Confluence, and team context for BabySea image generation prompts.
---

# Read Context

Gather only relevant Atlassian context before proposing an image prompt.

## Tools

### read-issue

Read the Jira issue summary, description, labels, priority, status, assignee, reporter, project, issue type, and recent comments.

Pass `issueKey`, for example `KAN-5`. Call this before generating a prompt for a specific Jira issue.

### search-issues

Search Jira issues using JQL. Pass `jql` and optionally `maxResults` (default 10).

Useful patterns:

- `project = KAN AND labels = design`
- `summary ~ "hero image" ORDER BY created DESC`
- `assignee = currentUser() AND status = "In Progress"`

Do not invent issue keys or project names.

### read-page

Read Confluence page content by `pageId`, or by `spaceKey` and `title`.

Use this for brand guidelines, campaign copy, design specifications, or page illustrations.

### find-people

Search Atlassian users by name or email with `query`.

Use people context only when ownership or collaboration is relevant to the requested visual.

## Workflow

1. For a Jira issue, call `read-issue` with the issue key. This is MANDATORY when an issue is attached. Never skip it.
2. For related work, use `search-issues` with a scoped JQL query.
3. For a Confluence page or brand guide, call `read-page` with the numeric page ID. This is MANDATORY when a page is attached. Never skip it. The attachment URL looks like: `https://<site>.atlassian.net/wiki/spaces/MAR/pages/6422529/Page+Title`. Extract `6422529` (the number after `/pages/`). If no numeric ID is visible, use spaceKey and title instead. NEVER fabricate an error without calling the tool.
4. For ownership or team context, call `find-people` only when needed.
5. Extract the visual subject, audience, style, colors, composition, and required text from the FULL content returned by the tool.
6. Detect the best aspect ratio from labels and content (banner=16:9, ultra-wide/cinematic=21:9, social=1:1, story=9:16).
7. Detect the best model from provider: Runway default is Nano Banana 3, BabySea default is Runway Gen 4 Image.
8. Build a detailed image prompt yourself from the gathered context, with the detected model and ratio. Do NOT call suggest-prompt.

## Prompt Rules

- Prefer issue and page facts over generic marketing language.
- Preserve exact names, labels, and approved terms.
- Do not assume brand colors or visual styles when the source has no evidence.
- Ask for missing campaign requirements instead of inventing them.
- Keep model-specific fields, provider routing, moderation, seed, and resolution out of the context summary.
