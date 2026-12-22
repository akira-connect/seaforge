# SeaForge - BabySea for Atlassian

> **Two app versions exist** (same codebase, different app IDs):
>
> | Version     | App ID                                 | manifest.yml ARI                                                | Purpose                            |
> | ----------- | -------------------------------------- | --------------------------------------------------------------- | ---------------------------------- |
> | Marketplace | `054dd518-c052-4f9c-ba5c-4d82e718cb5c` | `ari:cloud:ecosystem::app/054dd518-c052-4f9c-ba5c-4d82e718cb5c` | Published on Atlassian Marketplace |
> | Hackathon   | `dd458d0d-44ec-4274-9e40-0e52a41d55a1` | `ari:cloud:ecosystem::app/dd458d0d-44ec-4274-9e40-0e52a41d55a1` | Direct install link                |
>
> **Default manifest.yml uses Hackathon app ID.** Switch `app.id` before deploying.
>
> **Site:** `babysea.atlassian.net` (Jira + Confluence)
> **APIs:** `api.dev.runwayml.com` (Runway), `api.us.babysea.ai` (BabySea)

Forge app that brings AI image generation into Jira, Confluence & Rovo,
powered by Runway's multi-model catalog and BabySea's unified inference API.

## Current State (v8)

Deployed and installed on `babysea.atlassian.net` (Jira + Confluence).
6 models via Runway (Google, OpenAI, Runway) + 2 models via BabySea (Runway).
Full context-to-visual workflow: generate → attach to Jira → insert into Confluence → record provenance in Teamwork Graph.
UI Kit 2 with `render: native`. All errors show friendly messages.

**Site-scoped quota**: Uses Forge App Properties REST API (not KVS) so Jira and
Confluence share the same 5 slots. `reserveSlot` uses PUT status 201 vs 200 to
detect slot availability. Per-accountId dedup lock with result replay prevents
Rovo dual-dispatch (measured 21+ second gaps between dispatches in production).

## File Structure

```
├── manifest.yml                    # Forge app manifest (modules, permissions, egress)
├── package.json                    # Dependencies (@forge/api, @forge/kvs, etc.)
├── pnpm-workspace.yaml             # Standalone pnpm workspace
├── AGENTS.md                       # This file (agent instructions)
├── CHANGELOG.md                    # Version history
├── README.md                       # Project documentation
├── LICENSE                         # Project license
├── babel.config.json
├── .gitlab-ci.yml                  # GitLab CI pipeline
├── .gitlab/
│   └── sast-ruleset.toml           # SAST rule customization (SSRF suppression)
├── skills/
│   ├── generate-images/
│   │   └── SKILL.md                # Rovo skill: image generation
│   └── read-context/
│       └── SKILL.md                # Rovo skill: Jira/Confluence context reading
├── src/
│   ├── AGENT_INSTRUCTIONS.md       # Source of truth for Rovo agent prompt
│   ├── atlassian-actions.js        # Jira/Confluence context reading
│   ├── authorize-user.js           # User authorization before asApp() calls
│   ├── babysea-actions.js          # BabySea Rovo action handlers
│   ├── babysea-client.js           # BabySea API client (fetch, KVS key)
│   ├── connector.js                # Teamwork Graph connector
│   ├── prompt-builder.js           # Structured visual prompt builder
│   ├── provenance.js               # Real-time generation provenance
│   ├── quota.js                    # Site-scoped quota (App Properties)
│   ├── runway-actions.js           # Runway Rovo action handlers
│   ├── runway-client.js            # Runway API client (polling, KVS key)
│   ├── seaforge-utils.js           # randomSeed(), randomWord(), dedup lock
│   ├── shared-actions.js           # Provider-agnostic actions (quota, prompt)
│   ├── ui-resolver.js              # Re-export (Forge convention)
│   ├── resolvers/
│   │   └── ui-resolver.js          # Backend resolver for UI invoke()
│   └── frontend/
│       └── main-ui-kit/
│           ├── seaforge-panel.jsx  # Shared quota + API key panel component (UI Kit 2)
│           ├── issue-panel.jsx     # Jira issue context + panel (UI Kit 2)
│           └── dashboard.jsx       # Confluence dashboard (UI Kit 2)
└── test/
    └── prompt-builder.test.js      # Focused prompt builder tests
```

## Modules in manifest.yml

