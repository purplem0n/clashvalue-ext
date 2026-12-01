# ClashValue

A browser extension built with [WXT](https://wxt.dev/) that calculates and displays the gem-equivalent value of Clash of Clans bundle offers directly on the official Supercell Store (`store.supercell.com/clashofclans`), comparing each offer against your account's best gem pack rate (Chest or Storage of Gems).

> **Note:** Extension store listings are currently pending approval. In the meantime, build and load the extension locally using the instructions below.

## Prerequisites

- [Bun](https://bun.sh/)

## Setup

```bash
bun install
```

## Development

Start the WXT dev server (launches a browser profile with live reload):

```bash
bun run dev           # Chrome (default)
bun run dev:firefox   # Firefox
bun run dev:edge      # Edge
```

### Typechecking

```bash
bun run compile
```

## Building & Packaging

Build unpacked extension bundles into `.output/`:

```bash
bun run build          # Chrome (MV3) -> .output/chrome-mv3
bun run build:firefox  # Firefox (MV2) -> .output/firefox-mv2
bun run build:edge     # Edge -> .output/edge-mv3
bun run build:safari   # Safari -> .output/safari-mv2
bun run build:opera    # Opera -> .output/opera-mv3
bun run build:all      # All targets above
```

Create distributable `.zip` archives in `.output/`:

```bash
bun run zip            # Chrome
bun run zip:firefox    # Firefox
bun run zip:edge       # Edge
bun run zip:safari     # Safari
bun run zip:opera      # Opera
bun run zip:all        # All targets above
```

## Loading Locally

1. Run `bun run build` (or `bun run build:firefox` / `bun run build:edge`).
2. **Chrome / Edge:** Open `chrome://extensions` (or `edge://extensions`), enable **Developer mode**, click **Load unpacked**, and select `.output/chrome-mv3` (or `.output/edge-mv3`).
3. **Firefox:** Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…**, and select `.output/firefox-mv2/manifest.json`.

## Project Structure

- `entrypoints/content.ts` — Content script injected on `store.supercell.com/clashofclans`
- `utils/clashvalue.js` & `utils/clashvalue.d.ts` — Offer value calculation and UI rendering logic
- `wxt.config.ts` — WXT and browser manifest configuration
- `public/` — Static assets (icons, store listing metadata)
