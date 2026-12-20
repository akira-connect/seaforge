# SeaForge - Model Schema Reference

> Authoritative schemas for Runway and BabySea providers.
> SeaForge request mappings and backend defaults.
> Single image input/output only (1 image in, 1 image out).

---

## Provider: Runway

API: Runway API (via `@forge/api` fetch)  
Key prefix: `key_`  
Free tier: 5 generations per user (via SeaForge service key)

| Slug                     | Name                     |
| ------------------------ | ------------------------ |
| `nano_banana_3`          | Nano Banana 3            |
| `nano_banana_2.1`        | Nano Banana 2.1          |
| `gpt_image_2_6_sunburst` | GPT Image 2.6 Sunburst   |
| `gpt_image_2_5_flare`    | GPT Image 2.5 Flare      |
| `gen4_image`             | Runway Gen 4 Image       |
| `gen4_image_turbo`       | Runway Gen 4 Image Turbo |

### `nano_banana_3` - Nano Banana 3

Schema: [nano_banana_3.json](nano_banana_3.json)

| Scope                        | Field (Original Schema) | Available Value                                                              | Execution                                                                                                                                            |
| ---------------------------- | ----------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Editable by user via Rovo    | `prompt`                | string, 1-45000 characters                                                   | Rovo: depend on context, unless User override it via conversation                                                                                    |
|                              | `model`                 | `"nano_banana_3"`                                                            | SeaForge: fixed                                                                                                                                      |
|                              | `ratio`                 | `1:1`, `16:9`, `9:16`, `4:3`, `3:4`                                          | Rovo: depend on context, unless User override it via conversation                                                                                    |
|                              | `referenceImages`       | array, 0-14 items                                                            | User: optional                                                                                                                                       |
| Non editable, SeaForge setup | `promptText`            | string, 1-45000 characters                                                   | SeaForge: mapped from Rovo `prompt`                                                                                                                  |
|                              | `ratio` (native)        | 56 total (see original schema)                                               | SeaForge: mapped from Rovo `ratio`                                                                                                                   |
|                              |                         |                                                                              | (we convert, provide, and display it as: `1024:1024` as `1:1`, `1248:832` as `16:9`, `832:1248` as `9:16`, `1152:864` as `4:3`, `864:1152` as `3:4`) |
|                              | `thinkingLevel`         | `"minimal"`, `"medium"`, `"high"` (default: `"medium"`)                      | SeaForge: `"medium"`                                                                                                                                 |
|                              | `referenceImages[].uri` | string, HTTPS URL (13-2048) or Runway URI (13-5000) or data URI (13-5242880) | SeaForge: mapped from `referenceImages` for 1 image/url/reference only                                                                               |
|                              | `referenceImages[].tag` | string, 3-16 characters, pattern `^[a-zA-Z][a-zA-Z0-9_]+$`                   | SeaForge: auto generate random word 3-10 characters                                                                                                  |
|                              | `outputCount`           | integer, `1`-`4`                                                             | SeaForge: `1`                                                                                                                                        |

### `nano_banana_2.1` - Nano Banana 2.1

Schema: [nano_banana_2.1.json](nano_banana_2.1.json)

| Scope                        | Field (Original Schema) | Available Value                                                              | Execution                                                                                                                                            |
| ---------------------------- | ----------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Editable by user via Rovo    | `prompt`                | string, 1-45000 characters                                                   | Rovo: depend on context, unless User override it via conversation                                                                                    |
|                              | `model`                 | `"nano_banana_2.1"`                                                          | SeaForge: fixed                                                                                                                                      |
|                              | `ratio`                 | `1:1`, `16:9`, `9:16`, `4:3`, `3:4`                                          | Rovo: depend on context, unless User override it via conversation                                                                                    |
|                              | `referenceImages`       | array, 0-14 items                                                            | User: optional                                                                                                                                       |
| Non editable, SeaForge setup | `promptText`            | string, 1-45000 characters                                                   | SeaForge: mapped from Rovo `prompt`                                                                                                                  |
|                              | `ratio` (native)        | 42 total (see original schema)                                               | SeaForge: mapped from Rovo `ratio`                                                                                                                   |
|                              |                         |                                                                              | (we convert, provide, and display it as: `1024:1024` as `1:1`, `1264:848` as `16:9`, `848:1264` as `9:16`, `1152:928` as `4:3`, `928:1152` as `3:4`) |
|                              | `thinkingLevel`         | `"minimal"`, `"medium"`, `"high"` (default: `"medium"`)                      | SeaForge: `"medium"`                                                                                                                                 |
|                              | `referenceImages[].uri` | string, HTTPS URL (13-2048) or Runway URI (13-5000) or data URI (13-5242880) | SeaForge: mapped from `referenceImages` for 1 image/url/reference only                                                                               |
|                              | `referenceImages[].tag` | string, 3-16 characters, pattern `^[a-zA-Z][a-zA-Z0-9_]+$`                   | SeaForge: auto generate random word 3-10 characters                                                                                                  |
|                              | `outputCount`           | integer, `1`-`4`                                                             | SeaForge: `1`                                                                                                                                        |

