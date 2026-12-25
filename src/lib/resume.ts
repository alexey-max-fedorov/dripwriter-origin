import type { ClankwriterSettings } from "../types";

/** Resume positions are counted against LF-normalized text. */
export function normalizeResumeText(text: string): string {
  return text.replace(/\r\n/g, "\n");
}

/**
 * The saved cursor is valid only while the text is the same text.
 * Typing knobs (WPM, breaks, typos, …) are not part of that identity.
 */
export function isResumeTextCompatible(payloadText: string, savedText: string): boolean {
  return normalizeResumeText(payloadText) === normalizeResumeText(savedText);
}

export type ResumePayload = { text: string } & Partial<ClankwriterSettings>;

/**
 * Knobs come from the popup when it sends them, so a settings change after
 * Stop takes effect on Resume. The saved text always wins — a newline
 * difference must not shift the resume index. With no payload, the saved
 * run's own settings continue unchanged.
 */
export function settingsForResume(
  saved: ClankwriterSettings,
  payload: ResumePayload | undefined
): ClankwriterSettings {
  return {
    ...saved,
    ...(payload ?? {}),
    text: normalizeResumeText(saved.text)
  };
}

/**
 * True when the editor's content before the caret still ends with what a stopped
 * run typed. Whitespace is ignored: rich editors render it as non-breaking spaces,
 * padding runs, and block boundaries that never appear as "\n" in the DOM.
 * Quotes are folded because editors such as Word curl them while you type.
 */
export function endsWithTyped(beforeCaret: string, typed: string): boolean {
  return comparable(beforeCaret).endsWith(comparable(typed));
}

function comparable(text: string): string {
  return text
    .replace(/[\s\u200b\ufeff]+/g, "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"');
}
