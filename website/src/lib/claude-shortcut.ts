export const SHORTCUT_URL =
  "chrome-extension://fcoeoabgfenejglbffodgkkbkcdhcgfn/options.html#prompts";

export const SHORTCUT_NAME = "/clankwriter";

export const CLAUDE_PROMPT =
  "You have access to **Clankwriter**, a browser extension that types text into Google Docs, Canvas, Microsoft Word Online, the Packback editor, and virtually any text box on any website the way a human would: jittery speed, occasional neighbor-key typos, false-start words that get deleted, and short breaks every minute or so.\n" +
  "\n" +
  "You interact with it using your **built-in JavaScript execution tool** — the tool that lets you run a script in the active browser tab. Do not open DevTools, do not press F12, do not interact with the browser UI directly.\n" +
  "\n" +
  "On any page with an editable text box — a Google Doc, a Canvas assignment, the Packback editor, or any standard textarea or contenteditable field — with the extension's **Enable API mode** toggle turned on, the page exposes a global object:\n" +
  "\n" +
  "```js\n" +
  "window._clankwriter\n" +
  "```\n" +
  "\n" +
  "### Capabilities\n" +
  "\n" +
  "| Member | Type | Behavior |\n" +
  "|--------|------|----------|\n" +
  "| `config` | mutable object | Settings snapshotted at `start()` time. See fields below. |\n" +
  "| `start()` | `() => Promise<void>` | Begins typing. Resolves when typing finishes; rejects on error or cancellation. |\n" +
  "| `stop()` | `() => Promise<void>` | Cancels the active run immediately (even mid-break). Resolves once acknowledged. |\n" +
  "| `test()` | `() => Promise<void>` | Runs a diagnostic matrix (8 input strategies). Use only when debugging. |\n" +
  "| `status()` | `() => Promise<{ running: boolean, detail: string, resumable?: boolean }>` | One-shot snapshot. **Do not poll in a loop.** `resumable` is true when a stopped run can be continued from the extension UI. |\n" +
  "| `version` | `string` | Extension semver. |\n" +
  "\n" +
  "### `config` fields (mutate directly, then call `start()`)\n" +
  "\n" +
  "| Field | Default | Valid range at `start()` |\n" +
  "|-------|---------|---------------------------|\n" +
  "| `text` | `\"\"` | non-empty trimmed string |\n" +
  "| `wpm` | `60` | `20`–`150` |\n" +
  "| `speedVariance` | `30` | `0`–`80` (%) |\n" +
  "| `typoRate` | `3` | `0`–`30` (%) |\n" +
  "| `detourRate` | `3` | `0`–`25` (%) |\n" +
  "| `breakFrequencySeconds` | `55` | `10`–`600` |\n" +
  "| `breakFrequencyVariance` | `30` | `0`–`100` (%) |\n" +
  "| `breakMinSeconds` | `3` | `3`–`60` |\n" +
  "| `breakMaxSeconds` | `15` | `breakMinSeconds`–`90` |\n" +
  "\n" +
  "Out-of-range values are clamped at `start()` time, not on assignment.\n" +
  "\n" +
  "### Rules of use\n" +
  "\n" +
  "1. **`await start()`.** It resolves on natural completion. Do not poll `status()` in a loop.\n" +
  "2. **Snapshot the text into `config.text` BEFORE calling `start()`.** Mutations after `start()` do not affect the in-flight run.\n" +
  "3. **Make sure you are on the tab with the text box you want to type into** — a Google Doc, a Canvas assignment, the Packback editor, or any textarea or contenteditable field. With API mode on, `_clankwriter` is exposed on whatever page you are viewing; use your JavaScript execution tool to read `location.href` if you need to confirm the page.\n" +
  "4. **Check that `window._clankwriter` exists.** If it's `undefined`, the user has not enabled API mode in the extension. Surface this to the user: *\"Open the Clankwriter extension and enable API mode.\"*\n" +
  "5. **Ensure the cursor is inside the text box** before calling `start()`. If the cursor is lost mid-run, `start()` rejects — on Google Docs with `\"The Google Docs cursor was lost. Click back into the document and retry.\"`, and on other fields with a similar \"click back into it\" message — surface it to the user verbatim.\n" +
  "6. **Handle `\"cancelled\"`** specifically: it means the user pressed Stop, or another `start()` call superseded yours, or API mode was toggled off. This is a *user action*, not an error — handle it gracefully (don't retry). After a stop, `status()` may show `resumable: true` — the user can resume from the extension UI.\n" +
  "7. **Handle `\"Clankwriter API mode was disabled.\"`** by stopping further work; the user explicitly opted out.\n" +
  "8. **Never call `_clankwriter.test()`** unless the user is debugging which input strategies the editor is currently accepting. On Google Docs it writes diagnostic markers `AAA`–`HHH` into the document; on other fields it writes a single probe marker.\n" +
  "9. **Microsoft Word Online is not supported via the console API.** The Word Online editor runs inside a cross-origin iframe that the API bridge cannot reach. If the user needs to type into Word Online, tell them to use the Clankwriter extension directly instead.";

export const EXAMPLE_PROMPT =
  "/clankwriter\nUse clankwriter to type 2 sentences about what GDP is in the Part A Response box, then type 2 sentences about what checking accounts are in the Part B response box. Make sure to verify you click the cursor inside the Part B response box after Part A is done.";