### `gpt_image_2_6_sunburst` - GPT Image 2.6 Sunburst

Schema: [gpt_image_2_6_sunburst.json](gpt_image_2_6_sunburst.json)

| Scope                        | Field (Original Schema) | Available Value                                                              | Execution                                                                                                                                                |
| ---------------------------- | ----------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Editable by user via Rovo    | `prompt`                | string, 1-32000 characters                                                   | Rovo: depend on context, unless User override it via conversation                                                                                        |
|                              | `model`                 | `"gpt_image_2_6_sunburst"`                                                   | SeaForge: fixed                                                                                                                                          |
|                              | `ratio`                 | `1:1`, `16:9`, `9:16`, `4:3`, `3:4`                                          | Rovo: depend on context, unless User override it via conversation                                                                                        |
|                              | `referenceImages`       | array, 0-16 items                                                            | User: optional                                                                                                                                           |
| Non editable, SeaForge setup | `promptText`            | string, 1-32000 characters                                                   | SeaForge: mapped from Rovo `prompt`                                                                                                                      |
|                              | `ratio` (native)        | 31 total (see original schema)                                               | SeaForge: mapped from Rovo `ratio`                                                                                                                       |
|                              |                         |                                                                              | (we convert, provide, and display it as: `1920:1920` as `1:1`, `1920:1088` as `16:9`, `1088:1920` as `9:16`, `1920:1440` as `4:3`, `1440:1920` as `3:4`) |
|                              | `outputFormat`          | `"png"`, `"jpeg"`, `"webp"`, `"gif"`, `"svg"` (default: `"png"`)             | SeaForge: `"png"`                                                                                                                                        |
|                              | `frameCount`            | integer, `2`-`16` (only valid for GIF)                                       | SeaForge: not sent                                                                                                                                       |
|                              | `frameDurationMs`       | integer, `20`-`2000` (only valid for GIF)                                    | SeaForge: not sent                                                                                                                                       |
|                              | `quality`               | `"low"`, `"medium"`, `"high"` (default: `"high"`)                            | SeaForge: `"high"`                                                                                                                                       |
|                              | `reasoningEffort`       | `"low"`, `"medium"`, `"high"` (default: `"high"`)                            | SeaForge: `"high"`                                                                                                                                       |
|                              | `background`            | `"transparent"`, `"opaque"`, `"auto"` (default: `"auto"`)                    | SeaForge: `"auto"`                                                                                                                                       |
|                              | `referenceImages[].uri` | string, HTTPS URL (13-2048) or Runway URI (13-5000) or data URI (13-5242880) | SeaForge: mapped from `referenceImages` for 1 image/url/reference only                                                                                   |
|                              | `referenceImages[].tag` | string, 3-16 characters, pattern `^[a-zA-Z][a-zA-Z0-9_]+$`                   | SeaForge: auto generate random word 3-10 characters                                                                                                      |
|                              | `outputCount`           | integer, `1`-`10`                                                            | SeaForge: `1`                                                                                                                                            |

### `gpt_image_2_5_flare` - GPT Image 2.5 Flare

Schema: [gpt_image_2_5_flare.json](gpt_image_2_5_flare.json)

