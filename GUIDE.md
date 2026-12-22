# SeaForge - Getting Started Guide

Turn your work context into production visuals. This guide walks through every SeaForge feature across Jira, Confluence, and Rovo.

**Install SeaForge:** [Atlassian Marketplace](https://marketplace.atlassian.com/3162284244) · [Direct Install](https://developer.atlassian.com/console/install/dd458d0d-44ec-4274-9e40-0e52a41d55a1?signature=AYABeEWQrhrWdWHptA8CDpa6ircAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBkN6DW5gvP9g5Xn6h%2BYTuwAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDGwg3f7Yjc0UD%2BL72QIBEIA7qOw11fcsonRm6Aq%2B%2F%2FNc5nu7NJAIh7zXvNQJSd%2B0abeFERUUdPc1IQGApwPIxDc8Ib7Av9qOhMZK%2FaIAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgH%2FWH0TDpSShd7xb7eWFVJTAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMKNClUxaB0s8oKAXUAgEQgDudrKaupHBYBsvlaCjyyQxOZrqF6TWxpaGXTPxLpG26K6%2FW2Ff2%2FNrFDuA28%2FY9FKx9Ui3kYtRy3ukGvgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAd2yy1PkTl%2BCCsllR6srJcYAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxBd9cuad4BoTXyXwECARCAO%2Bu%2FoAQAN92wl8aLeNXu7CA833KAKz%2B7kd2wocN39Sf%2BZP2wE6iW2tkxEIqH6v%2ByezHRGCh%2BE3MGtVOoAgAAAAAMAAAQAAAAAAAAAAAAAAAAAM2XD5lU90BP%2BKagS8rzPLn%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJzBQO2Q9aTdxdN349ChadBJlzq1H1GF7pYAonhDzQQFrINGnWSCOIyIt89jYZsLN8it4JlF%2FbktVIMpKFQ0cHixuE%3D&product=confluence&product=jira) · [Website](https://seaforge.babysea.live)

## Contents

- [Installation](#installation)
- [1. Jira Issue Panel](#1-jira-issue-panel)
- [2. Generate Images with Rovo Agent (Jira)](#2-generate-images-with-rovo-agent-jira)
- [3. Confluence Dashboard](#3-confluence-dashboard)
- [4. Generate Images with Rovo Agent (Confluence)](#4-generate-images-with-rovo-agent-confluence)
- [5. Bring Your Own API Key (BYOK)](#5-bring-your-own-api-key-byok)
- [6. Attach Images to Jira Issues](#6-attach-images-to-jira-issues)
- [7. Insert Images into Confluence Pages](#7-insert-images-into-confluence-pages)
- [8. Teamwork Graph & Rovo Search](#8-teamwork-graph--rovo-search)
- [9. MCP Server for External AI Agents](#9-mcp-server-for-external-ai-agents)
- [10. Troubleshooting & FAQ](#10-troubleshooting--faq)
- [Contact](#contact)

---

## Installation

1. Log in to your Atlassian instance as an admin.
2. Open the **Apps** dropdown menu in the top navigation bar and choose **Explore new apps**.
3. Search for **SeaForge: AI Image Generation for Jira & Confluence** in the search bar.
4. Select the app tile to open the app details page.
5. Select **Get app** to install the app.
6. After installation, a success message appears, and you can start using the app.

> **Note:** These steps are for admins only. If you are not an admin, select **Get it now**, then request the app by selecting **Submit request**.

---

## 1. Jira Issue Panel

SeaForge adds two panels to every Jira issue: the **Issue Panel** (below the description) and the **Context Panel** (right sidebar). Both show the same information.

### What you see

- **SeaForge** header with a quota badge showing your remaining free generations (e.g. `17/20`)
- If you have your own API key, the badge shows `∞` (unlimited)
- A message showing where to get API keys if you need more generations
- An **API Key** field to save your Runway or BabySea key

### How to use it

1. **Open any Jira issue** - the SeaForge panel appears automatically.
2. **Check your quota** - the badge shows `remaining/20` for the free tier or `∞` with your own key.
3. **Save an API key** (optional) - paste your key into the field and click **Save**.
   - Keys starting with `key_` are detected as **Runway**
   - Keys starting with `bye_` are detected as **BabySea**
   - The key is validated against the provider before saving
   - Only one provider key is active at a time (saving a new one removes the old)
4. **Delete your key** - click **Delete** to remove it and return to the free tier.
5. The quota counter updates automatically every 15 seconds. After generating via Rovo, you will see it decrease.

### What the panel does NOT do

The panel does not generate images directly. It is for quota management and API key setup. To generate images, use the **Rovo Agent** (next section).

---

## 2. Generate Images with Rovo Agent (Jira)

The Rovo Agent brings the workflow together. It reads your Jira issue context, selects the model and aspect ratio, builds a prompt, and generates the image through a natural conversation.

### Step 1: Open Rovo Chat

Click the **Rovo Chat** icon in the top navigation bar of your Atlassian site.

### Step 2: Select the SeaForge agent

In the Rovo Chat window, click the agent selector and choose **SeaForge** from the list.

### Step 3: Attach your Jira issue and start

There are two ways to start:

**Option A: Use a conversation starter (fastest)**

After selecting SeaForge, Rovo shows pre-built template messages:

- _"Generate an image for this issue"_
- _"Create a hero banner from this page"_
- _"Generate a social media image for this campaign"_

Click one, then attach your Jira issue using the **+** button before sending.

**Option B: Type your own request**

Click the **+** button at the bottom of the chat input to attach a Jira issue, then type your request:

- _"I need a banner for this readme description"_
- _"Create a 1:1 social post image for this campaign"_
- _"Generate an image based on this issue"_

> **Important:** SeaForge cannot read your current issue automatically. You must attach it using the **+** button, or mention the issue key (e.g. `KAN-5`) in your message.

### Step 4: Review the recommendation

SeaForge will:

1. Read the issue context (summary, description, labels)
2. Check your quota and active provider
3. Pick the best model (e.g. Nano Banana 3 for Runway)
4. Choose the aspect ratio from context signals (e.g. `16:9` for a "banner" label)
5. Build a detailed prompt with mood, palette, and composition

It then presents a recommendation:

```
Here is what I recommend:
Model: Nano Banana 3
Ratio: 16:9
Prompt: "A high-tech, cinematic hero banner featuring glowing data streams
from Jira and Confluence icons being transformed into vibrant AI-generated
visuals. Deep blue and electric purple color palette with..."

Reply **confirm** to generate, or tell me what to change.
```

### Step 5: Confirm or modify

- Type **confirm**, **yes**, or **generate** to proceed
- Or tell SeaForge what to change: _"Make it 1:1 instead"_ or _"Use warmer colors"_
- SeaForge will update the recommendation and ask for confirmation again

### Step 6: Get your image

After confirmation, SeaForge generates the image, typically within 10-20 seconds, and displays it inline in the chat.

### Step 7: Next steps

After generation, you can:

- **Save the image** - right-click and save it, or use your browser's download option.
- **Attach it to the issue** - use the SeaForge Jira panel or Jira's standard attachment flow.
- **Generate another variant** - ask SeaForge for a different style, ratio, or model
- **Use a different model** - _"Try this with GPT Image 2.6 Sunburst"_

### Tips for Jira generation

- Add labels such as `banner`, `hero`, `social`, or `story` to your issue. SeaForge uses them to select the appropriate aspect ratio.
- The more detail you include in the issue description, the better the prompt may be.
- SeaForge also reads comments, so you can add visual direction in a comment.
- Each generation costs 1 credit, with 20 generations included for free. Add your own API key for unlimited generations.
- You can upload a reference image, such as your app icon, and say _"use this for theme because this is my app icon"_. SeaForge will analyze it and incorporate the visual style into the prompt.

### Example conversation

Here's what a real Rovo conversation looks like:

> **You:** _(attach Jira issue KAN-5)_ I need a banner for this readme description
>
> **SeaForge:** I've analyzed the context from KAN-5. Since the labels include "banner" and "hero," I recommend a cinematic, wide-angle visual.
>
> Here is what I recommend:
> **Model:** Nano Banana 3
> **Ratio:** 16:9
> **Prompt:** A high-tech, cinematic hero banner for "SeaForge." The composition features a glowing digital forge where data streams from Jira and Confluence icons are being transformed into vibrant AI-generated images. Atlassian blue and deep charcoal palette with sparks of creative orange...
>
> Reply **confirm** to generate, or tell me what to change.
>
> **You:** confirm
>
> **SeaForge:** _(shows confirmation dialog with model, ratio, prompt, source issue)_
>
> **You:** _(clicks Confirm selected)_
>
> **SeaForge:** Your AI image was successfully generated! _(image displayed inline)_
>
> **You:** _(uploads icon.png)_ use this icon as theme because this is seaforge icon
>
> **SeaForge:** I've analyzed the SeaForge icon! It features a cheerful blue octopus in a playful cosmic setting. I'll incorporate this character and style into a professional banner.
>
> **Model:** Nano Banana 3
> **Ratio:** 16:9
> **Prompt:** A wide cinematic README banner featuring the SeaForge mascot - a cheerful, bright blue 3D octopus - orchestrating a digital forge...
>
> **You:** confirm → _(image generated with the themed prompt)_

---

## 3. Confluence Dashboard

SeaForge adds a **Global Page** to Confluence called the SeaForge Dashboard. It provides the same quota and API key management as the Jira panel.

### How to access it

1. In Confluence, click **Apps** in the top navigation
2. Select **SeaForge** from the app list
3. The dashboard page opens showing your quota and API key status

### What you see

Same as the Jira panel:

- Quota badge (`remaining/20` or `∞`)
- Informational message about free tier
- API Key field with Save/Delete buttons
- Auto-detected provider from key prefix

The Confluence Dashboard and Jira Issue Panel share the same quota. If you generate 3 images from Jira, your Confluence dashboard shows `17/20`. The quota is per-user, site-scoped, shared across both products.

---

## 4. Generate Images with Rovo Agent (Confluence)

The workflow is the same as Jira, but you attach a Confluence page instead of an issue.

### Step 1: Open Rovo Chat

Click the **Rovo Chat** icon in the Confluence navigation bar.

### Step 2: Select the SeaForge agent

Choose **SeaForge** from the agent list.

### Step 3: Attach your Confluence page and start

**Option A: Use a conversation starter**

Click _"Create a hero banner from this page"_ from the template messages, then attach your Confluence page using the **+** button.

**Option B: Type your own request**

Click the **+** button to attach a Confluence page, then type:

- _"Generate an image for this page"_
- _"I need a header image based on this brand guide"_
- _"Create a visual based on the product description on this page"_

### Step 4: Review, confirm, generate

The same 3-step flow as Jira:

1. SeaForge reads the page → proposes model, ratio, prompt
2. You confirm or request changes
3. Image generates inline in the chat

### Confluence-specific tips

- Confluence pages with structured content, such as headings, bullet points, and tables, produce better prompts.
- SeaForge reads up to 4000 characters of page content
- If the page has brand colors mentioned (e.g. "our brand color is #1868DB"), SeaForge incorporates them into the prompt
- After generating, save the image and use the SeaForge Dashboard to insert it into a page (see [Section 7](#7-insert-images-into-confluence-pages))

---

## 5. Bring Your Own API Key (BYOK)

The free tier gives every user 20 image generations. For unlimited access, add your own API key.

### Supported providers

| Provider | Key prefix | Get a key                                                |
| -------- | ---------- | -------------------------------------------------------- |
| Runway   | `key_`     | [runway.com/sign-up](https://login.runwayml.com/sign-up) |
| BabySea  | `bye_`     | [babysea.ai/sign-up](https://us.babysea.ai/auth/sign-up) |

### How to add your key

1. Open the **SeaForge panel** in any Jira issue, or the **SeaForge Dashboard** in Confluence
2. Paste your API key in the **API Key** field
3. Click **Save**
4. SeaForge validates the key against the provider's health endpoint
5. If valid: the badge changes to `∞` and shows the provider name (e.g. "API Key (Runway)")
6. If invalid: an error message appears - check that your key is correct and active

### How provider detection works

SeaForge auto-detects the provider from the key prefix:

- `key_4ded5b15...` → **Runway** detected → Rovo agent uses `runway-generate`
- `bye_H1WNVv5u...` → **BabySea** detected → Rovo agent uses `babysea-generate`

No dropdown, no manual selection. The Rovo agent discovers the active provider by calling `check-quota` before every generation.

### Switching providers mid-conversation

You can switch providers at any time:

1. Open the SeaForge panel
2. Delete the current key
3. Paste a key from the other provider
4. Save
5. In Rovo Chat, your next generation will automatically use the new provider.

The agent re-checks the provider before every generation, so it always uses the latest key.

### One provider at a time

Saving a Runway key removes any existing BabySea key, and vice versa. Only one provider can be active per user at a time.

### Available models

| Provider | Model                    | Speed  | Notes                                                           |
| -------- | ------------------------ | ------ | --------------------------------------------------------------- |
| Runway   | Nano Banana 3            | 10-20s | Google. Default for text-to-image. Best quality.                |
| Runway   | Nano Banana 2.1          | 10-20s | Google.                                                         |
| Runway   | GPT Image 2.6 Sunburst   | 15-30s | OpenAI.                                                         |
| Runway   | GPT Image 2.5 Flare      | 15-30s | OpenAI.                                                         |
| Runway   | Runway Gen 4 Image       | 20-40s | Supports 21:9 ratio.                                            |
| Runway   | Runway Gen 4 Image Turbo | 15-25s | Default for image-to-image (requires reference). Supports 21:9. |
| BabySea  | Runway Gen 4 Image       | 20-40s | Same model, routed via BabySea API.                             |
| BabySea  | Runway Gen 4 Image Turbo | 15-25s | Same model, routed via BabySea API.                             |

**Aspect ratios:** 1:1, 16:9, 9:16, 4:3, 3:4, and 21:9 (21:9 available on Gen 4 models only). SeaForge picks the best fit from your work context.

---

## 6. Attach Images to Jira Issues

After generating an image in Rovo Chat, you can attach it to a Jira issue.

### Method 1: Save and attach manually

1. Right-click the generated image in Rovo Chat → **Save image as...**
2. Open the Jira issue
3. Drag the saved file onto the issue, or click **Attach** → select the file

### Method 2: Attach from the SeaForge panel

1. After generating an image in Rovo Chat, open the Jira issue
2. In the SeaForge issue panel, the most recent generation is available
3. Click **Attach to Issue** to upload the image as a Jira attachment
4. The image appears in the issue's attachment list

---

## 7. Insert Images into Confluence Pages

After generating an image, you can insert it into a Confluence page.

### Method 1: Save and insert manually

1. Right-click the generated image in Rovo Chat → **Save image as...**
2. Open the Confluence page in edit mode
3. Drag the saved file into the editor, or use **Insert** → **Files and images**

### Method 2: Upload as a page attachment

1. Right-click the generated image in Rovo Chat → **Save image as...**
2. Open the Confluence page
3. Click **⋯** (more actions) → **Attachments** → **Upload files**
4. Select the saved image file
5. The image is now available as a page attachment and can be inserted into the page body using the editor

---

## 8. Teamwork Graph & Rovo Search

Every generation is recorded in the **Teamwork Graph** with full provenance:

- Generation ID
- Prompt used
- Model and provider
- Creator account
- Source Jira issue or Confluence page
- Aspect ratio and output format
- Timestamp

### What this means for you

- **Rovo Search**: Search for generated images by issue key, creator name, or campaign across your entire site
- **Discoverability**: Other team members can find assets generated for specific issues or pages
- **Audit trail**: Full provenance of who generated what, when, and from which context

### Setting up the Graph Connector

1. Go to **Admin** → **Rovo** → **Connectors**
2. Find **SeaForge** and click **Connect**
3. Enter your BabySea API key when prompted
4. The connector syncs existing BabySea generations into the graph
5. New generations are ingested automatically in real time when using the Jira agent (the connector and provenance share the same Jira-scoped storage)

---

## 9. MCP Server for External AI Agents

SeaForge exposes all 10 tools via the **Forge MCP Server** protocol. This means external AI agents can use SeaForge without opening Atlassian.

### Compatible agents

Any MCP-compatible agent can connect:

- GitHub Copilot
- Claude Desktop
- Cursor
- Windsurf
- VS Code with MCP extension

### Available tools

| Tool               | Description                                      |
| ------------------ | ------------------------------------------------ |
| `check-quota`      | Check active provider and remaining generations  |
| `runway-generate`  | Generate image via Runway                        |
| `runway-models`    | List available Runway models                     |
| `babysea-generate` | Generate image via BabySea                       |
| `babysea-models`   | List available BabySea models                    |
| `read-issue`       | Read a Jira issue (summary, description, labels) |
| `search-issues`    | Search Jira issues using JQL                     |
| `read-page`        | Read a Confluence page by ID or space+title      |
| `suggest-prompt`   | Get a prompt suggestion from context             |
| `find-people`      | Search for Atlassian users                       |

### How to connect

Follow Atlassian's [MCP documentation](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-mcp/) to connect your external agent to your Atlassian site's MCP endpoint.

---

## 10. Troubleshooting & FAQ

### "You've used all 20 free generations"

Your free tier is exhausted. Add your own API key (Runway or BabySea) in the SeaForge panel for unlimited generations.

### The agent says "I don't have access to your current page context"

You need to attach the issue or page to the Rovo conversation. Click the **+** button at the bottom of the chat input and select the item.

### The agent generated an image but I don't see it

If the message shows `![Generated Image](url)` as text instead of an image, the Rovo chat renderer may need a moment. Scroll up and back down. If the URL is there, the image was generated successfully - right-click the link to open or save it.

### The agent says "authentication issue" reading Confluence pages

This happens when the app needs a scope upgrade after a new version. As a site admin:

1. Go to `https://admin.atlassian.com/s/{CLOUD_ID}/user-connected-apps/tab/installed`
2. Find **SeaForge** in the list
3. Click **Update** to approve the new scopes
4. Try again in Rovo Chat

Your Cloud ID is in the URL when you visit the admin console (e.g. `124711fe-8f78-438d-b7de-54b0a999d2f4`).

### My API key was rejected

- Runway keys must start with `key_`
- BabySea keys must start with `bye_`
- The key is validated against the provider's health endpoint. If it fails, the key may be expired, revoked, or incorrect
- Check your account at [Runway](https://login.runwayml.com) or [BabySea](https://us.babysea.ai)

### Generation is slow or times out

- **Nano Banana 3** (Google, default): 10-20 seconds - fastest
- **GPT Image 2.6 Sunburst** (OpenAI): 15-30 seconds
- **Runway Gen 4 Image** (Runway): 20-40 seconds
- Forge has a 55-second function timeout. If a model is too slow, try a faster one

### Quota shows wrong number

The quota badge refreshes every 15 seconds. After generating in Rovo, wait a few seconds for the panel to update. The quota is site-scoped and shared across Jira and Confluence - both products see the same counter.

### I saved a key but the agent still uses the free tier

The agent re-checks the provider before every generation. Try saying _"check my quota"_ in Rovo Chat to verify the agent sees your key. If it still shows the free tier, delete and re-save the key.

### Can two people share the same API key?

No. API keys are stored per Atlassian account ID. Each user manages their own key independently.

### Does SeaForge store my images?

SeaForge does not store generated images. The image URL comes directly from the provider (Runway or BabySea CDN). Images attached to Jira issues or Confluence pages are stored by Atlassian.

### Where is my data?

- **API keys**: Encrypted in Forge KVS (`kvs.setSecret`), scoped by your account ID, never logged or returned to the UI
- **Quota slots**: Forge App Properties (site-scoped), shared across Jira and Confluence
- **Generation provenance**: Teamwork Graph (model, prompt, creator, source)
- **Dedup locks**: Forge KVS (temporary, auto-cleaned)

---

## Contact

Support availability: **Mon-Fri 8:00 AM - 5:00 PM GMT+8**

- Email: [support@babysea.ai](mailto:support@babysea.ai)
- Support portal: [babysea.ai/support](https://babysea.ai/support)

---

## Marketplace

| Page               | Link                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Overview           | [marketplace.atlassian.com/apps/3162284244?tab=overview](https://marketplace.atlassian.com/apps/3162284244?tab=overview)                         |
| Reviews            | [marketplace.atlassian.com/apps/3162284244?tab=reviews](https://marketplace.atlassian.com/apps/3162284244?tab=reviews)                           |
| Privacy & Security | [marketplace.atlassian.com/apps/3162284244?tab=privacy-and-security](https://marketplace.atlassian.com/apps/3162284244?tab=privacy-and-security) |
| Support            | [marketplace.atlassian.com/apps/3162284244?tab=support](https://marketplace.atlassian.com/apps/3162284244?tab=support)                           |
| Installation       | [marketplace.atlassian.com/apps/3162284244?tab=installation](https://marketplace.atlassian.com/apps/3162284244?tab=installation)                 |

---

**[Install SeaForge from Atlassian Marketplace →](https://marketplace.atlassian.com/3162284244)**

_Powered by [Runway](https://runway.com) and [BabySea](https://babysea.ai)._