| Module                  | Key                               | Purpose                                                                                                            |
| ----------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `rovo:agent`            | `babysea-agent`                   | Conversational AI agent in Rovo Chat                                                                               |
| `action` × 10           | Various                           | BabySea: generate, models. Runway: generate, models. Shared: quota, prompt. Atlassian: issue, search, page, people |
| `rovo:skill` × 2        | `generate-images`, `read-context` | Reusable skill modules                                                                                             |
| `rovo:mcp`              | `babysea-mcp`                     | MCP server exposing all 10 tools                                                                                   |
| `jira:issueContext`     | `babysea-context`                 | Right sidebar panel on Jira issues                                                                                 |
| `jira:issuePanel`       | `babysea-panel`                   | Expandable panel below issue description                                                                           |
| `confluence:globalPage` | `babysea-dashboard`               | SeaForge dashboard page in Confluence                                                                              |
| `graph:connector`       | `babysea-connector`               | Sync generated assets to Teamwork Graph                                                                            |
| `function` × 13         | Various                           | Backend handlers for all modules                                                                                   |

## API Key Resolution Order

### Runway (`runway-client.js`)

1. User's own key: Forge KVS `runway-api-key:<accountId>` (unlimited, set via UI panel)
2. Service key: Forge env `RUNWAYML_API_SECRET` (20 free images per user)
3. No key → throws `NO_RUNWAY_KEY`

### BabySea (`babysea-client.js`)

1. User's own key: Forge KVS `babysea-api-key:<accountId>` (unlimited, set via UI panel)
2. Service key: Forge env `BABYSEA_API_KEY`
3. No key → throws `NO_API_KEY`

Key prefix auto-detection in UI: `key_` → Runway, `bye_` → BabySea.
Validation endpoints: Runway → `/organization`, BabySea → `/health/inference/models`.

## Error Messages (Only 2)

| Condition                            | User sees                                                                      |
| ------------------------------------ | ------------------------------------------------------------------------------ |
| No API key/401/403                   | "Please input your API key and try again."                                     |
| Any other error (500, network, etc.) | "Please visit your BabySea dashboard to see logs and inspect your connection." |

## Commands

```bash
pnpm lint             # forge lint
pnpm deploy           # forge deploy
pnpm deploy:approve   # forge deploy with MAJOR_VERSION_RULE approval
pnpm upgrade          # upgrade Jira + Confluence installations
pnpm logs             # view runtime logs
pnpm variables        # list env variables
```

## Deploy

**Auth** comes from `.env.local` at the workspace root:

```bash
set -a && source /workspaces/babysea/.env.local && set +a && \
export FORGE_EMAIL="$JIRA_USERNAME" FORGE_API_TOKEN="$ATLASSIAN_API_TOKEN"
```

**Install dependencies**, standalone pnpm workspace, not part of monorepo (inside `seaforge` folder):

```bash
pnpm install --frozen-lockfile
```

**Deploy to both app IDs** (4 deploys total):

1. Switch `app.id` in `manifest.yml` to Marketplace ARI → deploy dev → deploy prod
2. Switch `app.id` in `manifest.yml` to Hackathon ARI → deploy dev → deploy prod

```bash
# Deploy to development
forge deploy --non-interactive -e development

# Deploy to production
forge deploy --non-interactive -e production
```

**First-time setup**, set encrypted env variables for each environment:

```bash
forge variables set --encrypt RUNWAYML_API_SECRET --environment development
forge variables set --encrypt RUNWAYML_API_SECRET --environment production
forge variables set --encrypt BABYSEA_API_KEY --environment development
forge variables set --encrypt BABYSEA_API_KEY --environment production
```

**Install on site** (only needed first time or after scope changes):

```bash
forge install --non-interactive --site babysea.atlassian.net --product jira --environment production
forge install --non-interactive --site babysea.atlassian.net --product confluence --environment production
```

**Upgrade** (after scope/permission changes):

```bash
forge install --non-interactive --upgrade --site babysea.atlassian.net --product jira --environment production
forge install --non-interactive --upgrade --site babysea.atlassian.net --product confluence --environment production
```

## Code Style