| Scope                        | Field (Original Schema) | Available Value                                                              | Execution                                                                                                                                                |
| ---------------------------- | ----------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Editable by user via Rovo    | `prompt`                | string, 1-32000 characters                                                   | Rovo: depend on context, unless User override it via conversation                                                                                        |
|                              | `model`                 | `"gpt_image_2_5_flare"`                                                      | SeaForge: fixed                                                                                                                                          |
|                              | `ratio`                 | `1:1`, `16:9`, `9:16`, `4:3`, `3:4`                                          | Rovo: depend on context, unless User override it via conversation                                                                                        |
|                              | `referenceImages`       | array, 0-16 items                                                            | User: optional                                                                                                                                           |
| Non editable, SeaForge setup | `promptText`            | string, 1-32000 characters                                                   | SeaForge: mapped from Rovo `prompt`                                                                                                                      |
|                              | `ratio` (native)        | 31 total (see original schema)                                               | SeaForge: mapped from Rovo `ratio`                                                                                                                       |
|                              |                         |                                                                              | (we convert, provide, and display it as: `1920:1920` as `1:1`, `1920:1088` as `16:9`, `1088:1920` as `9:16`, `1920:1440` as `4:3`, `1440:1920` as `3:4`) |
|                              | `quality`               | `"low"`, `"medium"`, `"high"`, `"xhigh"`, `"max"` (default: `"high"`)        | SeaForge: `"high"`                                                                                                                                       |
|                              | `background`            | `"opaque"`, `"auto"` (default: `"auto"`)                                     | SeaForge: `"auto"`                                                                                                                                       |
|                              | `referenceImages[].uri` | string, HTTPS URL (13-2048) or Runway URI (13-5000) or data URI (13-5242880) | SeaForge: mapped from `referenceImages` for 1 image/url/reference only                                                                                   |
|                              | `referenceImages[].tag` | string, 3-16 characters, pattern `^[a-zA-Z][a-zA-Z0-9_]+$`                   | SeaForge: auto generate random word 3-10 characters                                                                                                      |
|                              | `outputCount`           | integer, `1`-`10`                                                            | SeaForge: `1`                                                                                                                                            |

### `gen4_image` - Runway Gen 4 Image

Schema: [gen4_image.json](gen4_image.json)

| Scope                        | Field (Original Schema)                   | Available Value                                                              | Execution                                                                                                                                                                      |
| ---------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Editable by user via Rovo    | `prompt`                                  | string, 1-1000 characters                                                    | Rovo: depend on context, unless User override it via conversation                                                                                                              |
|                              | `model`                                   | `"gen4_image"`                                                               | SeaForge: fixed                                                                                                                                                                |
|                              | `ratio`                                   | `1:1`, `16:9`, `9:16`, `4:3`, `3:4`, `21:9`                                  | Rovo: depend on context, unless User override it via conversation                                                                                                              |
|                              | `referenceImages`                         | array, 0-3 items                                                             | User: optional                                                                                                                                                                 |
| Non editable, SeaForge setup | `seed`                                    | integer, `0`-`4294967295`                                                    | SeaForge: auto generate random seed 5 digits number                                                                                                                            |
|                              | `promptText`                              | string, 1-1000 characters                                                    | SeaForge: mapped from Rovo `prompt`                                                                                                                                            |
|                              | `ratio` (native)                          | 16 total (see original schema)                                               | SeaForge: mapped from Rovo `ratio`                                                                                                                                             |
|                              |                                           |                                                                              | (we convert, provide, and display it as: `1024:1024` as `1:1`, `1920:1080` as `16:9`, `1080:1920` as `9:16`, `1440:1080` as `4:3`, `1080:1440` as `3:4`, `2112:912` as `21:9`) |
|                              | `referenceImages[].uri`                   | string, HTTPS URL (13-2048) or Runway URI (13-5000) or data URI (13-5242880) | SeaForge: mapped from `referenceImages` for 1 image/url/reference only                                                                                                         |
|                              | `referenceImages[].tag`                   | string, 3-16 characters, pattern `^[a-zA-Z][a-zA-Z0-9_]+$`                   | SeaForge: auto generate random word 3-10 characters                                                                                                                            |
|                              | `contentModeration.publicFigureThreshold` | `"auto"`, `"low"`                                                            | SeaForge: `"low"`                                                                                                                                                              |

### `gen4_image_turbo` - Runway Gen 4 Image Turbo

Schema: [gen4_image_turbo.json](gen4_image_turbo.json)

| Scope                        | Field (Original Schema)                   | Available Value                                                              | Execution                                                                                                                                                                      |
| ---------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Editable by user via Rovo    | `prompt`                                  | string, 1-1000 characters                                                    | Rovo: depend on context, unless User override it via conversation                                                                                                              |
|                              | `model`                                   | `"gen4_image_turbo"`                                                         | SeaForge: fixed                                                                                                                                                                |
|                              | `ratio`                                   | `1:1`, `16:9`, `9:16`, `4:3`, `3:4`, `21:9`                                  | Rovo: depend on context, unless User override it via conversation                                                                                                              |
|                              | `referenceImages`                         | array, 1-3 items                                                             | User: required                                                                                                                                                                 |
| Non editable, SeaForge setup | `seed`                                    | integer, `0`-`4294967295`                                                    | SeaForge: auto generate random seed 5 digits number                                                                                                                            |
|                              | `promptText`                              | string, 1-1000 characters                                                    | SeaForge: mapped from Rovo `prompt`                                                                                                                                            |
|                              | `ratio` (native)                          | 16 total (see original schema)                                               | SeaForge: mapped from Rovo `ratio`                                                                                                                                             |
|                              |                                           |                                                                              | (we convert, provide, and display it as: `1024:1024` as `1:1`, `1920:1080` as `16:9`, `1080:1920` as `9:16`, `1440:1080` as `4:3`, `1080:1440` as `3:4`, `2112:912` as `21:9`) |
|                              | `referenceImages[].uri`                   | string, HTTPS URL (13-2048) or Runway URI (13-5000) or data URI (13-5242880) | SeaForge: mapped from `referenceImages` for 1 image/url/reference only                                                                                                         |
|                              | `referenceImages[].tag`                   | string, 3-16 characters, pattern `^[a-zA-Z][a-zA-Z0-9_]+$`                   | SeaForge: auto generate random word 3-10 characters                                                                                                                            |
|                              | `contentModeration.publicFigureThreshold` | `"auto"`, `"low"`                                                            | SeaForge: `"low"`                                                                                                                                                              |

