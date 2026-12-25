/** DOM helpers shared by the harnesses. */

import { waitForChange } from "../insertion.ts";

/**
 * Timer-based rather than requestAnimationFrame-based: rAF does not fire in a
 * backgrounded tab, where Clankwriter is expected to keep typing.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/** Runs a speculative edit, then resolves true only if `read()` provably changed. */
export async function applyVerified(
  apply: () => void,
  read: () => string,
  timeoutMs: number
): Promise<boolean> {
  const before = read();

  try {
    apply();
  } catch {
    return false;
  }

  return waitForChange({ read, before, timeoutMs, now: () => performance.now(), sleep });
}

export function tryExec(doc: Document, command: string, value?: string): boolean {
  try {
    return doc.execCommand(command, false, value);
  } catch {
    return false;
  }
}

/** Dispatches one half of a legacy keyCode-style key press. */
export function dispatchKey(
  element: HTMLElement,
  type: "keydown" | "keyup",
  key: "Backspace" | "Enter"
) {
  const keyCode = key === "Enter" ? 13 : 8;
  element.dispatchEvent(
    new KeyboardEvent(type, { key, code: key, keyCode, which: keyCode, bubbles: true })
  );
}

/** `document.activeElement`, followed through open shadow roots to the real element. */
export function deepActiveElement(doc: Document): Element | null {
  let active = doc.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active;
}

export function readEditableContent(el: HTMLElement): string {
  if ("value" in el && typeof (el as HTMLInputElement).value === "string") {
    return (el as HTMLInputElement).value;
  }
  return el.textContent ?? "";
}

/**
 * Content plus block structure. A line break in a contenteditable usually splits
 * a block without changing its text, so text alone would read as "rejected".
 */
export function readEditableState(el: HTMLElement): string {
  return `${el.querySelectorAll("br,p,div,li").length}|${readEditableContent(el)}`;
}

/**
 * The element's content up to the caret, or all of it when the caret can't be
 * located (some input types hide it; shadow roots keep their own selection).
 */
export function readBeforeCaret(el: HTMLElement): string {
  const content = readEditableContent(el);

  if ("selectionStart" in el) {
    const start = (el as HTMLInputElement).selectionStart;
    return start === null ? content : content.slice(0, start);
  }

  const selection = el.ownerDocument.getSelection();
  if (!selection?.focusNode || !el.contains(selection.focusNode)) {
    return content;
  }

  const range = el.ownerDocument.createRange();
  range.setStart(el, 0);
  range.setEnd(selection.focusNode, selection.focusOffset);
  return range.toString();
}
