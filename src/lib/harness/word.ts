/**
 * Word on the web harness.
 *
 * Word's editing surface is one contenteditable with a stable ID, and
 * `execCommand("insertText"/"delete")` reliably edits it. Two quirks matter:
 *
 *   - It holds only the paragraph being edited. Enter commits that paragraph to
 *     a separate rendered view and the element starts over on the next one.
 *   - Word applies Enter from the keydown event. `execCommand("insertParagraph")`
 *     (or inserting "\n") splits the DOM behind Word's back, and Word then
 *     reverts it and misplaces the caret.
 *   - Deleting a paragraph's only character destroys the placeholder Word keeps in
 *     it. Word re-renders shortly after and drops whatever was typed meanwhile, so
 *     mistakes are never made on a paragraph's first character.
 */

import type { MutationMethod } from "../insertion.ts";
import { endsWithTyped } from "../resume.ts";
import { applyVerified, dispatchKey, readBeforeCaret, tryExec } from "./dom.ts";
import type { EditableTarget, Harness, HarnessDeps } from "./types.ts";

type WordMethod = MutationMethod<EditableTarget>;

const EDITING_ELEMENT_ID = "WACViewPanel_EditingElement";

/** Regional servers prefix the host: usc-word-edit, euc-word-edit, … */
const WORD_HOST = /^(?:[a-z0-9-]+-)?word-edit\.officeapps\.live\.com$/;

const EDIT_TIMEOUT_MS = 250;
/** Enter re-renders the page, which takes Word longer than a plain edit. */
const ENTER_TIMEOUT_MS = 1500;

const INSERT: WordMethod = {
  label: "execCommand",
  apply: ({ doc }, text) => void tryExec(doc, "insertText", text)
};

const ENTER: WordMethod = {
  label: "enter-key",
  apply: ({ element }) => {
    dispatchKey(element, "keydown", "Enter");
    dispatchKey(element, "keyup", "Enter");
  }
};

const DELETE: WordMethod = {
  label: "execCommand-delete",
  apply: ({ doc }) => void tryExec(doc, "delete")
};

export function isWordOnlineHost(hostname: string): boolean {
  return WORD_HOST.test(hostname);
}

/**
 * Checks for the editor itself as well as the host. Missing a Word host is costly:
 * the default harness types by pasting, and Word's smart paste puts a space
 * between every pasted letter (#136).
 */
export function isWordOnlineDocument(): boolean {
  return isWordOnlineHost(location.hostname) || findEditingElement() !== null;
}

export class WordHarness implements Harness {
  readonly id = "word-online";
  readonly allowsMistakeAtLineStart = false;
  private wrote = false;
  private deps: HarnessDeps;

  constructor(deps: HarnessDeps = {}) {
    this.deps = deps;
  }

  hasTarget(): boolean {
    return findEditingElement() !== null;
  }

  ensureTarget(): EditableTarget {
    const element = findEditingElement();
    if (!element) {
      throw new Error(
        "The Word Online editor could not be found. Click into the document and retry."
      );
    }
    element.focus({ preventScroll: true });
    return { doc: element.ownerDocument, element };
  }

  async insert(text: string): Promise<number> {
    const isNewline = text === "\n";
    const landed = await this.mutate(
      isNewline ? ENTER : INSERT,
      text,
      isNewline ? ENTER_TIMEOUT_MS : EDIT_TIMEOUT_MS
    );

    if (!landed) {
      throw new Error(
        this.wrote
          ? "Word Online stopped accepting text mid-run. Click back into the document and press Start again."
          : "Dripwriter Origin can't type into this document — Word Online rejected every input method."
      );
    }

    if (!this.wrote) {
      this.wrote = true;
      this.deps.onFirstWrite?.();
    }

    return 0;
  }

  async delete(count: number): Promise<number> {
    let deleted = 0;

    while (deleted < count && !this.deps.isCancelled?.()) {
      if (!(await this.mutate(DELETE, "", EDIT_TIMEOUT_MS))) {
        throw new Error("Word Online stopped accepting edits while correcting a typo.");
      }
      deleted += 1;
      await this.deps.betweenDeletes?.();
    }

    return deleted;
  }

  /** Only the current paragraph is readable, so only its share can be checked. */
  holdsTyped(typed: string): boolean {
    const paragraph = typed.slice(typed.lastIndexOf("\n") + 1);
    return endsWithTyped(readBeforeCaret(this.ensureTarget().element), paragraph);
  }

  private mutate(method: WordMethod, text: string, timeoutMs: number): Promise<boolean> {
    const target = this.ensureTarget();
    return applyVerified(() => method.apply(target, text), readEditingState, timeoutMs);
  }
}

/**
 * Paragraph identity plus its text. Enter on a blank line leaves the text looking
 * exactly the same, so text alone can't prove the caret moved on.
 */
function readEditingState(): string {
  const element = findEditingElement();
  const ids = Array.from(element?.querySelectorAll("[paraid]") ?? [], (paragraph) =>
    paragraph.getAttribute("paraid")
  );
  return `${ids.join(",")}|${element?.textContent ?? ""}`;
}

function findEditingElement(): HTMLElement | null {
  return document.getElementById(EDITING_ELEMENT_ID);
}
