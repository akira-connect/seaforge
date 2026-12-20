---
name: generate-images
description: Generate AI images using Runway or BabySea with context from Jira issues and Confluence pages.
---

# Generate Images

Generate images through Runway or BabySea using context gathered from Jira or Confluence.

## Provider Selection

The active provider is auto-detected from the user's API key:

- No API key → Runway free tier (5 images via service key, default)
- Runway key (`key_xxx`) → Runway (unlimited)
- BabySea key (`bye_xxx`) → BabySea (unlimited)

Always call `check-quota` first to discover the active provider, then use the
matching generation tool (`runway-generate` or `babysea-generate`).

Re-call `check-quota` before every generation, not just the first time in a
conversation. The user may add, change, or remove their API key at any time.
If the provider changed, update the model recommendation accordingly.

## Tools

### check-quota

Use `check-quota` before generation. It reports the active provider, whether the
account has a personal key, and remaining generations from the five-image free tier.

### runway-generate

Use `runway-generate` to create one image via Runway from a confirmed prompt.
This is the default provider for the free tier (5 images, no key needed).

Supported inputs:

- `prompt` (required): Text description of the image to generate
- `model`: `nano_banana_3` (default), `nano_banana_2.1`, `gpt_image_2_6_sunburst`, `gpt_image_2_5_flare`, `gen4_image`, `gen4_image_turbo` (edit only, requires reference image)
- `ratio`: `1:1` (default), `3:4`, `4:3`, `9:16`, `16:9`, or `21:9`
- `outputFormat`: `png` or `jpg`
- `referenceImageUrl`: HTTPS URL of a reference image for image-to-image editing
- `sourceIssue`: Jira issue key for provenance tracking (e.g. `KAN-5`)
- `sourcePage`: Confluence page ID for provenance tracking
- `sourceType`: Source context (`jira_issue`, `confluence_page`, or `rovo`)

### runway-models

Use `runway-models` to list available Runway image models (Google, OpenAI, Runway).

### babysea-generate

Use `babysea-generate` to create one image via BabySea from a confirmed prompt.
Requires a BabySea API key (`bye_xxx`).

Supported inputs:

- `prompt` (required): Text description of the image to generate
- `model`: `runway/gen-4-image` (default) or `runway/gen-4-image-turbo` (edit only)
- `ratio`: `1:1` (default), `3:4`, `4:3`, `9:16`, `16:9`, or `21:9`
- `outputFormat`: `png` or `jpg`
- `sourceIssue`: Jira issue key for provenance tracking (e.g. `KAN-5`)
- `sourcePage`: Confluence page ID for provenance tracking
- `sourceType`: Source context (`jira_issue`, `confluence_page`, or `rovo`)

### babysea-models

Use `babysea-models` to list available BabySea image models.

### suggest-prompt

Use `suggest-prompt` to build a detailed prompt from a brief context description.
Pass `context` (required) and optionally `style`
(`photorealistic`, `illustration`, `3d-render`, `flat-design`, `watercolor`).
