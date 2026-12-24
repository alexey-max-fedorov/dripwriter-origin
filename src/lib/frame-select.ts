/**
 * Pure frame-selection logic for the popup.
 *
 * With `all_frames` injection a tab has many content-script instances (top
 * document + every iframe). Each reports when its editable was last focused;
 * the most recently focused frame receives typing commands.
 */

/** What one frame's content script says about itself. */
export interface FrameReport {
  /**
   * When this frame's editable was last focused. `FOCUSED_BEFORE_ATTACH` when it
   * was already focused before the content script loaded; null with no editable.
   */
  focusedAt: number | null;
  /** True while a typing run is active in this frame. */
  running: boolean;
}

export interface FrameCandidate extends FrameReport {
  frameId: number;
}

/** Older than any real timestamp, so a focus we actually observed always wins. */
export const FOCUSED_BEFORE_ATTACH = 1;

/**
 * @param preferRunning route to a frame that is mid-run even if another editable
 *   was focused since — Stop and status polls must reach the run itself.
 */
export function selectTargetFrame(
  candidates: readonly FrameCandidate[],
  preferRunning = false
): number | null {
  if (preferRunning) {
    const running = candidates.find((candidate) => candidate.running);
    if (running) return running.frameId;
  }

  let best: { frameId: number; focusedAt: number } | null = null;
  for (const { frameId, focusedAt } of candidates) {
    if (focusedAt !== null && (!best || focusedAt > best.focusedAt)) {
      best = { frameId, focusedAt };
    }
  }
  return best?.frameId ?? null;
}
