# Changelog

All notable changes will be documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

- Added for new features.
- Changed for changes in existing functionality.
- Deprecated for soon-to-be removed features.
- Removed for now removed features.
- Fixed for any bug fixes.
- Security in case of vulnerabilities.

---

## [Unreleased]

### Static Site (SeaForge Homepage) - 2026-12-29

- Fixed all 58 asset paths in `index.html` — removed erroneous `public/`
  prefix from every `src` and `href` reference (images, icons, favicon,
  manifest). After the 2026-12-25 move of `index.html` into `public/`,
  paths like `public/icon.png` resolved to `/public/public/icon.png`,
  returning 404 for all images, icons, and the web manifest.

### Static Site (SeaForge Homepage) - 2026-12-25

- Added `wrangler.jsonc` - explicit Worker configuration for `seaforge`
  (assets-only Worker, no script entry point).
- Changed Static asset root is now `./public` (`assets.directory` in `wrangler.jsonc`).
  Files in `public/` are served from the site root, so `public/llms.txt`
  resolves at `/llms.txt`.
- Moved `index.html` from the project root into `public/`.

## [9.2.2] - 2026-12-23

### Added

- **AI discoverability files** (`public/`): `llms.txt`, `llms-full.txt`,
  `robots.txt`, `sitemap.xml`, `agent-capabilities.json`, and `manifest.json`.
  Enables AI systems (ChatGPT, Claude, Gemini, Perplexity) to accurately
  describe SeaForge's capabilities, models, and MCP tools.
- **Agent Capability Manifest** (`public/agent-capabilities.json`): Machine-
  readable JSON describing all 10 MCP tools with inputs, outputs, cost
  implications, permission boundaries, and approval requirements. Lists all
  8 provider/model combinations, 5 Atlassian surfaces, and security model.
- **Schema.org JSON-LD** (`index.html`): Structured `SoftwareApplication`
  markup for Google, Bing, and AI search rich results.
- **HTML link tags** (`index.html`): `<link rel="alternate">` for `llms.txt`
  and `agent-capabilities.json` discovery by crawlers.
- **Full favicon set** (`index.html`): Added `favicon-32x32.png`,
  `favicon-16x16.png`, `apple-touch-icon.png`, and `manifest.json` refs.

### Changed

- **Model count wording** (`index.html`): "8 frontier models" → "8
  provider/model combinations" in proof strip and FAQ to clarify that
  BabySea's 2 models access Runway Gen 4 through the BabySea API.
- **Meta description** (`index.html`): Aligned with README canonical text.

## [9.2.1] - 2026-12-22

### Added

- Cloudflare Pages badge in README (monitors `seaforge.babysea.workers.dev`).
- Homepage deployed to Cloudflare Pages via GitLab integration (auto-builds
  on push to main). No CI/CD job or Cloudflare tokens needed in GitLab.

### Changed

- GitLab CI: removed `deploy:homepage` wrangler job - Cloudflare deploys
  directly from GitLab via its own Git integration (same pattern as Monica
  with AWS Amplify). Replaced with documentation comment.
- README CI/CD tech stack row updated to include Cloudflare Pages deployment.

## [9.2.0] - 2026-12-22

### Added

