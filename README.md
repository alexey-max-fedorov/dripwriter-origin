# Clankwriter

A cross-browser extension (Chrome / Edge / Firefox) that types pasted text into any website — Google Docs, Canvas, the Packback editor, and virtually any `<textarea>`, `<input>`, or `[contenteditable]` field — with believable human cadence:

- adjustable typing speed (20–150 WPM)
- keyboard-neighbor typos that get auto-corrected
- occasional false-start words pulled from nearby context and fully deleted
- configurable short breaks at sentence boundaries
- diagnostics mode for verifying typing event paths

Built with [Plasmo](https://docs.plasmo.com/) + React + TypeScript.

## Formerly Dripwriter Origin

Clankwriter was released as **Dripwriter Origin** through version 3.3. Version 4.0 is the same extension under a new name, so existing installs update in place and keep their settings. It is an independent project and is not affiliated with Dripwriter, LLC.

## Develop

```bash
pnpm install
pnpm dev               # Chrome MV3 development (HMR) → build/chrome-mv3-dev
pnpm dev:firefox       # Firefox MV3 development     → build/firefox-mv3-dev
```

Load the development build as an **unpacked extension**:
- Chrome / Edge: `chrome://extensions` → enable Developer mode → Load unpacked → `build/chrome-mv3-dev`
- Firefox: `about:debugging#/runtime/this-firefox` → Load Temporary Add-on → `build/firefox-mv3-dev/manifest.json`

## Build & package

```bash
pnpm build             # Chrome MV3 production  → build/chrome-mv3-prod
pnpm build:firefox     # Firefox MV3 production → build/firefox-mv3-prod
pnpm package           # Zips both into build/chrome-mv3-prod.zip and build/firefox-mv3-prod.zip
```

The packaged `*.zip` files in `build/` are tracked in git; the unpacked `build/<target>/` directories are not.

## Usage

1. Open any page with a text box — a Google Doc, a Canvas assignment, the Packback editor, or any standard textarea / contenteditable field.
2. Click where the typing should begin.
3. Open the Clankwriter popup from the toolbar.
4. Paste your text, tune the cadence, and press **Start**.
5. Reopen the popup and press **Stop** at any time, or **Run Test** to verify which typing event paths work.

## Websites

- [`website/`](./website): the Clankwriter site, `clankwriter.com`
- [`legacy/`](./legacy): the archived Dripwriter Origin site, `dripwriter.org`

Both are Next.js static exports deployed by Cloudflare Pages. See [`cloudflare/README.md`](./cloudflare/README.md).

## License

[Clankwriter License](./LICENSE) — noncommercial use is permitted; commercial use requires a separate license.