- Vanilla JavaScript (no TypeScript, per Forge starter conventions)
- UI Kit 2 (`@forge/react`) with `ForgeReconciler` and `render: native`
- Frontend uses `@forge/bridge` `invoke()` to call backend resolvers
- Backend resolvers use `@forge/resolver`
- `@forge/api` fetch for backend API calls to BabySea and Runway
- Forge App Properties for site-scoped quota (shared across Jira + Confluence)
- `@forge/kvs` for secret storage (API keys)
- `@forge/teamwork-graph` for graph connector
- Standalone pnpm workspace (own `pnpm-workspace.yaml` + `pnpm-lock.yaml`)

## Changelog

See `CHANGELOG.md` for full version history.

## Setup

1. `forge login`
2. `forge variables set --encrypt RUNWAYML_API_SECRET <your-key>`
3. `forge variables set --encrypt BABYSEA_API_KEY <your-key>`
4. Switch `app.id` in `manifest.yml` to target app ARI
5. `forge deploy --non-interactive -e development`
6. `forge deploy --non-interactive -e production`
7. `forge install --site babysea.atlassian.net --product jira`
8. `forge install --site babysea.atlassian.net --product confluence`

# Creating Apps

If the user asked you to create a Forge app, you MUST create a new Forge app with the `forge create` command. DO NOT update an existing app that you have discovered while scanning.
Before creating a new app, ALWAYS check whether a directory with that name already exists. If it does, stop creating the app and warn the user.
When creating a new app, ALWAYS use the command `forge create -t <template-name> <app-name>`.
Always use one of the following templates when creating apps: action-rovo,confluence-content-action-ui-kit,confluence-content-byline-ui-kit,confluence-context-menu-ui-kit,confluence-global-page-ui-kit,confluence-global-settings-ui-kit,confluence-homepage-feed-ui-kit,confluence-macro-ui-kit,confluence-macro-with-custom-configuration-ui-kit,confluence-space-page-ui-kit,confluence-space-settings-ui-kit,jira-admin-page-ui-kit,jira-backlog-action-ui-kit,jira-board-action-ui-kit,jira-command-ui-kit,jira-custom-field-type-ui-kit,jira-custom-field-ui-kit,jira-dashboard-background-script-ui-kit,jira-dashboard-gadget-ui-kit,jira-entity-property,jira-global-page-ui-kit,jira-global-permission,jira-issue-action-ui-kit,jira-issue-activity-ui-kit,jira-issue-context-ui-kit,jira-issue-glance-ui-kit,jira-issue-navigator-action-ui-kit,jira-issue-panel-ui-kit,jira-issue-view-background-script-ui-kit,jira-jql-function,jira-personal-settings-page-ui-kit,jira-project-page-ui-kit,jira-project-permission,jira-project-settings-page-ui-kit,jira-service-management-assets-import-type-ui-kit,jira-service-management-organization-panel-ui-kit,jira-service-management-portal-footer-ui-kit,jira-service-management-portal-header-ui-kit,jira-service-management-portal-profile-panel-ui-kit,jira-service-management-portal-request-create-property-panel-ui-kit,jira-service-management-portal-request-detail-panel-ui-kit,jira-service-management-portal-request-detail-ui-kit,jira-service-management-portal-request-view-action-ui-kit,jira-service-management-portal-subheader-ui-kit,jira-service-management-portal-user-menu-action-ui-kit,jira-service-management-queue-page-ui-kit,jira-sprint-action-ui-kit,jira-time-tracking-provider,jira-workflow-condition,jira-workflow-postfunction,jira-workflow-validator,product-trigger,rovo-agent-rovo,scheduled-trigger,webtrigger
Never use an empty template, always use one of the templates listed above.
You are not authorised to use to custom-ui for creating apps, only ui-kit.
If you don't think there is a suitable template, check the list again, and choose the closest one. You can modify it after creation.

After creating the app ALWAYS review the contents of the app directory before editing or creating files. DO NOT assume particular files were automatically created before you have reviewed the directory content.

# UI Development

