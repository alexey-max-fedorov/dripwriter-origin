/**
 * Default harness — types into any standard editable surface: <textarea>,
 * <input>, or [contenteditable] (rich editors like TinyMCE, Quill, ProseMirror,
 * and the cross-origin Packback editor when this content script is injected
 * inside its frame).
 *
 * Unlike Google Docs, standard editables reflect edits in the DOM, so
 * verification is a plain content read — no caret-signature acrobatics. The same
 * verified-cascade primitives from lib/insertion.ts are reused with a DOM read
 * in place of the caret read.
 */

import { cascadeUntilVerified, type MutationMethod } from "../insertion.ts";
import { endsWithTyped } from "../resume.ts";
import {
  applyVerified,
  deepActiveElement,
  dispatchKey,
  readBeforeCaret,
  readEditableState,
  tryExec
} from "./dom.ts";
import type { EditableTarget, Harness, HarnessDeps } from "./types.ts";

type DefaultMethod = MutationMethod<EditableTarget>;

/** Insertion methods, most- to least-likely to be honoured; each is verified. */
const INSERT_METHODS: DefaultMethod[] = [
  { label: "beforeinput", apply: (t, text) => void dispatchInsert(t.element, text) },
  { label: "paste", apply: (t, text) => void dispatchPaste(t.element, text) },
  { label: "setRangeText", apply: (t, text) => void insertViaValue(t.element, text) },
  { label: "execCommand", apply: (t, text) => void tryExec(t.doc, "insertText", text) }
];

const DELETE_METHODS: DefaultMethod[] = [
  { label: "backspace", apply: (t) => void dispatchBackspace(t.element) },
  { label: "execCommand-delete", apply: (t) => void tryExec(t.doc, "delete") }
];

export class DefaultHarness implements Harness {
  readonly id = "default";
  readonly allowsMistakeAtLineStart = true;
  private textMethod?: DefaultMethod;
  private deleteMethod?: DefaultMethod;
  private wrote = false;
  private deps: HarnessDeps;

  constructor(deps: HarnessDeps = {}) {
    this.deps = deps;
  }

  hasTarget(): boolean {
    return findEditable() !== null;
  }

  ensureTarget(): EditableTarget {
    const el = findEditable();
    if (!el) {
      throw new Error("Click into a text box first, then press Start.");
    }
    el.focus({ preventScroll: true });
    return { doc: el.ownerDocument, element: el };
  }

  async insert(text: string): Promise<number> {
    const target = this.ensureTarget();

    const winner = await cascadeUntilVerified({
      methods: INSERT_METHODS,
      locked: this.textMethod,
      target,
      text,
      attempt
    });

    if (!winner) {
      throw new Error(
        this.wrote
          ? "This text box stopped accepting text mid-run. Click back into it and press Start again."
          : "Dripwriter Origin can't type into this text box — it rejected every input method."
      );
    }

    this.textMethod = winner;

    if (!this.wrote) {
      this.wrote = true;
      this.deps.onFirstWrite?.();
    }

    // Standard fields accept lone whitespace, so nothing rides along.
    return 0;
  }

  /**
   * Deletes backward one verified character at a time, up to `count`, and
   * returns how many characters were PROVEN deleted. Deletion bails out (and
   * stops early) once the run's cancellation signal fires, so the caller can
   * still account for what actually happened.
   */
  async delete(count: number): Promise<number> {
    let deleted = 0;

    for (let index = 0; index < count; index += 1) {
      if (this.deps.isCancelled?.()) {
        return deleted;
      }

      const target = this.ensureTarget();

      const winner = await cascadeUntilVerified({
        methods: DELETE_METHODS,
        locked: this.deleteMethod,
        target,
        text: "",
        attempt
      });

      if (!winner) {
        throw new Error("This text box stopped accepting edits while correcting a typo.");
      }

      this.deleteMethod = winner;
      deleted += 1;
      await this.deps.betweenDeletes?.();
    }

    return deleted;
  }

  holdsTyped(typed: string): boolean {
    return endsWithTyped(readBeforeCaret(this.ensureTarget().element), typed);
  }
}

function attempt(method: DefaultMethod, target: EditableTarget, text: string): Promise<boolean> {
  return applyVerified(
    () => method.apply(target, text),
    () => readEditableState(target.element),
    250
  );
}

/** Last editable focused in THIS frame, else the active element if it's editable. */
let lastEditable: HTMLElement | null = null;

if (typeof document !== "undefined") {
  document.addEventListener(
    "focusin",
    (event) => {
      // The composed path sees through shadow roots; event.target stops at the host.
      const target = event.composedPath()[0];
      if (target instanceof HTMLElement && isEditable(target)) {
        lastEditable = target;
      }
    },
    true
  );
}

function findEditable(): HTMLElement | null {
  const active = deepActiveElement(document);
  if (active instanceof HTMLElement && isEditable(active)) {
    return active;
  }
  return lastEditable && lastEditable.isConnected ? lastEditable : null;
}

const TEXT_INPUT_TYPES = ["text", "search", "url", "email", "tel", "password", ""];

function isEditable(el: HTMLElement): boolean {
  if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
    const field = el as HTMLInputElement | HTMLTextAreaElement;
    const acceptsText = el.tagName === "TEXTAREA" || TEXT_INPUT_TYPES.includes(field.type);
    return acceptsText && !field.readOnly && !field.disabled;
  }
  return el.isContentEditable;
}

function dispatchInsert(el: HTMLElement, text: string) {
  el.focus({ preventScroll: true });
  el.dispatchEvent(
    new InputEvent("beforeinput", { bubbles: true, cancelable: true, data: text, inputType: "insertText" })
  );
  el.dispatchEvent(new InputEvent("input", { bubbles: true, data: text, inputType: "insertText" }));
}

function dispatchPaste(el: HTMLElement, text: string) {
  el.focus({ preventScroll: true });
  const data = new DataTransfer();
  data.setData("text/plain", text);
  el.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: data }));
}

function insertViaValue(el: HTMLElement, text: string) {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? start;
    el.setRangeText(text, start, end, "end");
    el.dispatchEvent(new InputEvent("input", { bubbles: true, data: text, inputType: "insertText" }));
  }
}

function dispatchBackspace(el: HTMLElement) {
  el.focus({ preventScroll: true });
  dispatchKey(el, "keydown", "Backspace");
  el.dispatchEvent(
    new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "deleteContentBackward" })
  );
  el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "deleteContentBackward" }));

  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const end = el.selectionStart ?? el.value.length;
    if (end > 0) {
      el.setRangeText("", end - 1, end, "end");
      el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "deleteContentBackward" }));
    }
  }

  dispatchKey(el, "keyup", "Backspace");
}
