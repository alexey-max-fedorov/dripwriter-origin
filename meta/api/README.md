# Clankwriter Console API

When **API mode** is enabled in the extension popup, the Clankwriter extension exposes a global object on every open tab you're typing into — a Google Doc, a Canvas assignment, the Packback editor, or any page with a text box:

```js
window._clankwriter
```

This is the same typing engine that powers the popup's Start / Run Test / Stop buttons, scriptable directly from the page's DevTools console (or by AI agents running in the page).

## Enabling

1. Open the Clankwriter popup.
2. Toggle **Enable API mode** at the bottom of the popup.
3. The API is now active on every currently-open tab with a text box. No reload required.

Toggling off removes `window._clankwriter` from every tab immediately. Any in-flight `start()` Promises reject with `"Clankwriter API mode was disabled."`, and the typing engine is stopped if the active run was API-initiated. Popup-initiated runs are not affected — they keep typing.

## Minimum example

```js
_clankwriter.config.text = "Hello from the console.";
await _clankwriter.start();
```

After `await _clankwriter.start()` resolves, typing is complete and the cursor is positioned at the end of the inserted text.

## Configuring before you start

Every field in `ClankwriterSettings` is mutable on `_clankwriter.config`:

```js
_clankwriter.config.text = "Paste your draft here.";
_clankwriter.config.wpm = 90;                  // 20–150
_clankwriter.config.speedVariance = 25;        // 0–80 (%)
_clankwriter.config.typoRate = 4;              // 0–30 (%)
_clankwriter.config.detourRate = 2;            // 0–25 (%)
_clankwriter.config.breakFrequencySeconds = 60; // 10–600
_clankwriter.config.breakFrequencyVariance = 30; // 0–100 (%)
_clankwriter.config.breakMinSeconds = 3;        // 3–60
_clankwriter.config.breakMaxSeconds = 12;       // breakMinSeconds–90
```

Values outside their valid range are clamped at `start()` time, never on assignment. See `reference.md` for the exact clamp ranges.

## Methods at a glance

| Method | Returns | Behavior |
|--------|---------|----------|
| `_clankwriter.start()` | `Promise<void>` | Begins typing; resolves when typing finishes; rejects on error or cancellation |
| `_clankwriter.stop()` | `Promise<void>` | Cancels the active run; resolves once the cancellation is acknowledged |
| `_clankwriter.test()` | `Promise<void>` | Runs the input-event diagnostic matrix; resolves when all methods have been tried |
| `_clankwriter.status()` | `Promise<{ running: boolean, detail: string }>` | Fetches the current run status |
| `_clankwriter.version` | `string` | Extension semver (e.g. `"2.1.0"`) |

For full per-method behavior and edge cases see [reference.md](./reference.md).

## Lifecycle

- With API mode enabled, the bridge is available on any page you're typing into — Google Docs, Canvas, Packback, or any standard textarea or contenteditable field.
- Calling `start()` while another run is in progress stops the previous run before starting the new one — this matches the popup's Start button behavior.
- Calling `start()` from one place (popup or API) and then `stop()` from the other works correctly. A popup-driven stop will reject any pending API-driven `start()` Promise with `"cancelled"`.

## For AI agents

If you're an agent driving Clankwriter from the page:

1. Always `await` `start()`. The Promise resolves on natural completion — don't poll `status()` in a loop.
2. Snapshot the text into `config.text` before calling `start()`. The settings object is read at start time, so mutating it mid-run has no effect on the current run.
3. If the cursor isn't in the editable area, typing will fail — on Google Docs with `"The Google Docs cursor was lost. Click back into the document and retry."`, and on other fields with a similar "click back into it" message — surface it to the user.