The front-end of you app is built on Atlassian UI Kit, which has some similarities to React, but does not support all React features.
You MUST NOT use common React components such as <div>, <strong>, etc. This will cause the app not to render.
Instead, you MUST ONLY use components exported by UI Kit, which are: Badge, BarChart, Box, Button, ButtonGroup, Calendar, Checkbox, Code, CodeBlock, DatePicker, EmptyState, ErrorMessage, Form, FormFooter, FormHeader, FormSection, Heading, HelperMessage, HorizontalBarChart, HorizontalStackBarChart, Icon, Inline, Label, LineChart, LinkButton, List, ListItem, LoadingButton, Lozenge, Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle, ModalTransition, PieChart, ProgressBar, ProgressTracker, Radio, RadioGroup, Range, Select, SectionMessage, SectionMessageAction, SingleValueChart, Spinner, Stack, StackBarChart, Tab, TabList, TabPanel, Tabs, Tag, TagGroup, TextArea, Textfield, TimePicker, Toggle, Tooltip, Text, ValidMessage, RequiredAsterisk, Image, Link, UserPicker, User, UserGroup, Em, Strike, Strong, Frame, DynamicTable, InlineEdit, Popup, AdfRenderer
If your resolver no longer contains any definitions, you may delete it and remove it from the manifest.

Note that THERE IS NOT UI KIT COMPONENT NAMED "Table" - always use "DynamicTable" instead! Using "Table" will cause the app not to render.

# Storing Data

Entity properties allow apps to store key-value data against Jira entities (Comments, Dashboard items, Issues, Issue types, Projects, Users and Workflow transitions) and Confluence content.
Entity property CRUD is performed by calling the relevant entity property REST API (for example, the Issue Properties REST API in Jira for Issue Properties, or the Confluence Content Properties API in Confluence).
You MUST use the REST API to access or update entity properties as there is NO dedicated client-side API exposed Forge apps to manage these properties.

You may also use Forge SQL, Forge Key-Value Storage, or Forge Custom Entities to store data. These DO NOT have client-side APIs exposed to Forge UI contexts and Forge functions. Storage APIs must be called using .asApp() SDK methods from backend resolvers.

# Forge CLI

ALWAYS run `pwd` to generate the path to pass to the Forge CLI tool. NEVER use any other method to determine the current working directory.
Every Forge command except `create`, `version`, and `login` MUST be run in the root directory of a valid Forge app. ALWAYS ensure you run other Forge commands (such as `deploy`, `install`, or `lint`) in the root directory of the Forge app.
When a Forge CLI command fails, ALWAYS display the output indicating the failure.
Use the `--help` flag to understand available commands.
ALWAYS use the `--non-interactive` flag for the following commands: `deploy`, `environments`, `install`. NEVER use it for other commands.
Use the `lint` command to quickly test for problems before deploying.
Use the `--verbose` command to troubleshoot a failing command.

# Deployments

To deploy the app, use the command `deploy --non-interactive --e <environment-name>`
Use the development environment unless the user has specified otherwise.
NEVER deploy with the --no-verify flag unless the user has requested that you do so.

# Installation

To install the app, use the command `install --non-interactive --site <site-url> --product <product-name> --environment <environment-name>`
To upgrade an already installed app, use the command `install --non-interactive --upgrade --site <site-url> --product <product-name> --environment <environment-name>` (you only need to upgrade if you have change the apps scopes or permissions)

# manifest.yml

When updating the manifest, be careful to ensure that the manifest syntax is valid after making modifications.
ALWAYS use the `forge lint` command to validate the manifest after any changes.
If you see an error relating to `manifest.yml`, ALWAYS use the `forge lint` command to validate the manifest syntax is correct.
You MUST redeploy AND THEN reinstall the app if you add additional scopes or egress controls to the manifest.yml

# Tunnelling

When tunnelling, you MUST redeploy the app and restart the tunnel if you change the manifest.yml
When tunnelling, you MUST NOT redeploy the app if the user only makes changes to code files, these will be hot reloaded via the tunnel.
If the user closes the tunnel after making changes, you MUST ask them whether they would like to redeploy their app so that there recent changes are deployed.

# Modules

The `jira:entityProperty` module DOES NOT have a `keyConfigurations` property.

# Debugging

Use the `logs` command to get app logs to troubleshoot an error in a deployed app. You can pass `-n` flag with a number to get a number of log lines and `-e` flag to pass in the environment (which is one of production, staging or development). The `logs` command accepts `--since` flag that takes in values like 15m, 12h or 2d to get logs generated by the application since 15 minutes, 12 hours or 2 days respectively. By default, look at logs in the past 15 minutes.

# Next Steps

After reading these instructions, tell the user "Let's Forge ahead with your first app!"

Going forward, whenever you can think of a really clever Forge related pun that fits a command or interaction, you MUST share it, the user LOVES puns.
