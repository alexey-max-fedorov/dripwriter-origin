# Extension Architecture

Plasmo framework, Manifest V3, dual Chrome + Firefox builds.

## Entry Points

| File | Role |
|------|------|
| `src/popup.tsx` | Popup entry point; thin wrapper around `PopupView` |
| `src/PopupView.tsx` | Popup React UI (Chrome, Edge, Opera, Firefox) |
| `src/content.ts` | Content script injected into every tab; owns all typing simulation logic |
| `src/lib/frame-probe.ts` | Popup side of frame targeting: asks every frame for its last focus, attaches the content script where it is missing |
| `src/lib/harness/` | One harness per editor (`docs`, `word`, `default`), plus shared `dom.ts` helpers |
| `src/lib/cadence.ts` | Typing rhythm, typos, false starts, breaks (pure) |
| `src/lib/settings.ts` | `normalizeSettings` — defaults and clamping |
| `src/contents/bridge.ts` | MAIN-world content script; exposes `window._clankwriter` API when API mode is enabled |
| `src/types.ts` | Shared types, message protocol, and `DEFAULT_SETTINGS` |
| `src/popup.css` | All popup/panel styles (Google Fonts, mixer layout, range sliders, themes) |
| `src/lib/version.ts` | `VERSION_TAG` constant shown in popup footer |

## Message Protocol

Popup → content script via `chrome.tabs.sendMessage`:

```ts
type ClankwriterMessage =
  | { type: "START_TYPING"; payload: ClankwriterSettings }
  | { type: "RESUME_TYPING"; payload: { text: string } & Partial<ClankwriterSettings> }
  | { type: "STOP_TYPING" }
  | { type: "RUN_DIAGNOSTICS" }
  | { type: "GET_STATUS" }
```

Response is always `ClankwriterResponse { ok, status, error? }`.

### Stop / Resume

`TypingStatus.resumable` is set when a stopped run kept enough state to continue.
Stop preserves the verified commit position plus any temporary typo/detour
characters still in the editor; `RESUME_TYPING` deletes those strays, re-verifies
the committed prefix against the editor, and continues with the popup's current
typing knobs. Only the text is part of the resume identity — changing WPM,
breaks, typos, or false starts after Stop does not invalidate the saved
position. Changing the text does. Start always means a fresh run and discards
saved progress. Resume is popup-only — the console bridge contract stays
start/stop/test/status.

Before continuing, `Harness.holdsTyped` checks that the text before the caret still
ends with what was typed (whitespace- and quote-insensitive). Word exposes only the
current paragraph, so only that part is checked. Google Docs renders to a canvas and
can't be checked at all — Resume assumes the document was not manually edited.

## Frame Targeting

There is no background script of our own. Each frame's content script tracks its own
last focus in `globalThis.__clankwriterFrame`; the popup reads all of them with
`chrome.scripting.executeScript` and messages the winner by `frameId`. Start and Test
go to the most recently focused frame; Stop and status polls follow the running one.
Do not move this state to the service worker: MV3 kills it after ~30s idle (#119).

## Word on the Web

- Hosts vary by region (`usc-word-edit`, `euc-word-edit`, …). Falling through to the
  default harness types by pasting, and Word's smart paste spaces out every letter (#136).
- `#WACViewPanel_EditingElement` holds only the paragraph being edited.
- Enter must be a synthetic `keydown`; `execCommand("insertParagraph")` desyncs Word.
- Never empty a paragraph by deleting (`allowsMistakeAtLineStart = false`).
- **`pnpm dev` builds can't run in Word:** Plasmo's dev-only loading indicator violates
  Word's Trusted Types policy and kills the content script. Test Word with `pnpm build`.

## Settings

`ClankwriterSettings` fields (all in `types.ts`):

| Field | Default | Description |
|-------|---------|-------------|
| `wpm` | 60 | Base typing speed |
| `speedVariance` | 30% | WPM jitter |
| `typoRate` | 3% | Chance of mistype per char |
| `detourRate` | 3% | Chance of false-start word |
| `breakFrequencySeconds` | 55 | Avg seconds between breaks |
| `breakFrequencyVariance` | 30% | Break frequency jitter |
| `breakMinSeconds` | 3 | Minimum break duration |
| `breakMaxSeconds` | 15 | Maximum break duration |

## Popup UI Components

- `MixRow` — labeled slider row with live `--pct` CSS fill
- `PopupView` — main component; manages settings state, theme toggle, animated title, start/stop

## Content Script Key Functions

- `handleMessage` — dispatcher for all incoming messages
- `runClankwriter` — main typing loop
- `typeLiteral` — types a false-start word char-by-char
- `shouldTakeBreak` / `takeBreak` — pause logic

## Console API (`window._clankwriter`)

When the popup's **Enable API mode** toggle is on, `contents/bridge.ts` (MAIN-world content script) exposes `window._clankwriter` in every open tab. `content.ts` (isolated) drives it via `window.postMessage` and gates it via `chrome.storage.local["clankwriterApiMode"]`.

| File | Role |
|------|------|
| `src/contents/bridge.ts` | MAIN-world content script. Defines `window._clankwriter` with `config`, `start()`, `stop()`, `test()`, `status()`, `version`. |
| `src/content.ts` | Isolated content script. Listens for bridge requests via the `message` event; listens for `chrome.storage.onChanged` to enable/disable the bridge. |

API docs: `meta/api/README.md`, `meta/api/reference.md`.

## Build Outputs

```
build/chrome-mv3-prod/
build/firefox-mv3-prod/
```

Packaged ZIPs (for store submission): `pnpm package`
