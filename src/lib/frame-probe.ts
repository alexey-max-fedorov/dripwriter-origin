/**
 * Finds the frame the popup should talk to by asking every frame directly.
 *
 * Focus state lives in the frames themselves, never in the service worker: MV3
 * kills an idle worker after ~30s, which used to erase the record of the text box
 * the user had clicked into (#119). Asking on demand also reveals frames with no
 * content script at all — tabs opened before the extension was installed or
 * updated — so the script can be attached instead of telling the user to reload.
 */

import { type FrameCandidate, type FrameReport, selectTargetFrame } from "./frame-select.ts";

declare global {
  /** Set by the content script; shared with functions run via chrome.scripting. */
  // eslint-disable-next-line no-var
  var __clankwriterFrame: { report(): FrameReport } | undefined;
}

type ProbeResult = { frameId: number; report: FrameReport | null };

/** Rejects when the page is off-limits to extensions (chrome://, web stores). */
export async function findTargetFrame(
  tabId: number,
  preferRunning = false
): Promise<number | null> {
  let probes = await probeFrames(tabId);
  const unattached = probes.filter((probe) => !probe.report).map((probe) => probe.frameId);

  if (unattached.length) {
    await attachContentScript(tabId, unattached);
    probes = await probeFrames(tabId);
  }

  const candidates = probes.flatMap(({ frameId, report }): FrameCandidate[] =>
    report ? [{ frameId, ...report }] : []
  );
  return selectTargetFrame(candidates, preferRunning);
}

async function probeFrames(tabId: number): Promise<ProbeResult[]> {
  const results = await chrome.scripting.executeScript({
    target: { tabId, allFrames: true },
    // A frame that never finishes loading must not stall Start.
    injectImmediately: true,
    func: () => globalThis.__clankwriterFrame?.report() ?? null
  });
  return results.map(({ frameId, result }) => ({ frameId, report: result ?? null }));
}

async function attachContentScript(tabId: number, frameIds: number[]): Promise<void> {
  const files = chrome.runtime.getManifest().content_scripts?.flatMap((script) => script.js ?? []);
  if (!files?.length) return;

  // One call per frame: a frame that vanished mid-flight only fails its own.
  await Promise.allSettled(
    frameIds.map((frameId) =>
      chrome.scripting.executeScript({
        target: { tabId, frameIds: [frameId] },
        injectImmediately: true,
        files
      })
    )
  );
}