- SeaForge homepage (`index.html`): Static landing page at
  [seaforge.babysea.live](https://seaforge.babysea.live) for Atlassian users
  and hackathon judges. Includes hero section, 8-stat proof strip, 6 feature
  cards, screenshot gallery (Jira, Confluence, Rovo, Teamwork Graph), 4-step
  workflow, models section (8 models across 2 providers), MCP section with
  compatible agent icons, getting started guide, 17-item FAQ, and closing CTA.
  Open Graph and Twitter Card meta tags with CDN-hosted card image.
- MCP section on homepage: Dedicated section showing 5 compatible agents
  (GitHub Copilot, Claude Code, Cursor, Windsurf, VS Code) with brand icons
  and all 10 exposed Forge MCP tools.
- Standalone MCP server (`mcp/`): TypeScript MCP server for open-source users
  to connect SeaForge tools to external AI agents without Atlassian Forge.
  Mirrors all 10 Forge MCP tools with BabySea, Runway, and Atlassian REST
  clients. Supports Claude Code, Cursor, VS Code, and Windsurf.

### Changed

- Homepage proof strip expanded from 4 to 8 items: added Atlassian surfaces,
  Jira & Confluence native, text/image editing modes, and unlimited with key.
- Homepage FAQ expanded from 10 to 17 questions: added models, attach/insert
  workflow, Teamwork Graph, MCP, data storage, stale key troubleshooting, and
  text-link rendering.
- Feature card icons: paired icons now render in separate boxes instead of a
  shared background. MCP feature card uses Forge icon.
- Icon paths reorganized into subfolders: `atlassian/`, `inference/`, `mcp/`,
  `git/`, `infra/`, `platform/`, `social-media/`, `support/`.
- Screenshot paths moved from `public/` to `public/platform/`.
- GUIDE.md Section 6: replaced "coming soon" with actual Jira panel attach
  steps (feature exists in code). Section 7: replaced vague dashboard
  description with Confluence page attachment upload steps.
- GUIDE.md: added "Available models" table with all 8 models, speeds, and
  21:9 availability note.
- Submission "Confluence Dashboard" description corrected: dashboard is for
  quota and API key management, not direct image insertion.

### Fixed

- AGENTS.md: stale free tier count "5 free images" → "20 free images" (bumped
  in v8.8.0). Function count "12" → "13" (matches manifest). Added missing
  `seaforge-panel.jsx` to file structure tree.
- `skills/generate-images/SKILL.md`: three stale "5 images" references updated
  to "20 images" to match current `FREE_TIER_LIMIT`.
- `quota.js` code comments: stale "5 property keys" and "5 slots" references
  updated to "20" to match `FREE_TIER_LIMIT = 20`.
- OG image URL updated to CDN: `https://cdn.babysea.live/assets/oss/seaforge-card.png`.

## [9.1.0] - 2026-12-22

### Fixed

- Teamwork Graph connector sync endpoint (Critical): `syncGenerations` in
  `connector.js` called `GET /v1/image/list` which returned 404 after the
  BabySea API route refactoring. Fixed to `GET /v1/content/list` (the current
  endpoint). This caused every connector CREATED/UPDATED event to fail bulk
  sync, leaving only real-time provenance as the indexing path.
- Connector response parsing: `data.generations || data.data` fallback
  incorrectly extracted the `data` object itself instead of the nested
  `data.generations` array. Fixed to `data.data?.generations`.
- Connector field mapping: `generation_model` and `generation_provider`
  don't exist in the BabySea API response. Fixed to `model_identifier`
  and hardcoded `'BabySea'` provider (connector only syncs BabySea
  generations). Also fixed `created_at` → `generation_created_at` and
  added `generation_completed_at` for `lastUpdatedAt`.
- Connector generation status filter: BabySea API returns `'succeeded'`
  not `'completed'`. Fixed filter to match actual API status value.
- Connector now filters out failed and removed generations before ingestion
  (`generation_status === 'succeeded' && !generation_removed`).
- Connector sync failure now returns a descriptive error message instead of
  bare `{ success: false }`.

## [9.0.0] - 2026-12-21

### Added

- `read:page:confluence` scope: Required for `asApp()` fallback to read
  Confluence pages via the v2 API when user OAuth consent is not yet granted.
  Triggers a major version bump (v3 → v4) requiring site admin approval.

### Changed

- `readPage` action: Try `asUser()` first (preferred, respects user
  permissions). Fall back to `asApp()` with Confluence v2 API
  (`/wiki/api/v2/pages/{id}?body-format=storage`) when `asUser()` throws
  "Authentication Required" (user hasn't completed OAuth consent).
  This fixes Confluence page reading for new installations where the user
  interacted with Jira first (triggering Jira consent) but never triggered
  Confluence consent.
- `read-page` action: `pageId` input changed from `required: false` to
  `required: true`. Description now includes Confluence URL format with
  extraction instructions for the agent. This forces the LLM to extract
  and provide the page ID from the attachment URL.
- Agent prompt: Added explicit Confluence URL extraction pattern
  (`/wiki/spaces/MAR/pages/6422529/Title` → extract `6422529`) in
  CONTEXT IDENTIFICATION section. Trimmed to stay within prompt limits.
- `AGENT_INSTRUCTIONS.md`: Synced with manifest prompt - same URL patterns.
- `skills/read-context/SKILL.md`: Step 3 updated with URL format example.

### Fixed

- Rovo agent never calls `read-page` for Confluence (Critical): The agent
  saw the Confluence page attachment URL but couldn't extract the numeric
  page ID, so it skipped calling the tool and fabricated "authentication
  issue". Root cause: `pageId` was `required: false` and the action
  description didn't explain the URL format. Fixed by making `pageId`
  required and adding extraction instructions to both the action description
  and agent prompt.
- Confluence `readPage` fails with "Authentication Required" (Critical):
  `api.asUser().requestConfluence()` throws when the user hasn't completed
  per-user OAuth consent for Confluence scopes. This happens when the user
  only interacted via Jira (auto-consent) or Rovo (no browser consent flow).
  Fixed with `asApp()` fallback using Confluence v2 API + `read:page:confluence`
  scope.
- Teamwork Graph ingestion fails with "Unsupported entity type" (Critical):
  `graph.setObjects()` in both `provenance.js` and `connector.js` used the
  old schema (`externalId`, `objectType`, `title`, `attributes`). The
  Teamwork Graph API now requires the v2 schema (`schemaVersion: '1.0'`,
  `id`, `displayName`, `permissions`, nested `'atlassian:document'` with
  `type.category` and `content`). Updated both files to the new format.
  Objects now use `category: 'IMAGE'` and embed generation metadata
  (model, provider, source) in `content.text` for Rovo Search indexing.
- Stale Teamwork Graph connection IDs cause ingestion warnings (Medium):
  After multiple connector disconnect/reconnect cycles, old connection IDs
  remained in KVS causing `"Connection not found"` warnings during
  provenance ingestion. Added auto-cleanup: when `graph.setObjects()` fails
  with `"Connection not found"`, the stale connection ID is automatically
  removed from KVS.

## [8.9.0] - 2026-12-21

### Added

- Getting Started Guide (`docs/GUIDE.md`): 10-section guide covering every
  SeaForge feature, Jira panel, Rovo agent (Jira + Confluence), BYOK, attach/
  insert, Teamwork Graph, MCP, troubleshooting. Includes installation steps,
  conversation starters, example conversation, Marketplace links, and contact info.

### Changed

- Connector validation hardened: `validateConnectionHandler` now enforces
  3-layer validation: empty check, `bye_` prefix enforcement, and live API
  validation against `/health/inference/models` (was `/health` which is public
  and accepts any key).
- `BABYSEA_API_BASE_URL` removed: Hardcoded to `https://api.us.babysea.ai/v1`
  in `babysea-client.js`. Removed env var from `.gitlab-ci.yml` and README.
  Matches Runway's single-region pattern.
- Connector `siteUrl` field removed: Removed from `manifest.yml` form config
  and `connector.js` code. The field was only used as a fallback URL for graph
  objects and added unnecessary complexity to the setup form.
- LinkedIn post: Added second post announcing Atlassian Marketplace availability.

### Fixed

- Connector accepted any API key: `validateConnectionHandler` hit `/health`
  endpoint which returns 200 for any key (public health check). Now uses
  `/health/inference/models` which requires a valid BabySea key (401 for invalid).

## [8.8.0] - 2026-12-20

### Changed

- Free tier quota bumped from 5 → 20: Every Atlassian user now gets 20 free
  image generations (shared across Jira and Confluence, both providers). Updated
  `FREE_TIER_LIMIT`, all error messages, agent prompt, UI fallback limits, and
  documentation.
- UI components deduplicated: Extracted shared `SeaForgePanel` component from
  `issue-panel.jsx` and `dashboard.jsx`. Both files are now thin wrappers (~15
  lines) importing the shared component. Zero behavior change.
- UI resolver model default aligned: `runwayGenerate` in `ui-resolver.js` now
  uses the imported `RUNWAY_DEFAULT_TEXT_MODEL` constant (`nano_banana_3`) instead
  of hardcoded `'gen4_image'`. Matches the Rovo action handler default and avoids
  Forge 55-second timeouts from slower models.

### Fixed

- reserveSlot overwrites existing slot data on every call (Medium): The
  PUT-only design called `putAppProp` on every slot 1→N, overwriting timestamps
  and metadata of already-taken slots. Now uses GET-then-PUT: reads each slot
  first (read-only, no overwrite), only PUTs on the first free slot. On GET
  failure (transient network error), falls through to PUT instead of skipping
  the slot. Cross-product safety preserved via dedup lock.
- Runway client missing requireUserKey guard - free quota bypass (Critical):
  `resolveRunwayKey` had no `requireUserKey` parameter. When `isOwnKey=true`
  (quota skipped) but `kvs.getSecret` failed transiently, it silently fell back
  to the service key - generating on the shared key without consuming a quota
  slot. Added `requireUserKey` guard to `resolveRunwayKey`, `runwayFetch`, and
  `pollTask`. When `isOwnKey=true`, the entire chain refuses to fall back to the
  service key. Now symmetric with BabySea's existing design.
- Runway action handler and UI resolver not passing isOwnKey (Critical):
  Neither `runwayGenerate` (Rovo action) nor the UI resolver passed `isOwnKey`
  to `generateRunwayImage`, so the `requireUserKey` guard was never activated.
  Both now pass `isOwnKey` through to prevent service key fallback for own-key
  users.
- Orphaned deleteApiKey resolver (Low): Removed unused `deleteApiKey` handler
  that only deleted the BabySea key. The UI uses `deleteUserKey` which correctly
  deletes both provider keys.
- Dedup result key not cleaned up after replay (Low): `sf:dedup-result:{accountId}`
  was written by the primary dispatch but never deleted after the duplicate
  dispatch read it. Added `clearDedupResult(accountId)` called after
  `getDedupResult()` in both action handlers.
- Connector syncGenerations unbatched - exceeds 100-object API limit (Low):
  `graph.setObjects` was called with the entire array. Added batching loop:
  slices objects into chunks of 100, processes sequentially, aggregates
  accepted/rejected counts.

## [8.7.0] - 2026-12-17

### Changed

- Agent prompt: Workflow restructured to step 0 (CHECK PROVIDER + GATHER
  CONTEXT in parallel) → step 1 (PROCESS CONTEXT) → step 2 (CHOOSE MODEL).
  Parallel tool calls save ~1-2s per conversation. Context reading is now
  MANDATORY with no escape clause.
- Agent prompt: Added explicit intelligence rule: "NEVER say authentication
  issue unless the tool explicitly returned a permission error."
- Agent prompt: Added CONTEXT IDENTIFICATION section explaining that Rovo
  does NOT auto-inject page ID or issue key - the agent must extract it from
  the attachment or ask the user to attach.
- AGENT_INSTRUCTIONS.md: Synced with manifest - parallel step 0, mandatory
  context reading, no suggest-prompt.
- read-context/SKILL.md: Steps 1 and 3 marked MANDATORY. Step 8 changed
  from "call suggest-prompt" to "build prompt yourself."

### Fixed

- Rovo agent skips read-page and read-issue entirely (Critical): Production
  logs confirmed zero `read-page-fn` or `read-issue-fn` invocations over 2 days.
  The agent fabricated "authentication issue reading the page content directly"
  without ever calling the tools. Root cause: the agent prompt step 1 had an
  escape clause ("Skip this step if the user provides a clear description
  directly") which the LLM interpreted as permission to skip when it saw the
  attachment title. Fixed by making context reading MANDATORY when an attachment
  is present and removing the skip clause.
- generate-images skill missing Runway tool dependencies (Critical):
  `manifest.yml` skill declaration for `generate-images` only listed 4 tools
  (babysea-generate, babysea-models, check-quota, suggest-prompt) but was
  missing `runway-generate` and `runway-models`. Since Runway is the default
  free-tier provider, this could prevent the most common generation flow from
  working via the skill path. Added both Runway tools to dependencies.
- Workflow step ordering inconsistent between manifest and docs (Critical):
  Manifest prompt numbered workflow started at step 1 (GATHER CONTEXT) with
  `check-quota` mentioned only in prose ("Always call check-quota FIRST").
  `AGENT_INSTRUCTIONS.md` correctly had CHECK PROVIDER as step 1. Unified
  both to step 0 with `check-quota` and context reading as parallel calls.
- read-context skill contradicts manifest - tells agent to call suggest-prompt
  (Critical): `skills/read-context/SKILL.md` step 8 said "Pass the gathered
  context to suggest-prompt" while the manifest says "NEVER call suggest-prompt."
  Fixed to "Build a detailed image prompt yourself."
- Generic error messages in readPage, searchIssues, findPeople (Medium):
  `readPage` returned "Could not read the Confluence page" for all failures
  (404, 403, 500). The LLM interpreted this as "authentication issue."
  `searchIssues` returned "Invalid JQL query or search failed." `findPeople`
  returned "User search failed." All now return HTTP status-specific messages
  (404 = not found, 403 = permission denied) with actionable guidance.
- ADF text extraction drops hardBreak and mention nodes (Medium):
  `extractAdfText()` only extracted `.text` nodes. `hardBreak` (line breaks)
  and `mention` (@-mentions) were silently dropped, causing paragraphs to
  merge and losing mention context. Added handling for both node types.
- Confluence page content truncated at 2000 chars (Medium): `stripHtml()`
  capped output at 2000 characters. Key context (design requirements, brand
  colors) past that point was invisible to the agent. Increased to 4000 chars.

## [8.6.0] - 2026-12-15

### Added

- `storeDedupResult(accountId, result)` in `seaforge-utils.js`: stores the
  full action response in KVS so the dedup dispatch can replay it.
- `getDedupResult(accountId)` in `seaforge-utils.js`: reads the stored result
  after lock release.
- `waitForDedupRelease(accountId)` in `seaforge-utils.js`: polls the lock
  key every 3 seconds (max 50 seconds) until released, so the duplicate
  dispatch response arrives after the real generation.

### Changed

- Dedup lock key changed from `sf:dedup:{accountId}:{timeBucket}` to
  `sf:dedup:{accountId}` (no time component).
- Dedup-blocked dispatch now waits + replays instead of returning immediately.
- Agent prompt: added "ALWAYS re-call check-quota before EVERY generation"
  rule in both INTELLIGENCE RULES and step 1 (CHECK PROVIDER).
- Updated `AGENT_INSTRUCTIONS.md`, `AGENTS.md`, `README.md`, skills, blog
  post, submission, and security form to reflect new dedup architecture.

### Fixed

- Time-bucket dedup fails on 21+ second dispatch gap (Critical): Rovo's
  dual-dispatch between Jira and Confluence can be 20-30+ seconds apart
  (measured in production logs). The 15-second time-bucket dedup lock
  (`sf:dedup:{accountId}:{bucket}`) let both dispatches through, burning 3x
  BabySea API calls for 1 user request. Replaced with per-accountId lock
  (`sf:dedup:{accountId}`) using `FAIL_IF_EXISTS` - no time window, first
  dispatch wins unconditionally.
- Dedup response hides image from user (Critical): Rovo shows whichever
  dispatch response arrives last. The duplicate dispatch returned a no-op
  message ("Generation completed via another channel") that overwrote the
  real image. Fixed: duplicate dispatch now waits for lock release, reads
  the stored generation result from KVS (`sf:dedup-result:{accountId}`), and
  returns the same image response. Both dispatches return the image URL.
- Stale lock from crashed function blocks future generations (Medium):
  Added 60-second TTL-based stale lock recovery. On `FAIL_IF_EXISTS` failure,
  checks if existing lock timestamp exceeds TTL, overwrites if stale.
- Rovo agent uses stale provider after API key change (Medium): When a
  user switches their API key mid-conversation (e.g., BabySea → Runway), the
  agent continued proposing the previous provider's model. Added explicit
  agent prompt instruction: "ALWAYS re-call check-quota before EVERY
  generation."

## [8.5.0] - 2026-12-15

### Added

- GitLab CI deploy stage: New `deploy:forge` job deploys Marketplace app to
  development on every push to `main`. Requires `FORGE_EMAIL` and
  `FORGE_API_TOKEN` CI/CD variables. Hackathon deploys remain manual via CLI.
- Forge deployment badge: Dynamic shields.io badge in README tracking latest
  pipeline status via GitLab public API (project ID `90218699`).

### Changed

- Agent prompt: Added "RETRY IS FORBIDDEN" block, error-stop rule in step 5,
  and new-context-as-new-request rule in intelligence rules.
- AGENT_INSTRUCTIONS.md: Added retry rules section matching manifest prompt.

### Fixed

- Dedup blocks user from seeing generated image (Critical): Rovo dispatches
  actions to both Jira and Confluence simultaneously. The dedup lock caused the
  second invocation to return "already being generated" with no image. When Rovo
  showed that response instead of the one with the actual image, the user saw
  nothing. Fixed dedup response to return `success: true` with "Do NOT call this
  tool again" so Rovo treats it as a final answer and does not retry.
- Rovo agent retries generation tool on perceived failure (Critical): The
  agent retried `babysea-generate` 3 times (6 total invocations with
  dual-dispatch), burning 5 paid BabySea API credits for 0 visible images.
  Strengthened agent prompt with explicit "RETRY IS FORBIDDEN" section: if the
  tool returns any error (500, timeout, duplicate), STOP and report to user.
  New user context (upload, new description) is a new request, not a retry.

## [8.4.0] - 2026-12-14

### Changed

- AGENTS.md: Added dual app ID table (Marketplace + Hackathon), full deploy
  workflow with auth/install/upgrade commands, both provider key resolution docs,
  validation endpoints, and complete file structure tree.
- README.md: Added `ui-resolver.js`, `resolvers/ui-resolver.js`,
  `frontend/main-ui-kit/*.jsx`, and `AGENT_INSTRUCTIONS.md` to source files table.
- SKILL.md (generate-images): Fixed `babysea-generate` input names
  (`generation_ratio` → `ratio`, `generation_output_format` → `outputFormat`),
  added provider selection section, provenance inputs (`sourceIssue`, `sourcePage`,
  `sourceType`), and `suggest-prompt` style enum values.
- AGENT_INSTRUCTIONS.md: Updated validation endpoints and provider docs.
- sast-ruleset.toml: Updated egress comment block to list all Runway and
  BabySea domains matching `manifest.yml` (was only 3 domains, now complete).
- model-schema/: Moved from `src/` to `docs/` (documentation, not runtime).

### Fixed

- BabySea generate returns `BSE2001` 400 (Critical): `babysea-client.js`
  sent `generation_enhance_prompt: 'off'` in the request body, which is not in
  the BabySea `runway/gen-4-image` schema. Zod validation rejected the unknown
  field. Removed `enhancePrompt` from the function signature, request body, and
  `babysea-actions.js` call site.
- Runway API key validation always fails (Critical): `validateRunwayKey()`
  hit `/v1/organization/credit_balance` which does not exist in the Runway API
  (returns 404). Users could not save a valid Runway key, the UI showed "The
  Runway API key is invalid." Changed to `/v1/organization` per the OpenAPI spec.
- `getRunwayCredits()` same wrong endpoint: Also hit the non-existent
  `/v1/organization/credit_balance`. Changed to `/v1/organization` and added
  `data.creditBalance` to the fallback chain (actual field name in the response).
- BabySea error logged as `[object Object]`: The error response has nested
  structure `{ error: { code, type, message } }` but the handler used
  `body.error || body.message` where `body.error` is an object. Fixed to
  `body.error?.message || body.message || body.error || ''`.

## [8.3.0] - 2026-12-14

### Removed

- Unused `RUNWAY_MODELS` import from `resolvers/ui-resolver.js`.
- Unused `getProvider as getProviderPref` import from `resolvers/ui-resolver.js`.

### Fixed

- UI panel `runwayGenerate` bypassed all protections (Critical): The resolver
  had no `authorizeUser()`, `acquireDedup()`, or `reserveSlot()` calls. Any user
  could bypass the 5-free-tier quota entirely by calling `invoke('runwayGenerate')`
  from the Jira or Confluence panel. Added full parity with `runway-actions.js`:
  authorization gate, dedup lock, atomic quota reservation, slot rollback on
  failure, and dedup release in `finally`.
- UI panel `suggestFromContext` used bare `fetch()` for Jira (Medium): Ran as
  app identity instead of user identity, bypassing user permissions. Switched to
  `api.asUser().requestJira(route\`...\`)`with proper`route` template encoding.
- UI panel `attachImageToIssue` used bare `fetch()` for Jira (Medium): Same
  app-identity issue. Switched to `api.asUser().requestJira(route\`...\`)`.
- `suggestPrompt` missing try/catch: Only action handler without error
  wrapping. Added consistent try/catch returning `{ success, message }`.
- Non-Gen4 models silently fall back on `21:9`: `runway-client.js` now logs
  `console.warn()` when a ratio is not natively supported and falls back to `1:1`.

## [8.2.0] - 2026-12-14

### Fixed

- Root cause of "trouble accessing"/"technical error" on `read-issue`:
  `readIssue`, `searchIssues`, and `findPeople` used `@forge/api`'s bare
  `fetch()` (app-scoped auth) instead of `api.asUser().requestJira()`.
  When invoked from a Rovo agent conversation, app-scoped calls lack the
  user's permission context, causing silent 403/401 failures. Switched all
  three functions to `api.asUser().requestJira(route\`...\`)`, matching the
pattern already used by `readPage`with`api.asUser().requestConfluence()`.
- Removed unused `fetch` import from `atlassian-actions.js`.

## [8.1.0] - 2026-12-14

### Added

- `21:9` ultra-wide ratio support for Runway Gen 4 Image, Gen 4 Image Turbo,
  and BabySea unified schema. Native resolution maps to `2112:912`.
- Agent instructions updated with `21:9` use case: ultra-wide banners,
  cinematic headers.

### Changed

- `generate-images` skill: both `runway-generate` and `babysea-generate` ratio
  lists now include `21:9`.
- `read-context` skill: workflow ratio detection updated to map ultra-wide and
  cinematic contexts to `21:9`.
- Model schemas (`runway-gen-4-image.json`, `runway-gen-4-image-turbo.json`):
  `generation_ratio` enum extended with `"21:9"`.
- `_MODEL_SCHEMA.md`: ratio tables and native resolution mappings updated for
  Gen 4 Image, Gen 4 Image Turbo, and BabySea models.
- `runway-client.js`: ratio map extended with `'21:9': '2112:912'` for both
  `gen4_image` and `gen4_image_turbo`.
- `babysea-client.js`: JSDoc `generation_ratio` values updated.

### Fixed

- `runway-gen-4-image.json`: removed redundant `minItems: 0` from
  `generation_input_file` (JSON Schema default is already 0).

## [8.0.0] - 2026-12-14

### Added

- `authorize-user.js`: Shared authorization module. Verifies the calling user
  is an authenticated Atlassian site member via `GET /rest/api/3/myself` using
  `asUser()`. Includes accountId mismatch detection for defense-in-depth.
- `read:jira-user` scope in `manifest.yml` (required for `/myself` endpoint).
- Full egress whitelist for Runway and BabySea domains in both `backend` and
  `client` sections:
  - Runway: `*.runwayml.com`, `*.runwayml.cloud`, `api.runwayml.com`,
    `api.dev.runwayml.com`, 4 S3 buckets, 5 CloudFront distributions.
  - BabySea: `*.babysea.ai`, `*.babysea.delivery`, `us.babysea.ai`,
    `api.us.babysea.ai`, `app.us.babysea.ai`, `us.babysea.delivery`,
    `api.us.babysea.delivery`, `cdn.babysea.live`.

### Changed

- Egress policy expanded from 3 addresses to full provider domain coverage.
  Previous config only listed `api.us.babysea.ai`, `api.dev.runwayml.com`,
  and `cdn.babysea.live`. Image output URLs from CloudFront and delivery
  CDNs were not whitelisted, causing potential fetch failures.

### Fixed

- EcoScanner AMS-81217 (P2 Severe): Authorization bypass in `checkQuota`.
  `canGenerate` → `countUsedSlots` → `hasAppProp` called `api.asApp()` without
  verifying the user. Added `authorizeUser()` gate that calls
  `api.asUser().requestJira(/rest/api/3/myself)` before any `asApp()` call.
- EcoScanner AMS-81216 (P2 Severe): Authorization bypass in
  `babyseaGenerate`. `reserveSlot` → `putAppProp` called `api.asApp()` without
  verifying the user. Same `authorizeUser()` gate applied.
- Runway actions had the same pattern: `runwayGenerate` → `reserveSlot` →
  `putAppProp` also lacked user verification. Fixed symmetrically.
- `checkQuota` error catch returned `success: true`: Now returns
  `success: false` so the agent correctly detects failures.

## [7.35.0] - 2026-12-13

### Changed

- Quota storage migrated from `@forge/kvs` (product-scoped) to Forge App
  Properties (site-scoped). `reserveSlot` uses PUT status 201 (created) vs
  200 (updated) to detect slot availability.
- BabySea actions now log symmetrically with Runway: entry log with accountId
  and prompt preview, slot reservation with remaining count, completion log
  with genId, own-key skip log.
- Dedup lock uses time-bucket key (`sf:dedup:{accountId}:{bucket}`) instead of
  prompt hash, catches dual-dispatch even when agents build different prompts.
- BabySea client User-Agent and SDK version bumped to 7.35.0.
- Quota error message unified: "Add your own API key" (both providers).

### Fixed

- Root cause of Jira/Confluence split quota: Forge `@forge/kvs` is scoped
  per product installation; Jira and Confluence each had separate 5-slot
  namespaces. Replaced KVS with Forge App Properties REST API
  (`/rest/forge/1/app/properties/sf-q-{accountId}-{slot}`) which is site-scoped.
  Both products now share the same 5 slots.
- Dedup lock leak in runway-actions.js: When `reserveSlot` threw
  `QUOTA_EXCEEDED`, the function returned without releasing the dedup lock.
  Added `await releaseDedup(lockKey)` before the error return (matching babysea).
- BabySea `validateApiKey` could throw: Missing try/catch meant network
  errors propagated as unhandled exceptions. Now returns `false` on error
  (matching Runway's `validateRunwayKey`).
- BabySea API errors lost detail: `babyseaFetch` threw generic `'API_ERROR'`
  without HTTP status or message. Now extracts `body.error || body.message` and
  throws `'BABYSEA_API_ERROR: {status} {detail}'` (matching Runway pattern).
- Manifest `outputFormat` inconsistency: BabySea said "png or jpg", Runway
  said "png or jpeg". Unified to "png or jpg" in both.

## [7.34.0] - 2026-12-13

### Added

- `acquireDedup()` and `releaseDedup()` in `seaforge-utils.js` using DJB2
  hash of `accountId + prompt[:100]` as fingerprint.

### Fixed

- Root cause of "propose twice" and 500 errors: Rovo dispatches the same
  action to both Jira and Confluence installations simultaneously. Without
  dedup, one user confirmation triggered 2 generations and burned 2 quota
  slots. The second call could also hit Forge platform timeouts (500).
- Both `runwayGenerate` and `babyseaGenerate` now acquire an atomic
  `FAIL_IF_EXISTS` dedup lock (`sf:dedup:{accountId}:{promptHash}`) before
  generating. The second concurrent call returns "already in progress" without
  reserving a slot or calling the API.
- Lock is released in a `finally` block (success or failure).

## [7.33.0] - 2026-12-13

### Changed

- `countUsedSlots()` replaced destructive `FAIL_IF_EXISTS` probes with
  read-only `kvs.get()`. Eventually consistent reads are acceptable for
  display because `reserveSlot()` (atomic) is the enforcement point.
- Added `hasOwnKey()` export to `quota.js` for clean own-key bypass.
- `resetQuota()` refactored: organized legacy cleanup into loops over prefix
  arrays instead of scattered try/catch blocks.
- `babysea-actions.js`: post-generation `canGenerate()` wrapped in try/catch
  so a KVS read failure cannot mask a successful generation.
- Both UI panels (issue-panel, dashboard): reset handler uses returned quota
  object for instant badge update, plus background `refreshQuota()` for
  eventual consistency.

### Removed

- Unused `canGenerate` import from `runway-actions.js`.

### Fixed

- Root cause of concurrent slot collision: `countUsedSlots()` probed keys
  with `FAIL_IF_EXISTS` then deleted the probe. This created phantom keys that
  blocked concurrent `reserveSlot()` calls and could leave orphaned probes
  after a failed delete. Two Forge invocations (Jira + Confluence) for the same
  user both claimed `genId=1` because the probe interfered with reservation.
- TOCTOU race eliminated: generation actions no longer call `canGenerate()`
  as a gate before `reserveSlot()`. Now `hasOwnKey()` → `reserveSlot()` directly,
  making the check+reserve a single atomic path. `FAIL_IF_EXISTS` is the sole
  enforcement point.
- Quota display stale on error: `getUnifiedQuota` resolver returned fake
  `5/5` on KVS errors, masking real issues. Now returns `success: false` with
  zero remaining so the UI shows an error state instead of misleading data.
- Reset quota shows stale count: `resetQuota` now reads back fresh quota
  after clearing slots and returns it in the response. UI uses the returned
  quota for immediate accuracy instead of a delayed `refreshQuota()` call.

## [7.32.0] - 2026-12-12

### Removed

- Internal quota system from `babysea-client.js`: `getUsage`, `incrementUsage`, `reserveFreeTierSlot`, `releaseFreeTierSlot`, `completeFreeTierSlot`, `canGenerate`, `FREE_TIER_LIMIT`.
- Internal quota system from `runway-client.js`: `canRunwayGenerate`, `reserveRunwaySlot`, `completeRunwaySlot`, `releaseRunwaySlot`, `RUNWAY_FREE_TIER_LIMIT`.
- `skipInternalQuota` parameter from `generateImage()` and `generateRunwayImage()`.
- Legacy resolver endpoints: `generateImage`, `listModels`, `estimateCost`, `getQuota`, `saveApiKey`, `getApiKeyStatus`, `getRunwayQuota`.
- Debug `console.log` statements from `getUnifiedQuota` resolver.
- `friendlyError` helper (was only used by removed `generateImage` resolver).
- Unused imports: `generateImage`, `getUsage`, `listModels`, `canRunwayGenerate` from ui-resolver.

### Fixed

- Root cause of Jira/Confluence quota mismatch: Three independent quota slot namespaces existed - `usage-slot:` (babysea-client.js), `runway-usage-slot:` (runway-client.js), and `sf:slot:` (quota.js). The UI displayed `sf:slot:` counts, but the old resolver `generateImage` spent from `usage-slot:`, causing quota to drift.
- Unified all quota tracking to a single `sf:slot:{accountId}:{1-5}` namespace in `quota.js`.

## [7.31.0] - 2026-12-12

### Removed

- `runway-credits` action, function, MCP tool, and conversation starter.
- Agent actions reduced from 11 to 10 (symmetric: 2 BabySea + 2 Runway + 2 shared + 4 Atlassian).
- MCP tools reduced from 11 to 10.

## [7.30.0] - 2026-12-12

### Changed

- No more provider dropdown in UI: single API key field that auto-detects provider.
- Key prefix `bye_` → BabySea, `key_` → Runway, no key → Runway free tier.
- Saving one key auto-removes the other (only one provider at a time).
- UI simplified: header + quota badge + info text + single API key field.
- Agent prompt: provider routing changed from dropdown-enforced to auto-detected.
- `quota.js` `getProvider()` now reads from API key presence, not KVS preference.
- Removed `setProvider`, `getProviderPref` resolver endpoints.
- Added `saveUserKey`, `deleteUserKey`, `getKeyStatus` unified resolver endpoints.

### Removed

- Provider dropdown (`Select` component) from both issue-panel and dashboard.
- Separate Runway/BabySea key sections: replaced with single field.
- `setProvider` export from `quota.js`.

## [7.29.0] - 2026-12-12

### Fixed

- Root cause of quota never decrementing: Forge Rovo action handlers pass `accountId` at `payload.context.accountId`, NOT at the second arg `context.accountId`. The second arg `context` has `{ principal, installContext, workspaceId }` but no `accountId`.
- All action handlers now resolve: `context?.accountId || payload?.context?.accountId || 'anonymous'`.
- Quota now correctly tracks per real user account, not under `'anonymous'`.

## [7.28.0] - 2026-12-12

### Added

- Debug logging in `runwayGenerate` to capture exact Forge action handler args.
- Dual-signature handling attempt (later superseded by v7.29.0 fix).

## [7.27.0] - 2026-12-12

### Added

- `shared-actions.js`: Provider-agnostic actions (`checkQuota`, `suggestPrompt`) moved out of provider-specific files.
- Section comments in manifest: `# ── BabySea Actions`, `# ── Shared Actions`, `# ── Atlassian Actions`, `# ── Runway Actions`.

### Changed

- Renamed `actions.js` → `babysea-actions.js` for naming parity with `runway-actions.js`.
- Renamed action key `generate-image` → `babysea-generate` (now symmetric: `babysea-generate` ↔ `runway-generate`).
- Renamed action key `list-models` → `babysea-models` (now symmetric: `babysea-models` ↔ `runway-models`).
- Renamed action name "Generate Image" → "BabySea Generate", "List Models" → "BabySea Models".
- Renamed exports: `generateImage` → `babyseaGenerate`, `listModels` → `babyseaListModels`.

### Fixed

- `AGENT_INSTRUCTIONS.md` rewritten: removed stale Seedream references, updated all tool names to new convention.
- Skill `generate-images/SKILL.md` updated with `babysea-generate` and `babysea-models` tool names.
- Agent prompt updated: all tool references use new naming convention.

## [7.26.0] - 2026-12-12

### Added

- `quota.js` - Enterprise-grade unified quota system shared by both providers:
  - Single counter `sf:slot:{accountId}:{1-5}`, 5 images TOTAL across Runway and BabySea.
  - Atomic `FAIL_IF_EXISTS` slot reservation (prevents concurrent double-spend).
  - `reserveSlot`, `completeSlot`, `releaseSlot` lifecycle.
  - `canGenerate(accountId, provider)` checks API key for active provider.
  - `getProvider`/`setProvider` persists user's dropdown choice in KVS `sf:provider:{accountId}`.
- Resolver: `setProvider`, `getProviderPref`, `getUnifiedQuota` endpoints.
- Agent prompt: provider routing, agent calls `check-quota` FIRST to discover active provider, uses correct tool.
- Backend enforcement: calling wrong tool (e.g., `babysea-generate` when panel is set to Runway) returns error with guidance.

### Changed

- Quota is now 5 total (shared across both providers), not 5 per provider.
- Provider dropdown persisted to KVS, survives page refresh and agent reads it.
- UI badge and info text use unified quota (single counter).
- Both `babysea-client.js` and `runway-client.js` accept `skipInternalQuota` to prevent double-counting.
- Agent prompt rewritten: provider routing enforced by backend, panel is source of truth.

### Fixed

- Runway quota never decremented: `reserveRunwaySlot` was missing `FAIL_IF_EXISTS`, slot 1 kept being overwritten.
- UI showed stale "5/5" because quota was fetched per-provider, not unified.
- `check-quota` action now returns active provider name and correct tool name for agent routing.

## [7.25.0] - 2026-12-12

### Changed

- Response message simplified: removed API model slugs and credit costs, now shows "Your AI image was successfully generated!".
- Agent uses human-readable model names in proposals ("Nano Banana 3", not `nano_banana_3`).

### Fixed

- Agent asked unnecessary follow-up questions in Confluence ("What style?", "What vibe?") while Jira worked correctly.
- Added explicit instruction: "NEVER ask the user follow-up questions about style, vibe, or use case. Go straight to proposing a recommendation."

## [7.19.0] - 2026-12-12

### Added

- Real demo conversation flow: propose, confirm, generate, edit in conversation.
- Comparison table: SeaForge vs Rovo built-in image tool.

### Changed

- Default Runway model changed from `seedream5.5` to `nano_banana_3` (Google) for faster generation within Forge timeout.
- Removed `seedream5.5` and `seedream5_pro` from Runway catalog (exceeded Forge's 55-second function limit).
- Runway catalog now 6 models: `nano_banana_3`, `nano_banana_2.1`, `gpt_image_2_6_sunburst`, `gpt_image_2_5_flare`, `gen4_image`, `gen4_image_turbo`.
- Polling optimized: 2-second intervals with 45-second time-based cutoff (was 5-second × 60 attempts).
- Agent prompt: honest about not being able to attach/insert images directly; guides user to save and use SeaForge panel.
- Agent prompt: single-tool rule enforced ("NEVER call both generate-image and runway-generate in the same turn").
- Agent prompt: removed `suggest-prompt` from workflow (agent builds prompts directly).

### Fixed

- ESM/CJS conflict: removed `module.exports` from `prompt-builder.js` (caused 500 errors in Forge webpack bundler).
- Test updated to use dynamic `import()` for ESM compatibility.
- Function timeout: polling now gracefully exits at 45 seconds instead of hitting Forge's 55-second hard kill.

## [7.9.0] - 2026-12-12

### Changed

- Submission updated: dual-provider description, 11 tools/actions, Runway as default free tier, correct testing instructions with SeaForge branding.
- README updated: MCP tools 8 to 11, Rovo actions 8 to 11.
- Built-with tags expanded: added Runway API for Google, OpenAI, and Runway models.

## [7.8.0] - 2026-12-12

### Changed

- Default provider changed from BabySea to Runway across UI, backend, and agent instructions.
- Runway is the zero-config free tier (5 generations via service key).
- BabySea requires user's own API key (BYOK only).
- Quota info box moved closer to description text.
- Provider label styled as `Text weight="bold"` (same size as API key labels).
- SeaForge title and description wrapped in tight `Stack space="space.050"`.

## [7.7.0] - 2026-12-11

### Changed

- Rovo agent name: BabySea to SeaForge.
- Agent prompt identity: "You are BabySea" to "You are SeaForge".
- Jira issue context label: BabySea to SeaForge.
- Confluence dashboard title: BabySea Dashboard to SeaForge Dashboard.
- Graph connector name: BabySea Generations to SeaForge Generations.
- Graph connector form title: BabySea Connection to SeaForge Connection.
- MCP server name: BabySea MCP to SeaForge MCP.
- Agent instructions identity updated.
- BabySea retained only as provider name (API key labels, dropdown option).

## [7.6.0] - 2026-12-11

### Changed

- App descriptions updated across manifest, package.json, and README to include both Runway and BabySea.
- Conversation starters fixed: "GPT Image 2" to "GPT Image 2.6 Sunburst", "Gemini Image Flash" to "Nano Banana 3".
- Inference name fixed: "BytePlus" to "ByteDance" in action descriptions.
- Agent trigger words: removed "Gemini" (not a model we have), added "Seedream via Runway".
- Manifest `description` field restored (was accidentally merged into `name` field).

## [7.5.0] - 2026-12-11

### Added

- `seaforge-utils.js` utility module: `randomSeed()` (5-digit integer 10000-99999), `randomWord()` (3-10 lowercase letters matching `^[a-zA-Z][a-zA-Z0-9_]+$`).
- Per-model Runway overrides: `seed` (gen4 models), `contentModeration.publicFigureThreshold` (gen4), `quality` (OpenAI), `reasoningEffort` (sunburst), `background` (OpenAI), `thinkingLevel` (Google), `outputCount` (all non-gen4), `grounding` (seedream5_pro).
- `referenceImages[].tag` auto-generated for all Runway models when reference image is provided
- BabySea `generation_seed` always populated (5-digit random, previously omitted).
- `_MODEL_SCHEMA.md` with authoritative Scope/Field/Available Value/Execution tables for all 11 models.
- Original Runway OpenAPI schemas as JSON source-of-truth files in `docs/model-schema/` (verified against live `docs.dev.runwayml.com/openapi.json`).
- BabySea schemas derived from `refine-schema.ts` source files (verified field-by-field).
- BabySea image-to-image support documented (all 3 models accept `generation_input_file` with up to 10 URLs).

### Changed

- PNG-first output format policy: SeaForge defaults to `png` when the model supports both `png` and `jpg`/`jpeg`.
- BabySea `seedream-5-pro` Execution changed from `jpg` to `png` (Available Value unchanged: original schema default remains `jpg`).
- Runway `gpt_image_2_6_sunburst` sends `outputFormat: "png"` explicitly.
- README updated: dual-provider architecture, 11 models (3 BabySea + 8 Runway), corrected module counts.
- GitLab CI aligned with Marsha pattern: conditional script execution, `code_quality` job, `RUNWAYML_API_SECRET` variable.
- SAST ruleset comment updated with Runway and CloudFront egress domains.

## [7.3.0] - 2026-12-11

### Changed

- Manifest `runway-generate` action: `outputFormat` description corrected from `muse_image` to `seedream5.5, seedream5_pro`.
- `AGENT_INSTRUCTIONS.md` rewritten: correct 11-model catalog, Runway tools table, provider selection logic, ratio selection heuristics.
- Stale model references removed from agent prompt (`muse_image`, `gemini_image3.1_flash`, `gpt_image_2`).

## [7.2.0] - 2026-12-11

### Changed

- Jira issue panel: removed Model, Aspect Ratio, Output Format, Prompt, and Generate button.
- Confluence dashboard: same simplified layout as Jira panel.
- Both panels now show: Provider dropdown (Runway/BabySea), quota info box, API key management section.
- API key section always visible (no longer hidden behind Advanced Settings toggle).

### Removed

- Model selector, ratio selector, output format selector, prompt textarea, generate button, result display, context suggestion from both panels.
- Unused imports: `Image`, `TextArea`, `Toggle`, `Heading`, `view` from `@forge/bridge`.

## [7.0.0] - 2026-12-11

### Added

- Runway as second image generation provider with 8 models from 4 inferences.
- `runway-client.js`: async task-based generation with polling, key resolution (user key → service key).
- `runway-actions.js`: `runway-generate`, `runway-models`, `runway-credits` Rovo action handlers.
- 3 new Rovo actions in manifest: `runway-generate` (CREATE), `runway-models` (GET), `runway-credits` (GET).
- Runway API key management: save, delete, validate via UI resolver.
- Runway section in issue panel and dashboard with model selector and API key management.
- `api.dev.runwayml.com` and `*.cloudfront.net` added to Forge egress allowlist.

### Changed

- Manifest version bump to Major 7 (new external fetch domains require major version).
- Rovo agent prompt updated with Runway provider selection, 8 Runway models, and i2i instructions.
- MCP server updated from 8 to 11 exposed tools.

## [6.1.0] - 2026-12-11

### Added

- Quota badge, quota-exceeded warning, and Advanced Settings on Confluence dashboard.
- Processing state indicator on Confluence dashboard.
- Error link to BabySea dashboard for API errors.

### Changed

- Confluence dashboard UI made 1:1 identical to Jira issue panel.
- Rovo `readPage` action switched to `api.asUser().requestConfluence()` with `route` template.
- All source modules unified to ESM imports/exports.

## [6.0.0] - 2026-12-11

### Added

- `write:confluence-file` scope for user-authenticated Confluence attachment uploads.
- Three-model selector on Confluence dashboard.

### Changed

- Confluence attachment upload uses `api.asUser().requestConfluence()` instead of raw `fetch()`.
- Major version bump due to new OAuth scope.

### Removed

- Dead `getIssueContext` export from `actions.js`.

## [5.18.0] - 2026-12-11

### Added

- Confluence dashboard page selection and image insertion with page attribution.
- Teamwork Graph provenance: generation ID, model, prompt, creator, source issue/page, ratio, format, provider, timestamp.
- `rovo:mcp` module exposing all 8 Rovo actions as MCP tools.
- `provenance.js` for real-time graph ingestion.
- `prompt-builder.js` for structured visual prompt construction from Jira/Confluence context.
- Focused Node tests for prompt construction.

### Changed

- Free-tier quota uses atomic KVS slot reservation (`FAIL_IF_EXISTS`).
- BabySea API keys validated against health endpoint before storage.
- Jira attachment uses context-authoritative issue key (not payload-supplied).

## [5.12.0] - 2026-12-11

### Added

- Three-model Jira selector: Seedream 4.5, 5 Pro, 5.5.
- Aspect-ratio and model-compatible output-format controls.
- Jira issue attachment workflow.
- Account-scoped BabySea API-key storage using Forge secret storage.
- Prettier `format` and `format:fix` scripts.

### Changed

- Resolution and output count are backend defaults (output count fixed at 1).
- Personal keys and free-tier usage isolated by Atlassian account ID.

## [5.0.0] - 2026-12-10

### Changed

- Models switched from Runway to ByteDance Seedream.
- Default image model: `bytedance/seedream-4.5`.
- API client updated for Seedream generation schema.

## [4.0.0] - 2026-12-10

### Changed

- Architecture stabilization before Seedream migration.

## [3.0.0] - 2026-12-07

### Added

- Forge app scaffold with `rovo:agent`, `jira:issueContext`, `jira:issuePanel`, `confluence:globalPage`.
- BabySea API client with free-tier quota tracking.
- 8 Rovo actions: generate-image, list-models, check-quota, suggest-prompt, read-issue, search-issues, read-page, find-people.
- 2 Rovo skills: generate-images, read-context.
- Teamwork Graph connector for generation sync.
- Forge KVS for secret storage and quota management.