## Provider: BabySea

API: `https://api.us.babysea.ai/v1/generate/image/{model}`  
Key prefix: `bye_`

| Slug                       | Name                     |
| -------------------------- | ------------------------ |
| `runway/gen-4-image`       | Runway Gen 4 Image       |
| `runway/gen-4-image-turbo` | Runway Gen 4 Image Turbo |

### `runway/gen-4-image` - Runway Gen 4 Image

Schema: [runway-gen-4-image.json](runway-gen-4-image.json)

| Scope                        | Field (Original Schema)     | Available Value                                                             | Execution                                                         |
| ---------------------------- | --------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Editable by user via Rovo    | `generation_prompt`         | string, min 1 character (required)                                          | Rovo: depend on context, unless User override it via conversation |
|                              | `generation_ratio`          | `"1:1"`, `"3:4"`, `"4:3"`, `"9:16"`, `"16:9"`, `"21:9"` (default: `"16:9"`) | Rovo: depend on context, unless User override it via conversation |
|                              | `generation_input_file`     | array of URI strings, 0-3 items (default: `[]`)                             | User: optional                                                    |
| Non editable, SeaForge setup | `generation_output_format`  | `"png"`, `"jpg"` (default: `"png"`)                                         | SeaForge: `"png"`                                                 |
|                              | `generation_output_number`  | integer, `1`                                                                | SeaForge: `1` (fixed)                                             |
|                              | `generation_resolution`     | `"720p"`, `"1080p"` (default: `"720p"`)                                     | SeaForge: `"720p"`                                                |
|                              | `generation_seed`           | integer, `0`-`4294967295`                                                   | SeaForge: auto-generate random 5-digit seed                       |
|                              | `generation_moderation`     | boolean (default: `false`)                                                  | SeaForge: `false`                                                 |
|                              | `generation_provider_order` | `"fastest"`, `"cheapest"` (default: `"fastest"`)                            | SeaForge: `"fastest"`                                             |

### `runway/gen-4-image-turbo` - Runway Gen 4 Image Turbo

Schema: [runway-gen-4-image-turbo.json](runway-gen-4-image-turbo.json)

| Scope                        | Field (Original Schema)     | Available Value                                                            | Execution                                                         |
| ---------------------------- | --------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Editable by user via Rovo    | `generation_prompt`         | string, min 1 character (required)                                         | Rovo: depend on context, unless User override it via conversation |
|                              | `generation_ratio`          | `"1:1"`, `"3:4"`, `"4:3"`, `"9:16"`, `"16:9"`, `"21:9"` (default: `"1:1"`) | Rovo: depend on context, unless User override it via conversation |
|                              | `generation_input_file`     | array of URI strings, 1-3 items (required)                                 | User: required                                                    |
| Non editable, SeaForge setup | `generation_output_format`  | `"png"`, `"jpg"` (default: `"png"`)                                        | SeaForge: `"png"`                                                 |
|                              | `generation_output_number`  | integer, `1`                                                               | SeaForge: `1` (fixed)                                             |
|                              | `generation_resolution`     | `"720p"`, `"1080p"` (default: `"1080p"`)                                   | SeaForge: `"720p"`                                                |
|                              | `generation_seed`           | integer, `0`-`4294967295`                                                  | SeaForge: auto-generate random 5-digit seed                       |
|                              | `generation_moderation`     | boolean (default: `false`)                                                 | SeaForge: `false`                                                 |
|                              | `generation_provider_order` | `"fastest"`, `"cheapest"` (default: `"fastest"`)                           | SeaForge: `"fastest"`                                             |
