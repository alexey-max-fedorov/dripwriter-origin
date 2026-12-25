import type { PlasmoCSConfig } from "plasmo";

// Plasmo's type is an Omit over a union, which drops this valid manifest key.
export const config: PlasmoCSConfig & { match_about_blank: true } = {
  matches: ["<all_urls>"],
  all_frames: true,
  // Rich editors such as TinyMCE edit inside a src-less about:blank iframe.
  match_about_blank: true,
  run_at: "document_idle"
};

import {
  API_MODE_STORAGE_KEY,
  BRIDGE_CONTROL_SOURCE,
  BRIDGE_REQUEST_SOURCE,
  BRIDGE_RESPONSE_SOURCE,
  type BridgeControl,
  type BridgeRequest,
  type BridgeResponse,
  type ClankwriterMessage,
  type ClankwriterResponse,
  type ClankwriterSettings,
  type TypingStatus
} from "./types";
import { VERSION } from "~/lib/version";
import { isResumeTextCompatible, normalizeResumeText, settingsForResume } from "~/lib/resume";
import { selectHarness } from "~/lib/harness/registry";
import { DIAGNOSTIC_METHODS, isDocsKeystrokeFrame } from "~/lib/harness/docs";
import type { Harness } from "~/lib/harness/types";
import {
  characterAt,
  charDelay,
  computeBreakThreshold,
  getNearbyTypo,
  isBreakPoint,
  isLineStart,
  isWordStart,
  pickDetourWord,
  randomBetween,
  shouldMistype
} from "~/lib/cadence";
import { FOCUSED_BEFORE_ATTACH, type FrameReport } from "~/lib/frame-select";
import { normalizeSettings } from "~/lib/settings";
import { readStored } from "~/lib/storage";

interface RunState {
  cancelled: boolean;
  activeTypingMs: number;
  nextBreakThresholdMs?: number;
  onSettled?: (result: { ok: boolean; error?: string }) => void;
  /**
   * True only when a newer run took over (Start/Resume/diagnostics), as opposed
   * to a plain Stop: a superseded run winding down must not resurrect stale
   * state or overwrite its successor's status.
   */
  superseded?: boolean;
  /**
   * Resolved when the run's async body fully exits, so stopTyping can await the
   * unwind — in-flight verified insertion included — before reporting status.
   */
  haltPromise: Promise<void>;
  /**
   * Temporary characters this run inserted but has not deleted yet: a typo
   * awaiting correction or a false-start word mid-detour. They sit AFTER the
   * committed prefix, so Stop must save them for Resume to delete first.
   */
  strayChars: number;
  /** Resolves any pending wait() timer immediately so stopTyping doesn't block. */
  cancelWait?: () => void;
}

/**
 * Everything needed to continue a stopped run at its last verified position.
 * Lives only in the content script's memory: a resume point belongs to one page
 * and one caret, so navigation or extension reload invalidates it by dropping
 * this module entirely — no storage persistence.
 */
interface ResumeState {
  /**
   * Settings captured at Stop. `text` is the resume-position identity.
   * Typing knobs are only a fallback for a resume that arrives without a
   * payload — the popup's current knobs replace them when present.
   */
  settings: ClankwriterSettings;
  /**
   * Number of verified characters committed before the stop: every loop index
   * below this provably landed (insertion is verified before the index moves).
   */
  nextIndex: number;
  /** Temporary typo/detour characters a cancelled correction left behind. */
  strayChars: number;
  /** Harness id at capture time; Resume refuses to continue under another. */
  harnessId: string;
}

let activeRun: RunState | null = null;
let resumeState: ResumeState | null = null;
let releaseLock: (() => void) | null = null;
let apiModeEnabled = false;
let currentStatus: TypingStatus = {
  running: false,
  detail: "Idle. Click where you want the text to start, then press Start."
};

const CLANKWRITER_MESSAGE_TYPES = new Set([
  "GET_STATUS",
  "STOP_TYPING",
  "RESUME_TYPING",
  "RUN_DIAGNOSTICS",
  "START_TYPING"
]);

function isClankwriterMessage(message: unknown): message is ClankwriterMessage {
  if (!message || typeof message !== "object" || !("type" in message)) {
    return false;
  }
  const type = (message as { type: unknown }).type;
  return typeof type === "string" && CLANKWRITER_MESSAGE_TYPES.has(type);
}

/** When this frame's editable was last focused; null until one has been. */
let focusedAt: number | null = null;

function hasTarget(): boolean {
  return !isDocsKeystrokeFrame() && selectHarness().hasTarget();
}

/** Answers the popup's probe (lib/frame-probe.ts), which picks the frame to type in. */
function reportFrame(): FrameReport {
  return {
    focusedAt: hasTarget() ? (focusedAt ?? FOCUSED_BEFORE_ATTACH) : null,
    running: activeRun !== null
  };
}

function noteFocus() {
  if (hasTarget()) focusedAt = Date.now();
}

/**
 * Wires this frame up. The popup also injects this script into frames that lack
 * it, which can overlap with the manifest's own injection, so it runs only once.
 */
function attach() {
  globalThis.__clankwriterFrame = { report: reportFrame };

  document.addEventListener("focusin", noteFocus, true);
  // Docs paints to <canvas>: a click into the document establishes the target
  // without a focusin on a normal editable.
  document.addEventListener("click", noteFocus, true);

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!isClankwriterMessage(message)) return;

    void handleMessage(message)
      .then(sendResponse)
      .catch((error: unknown) => {
        const detail = error instanceof Error ? error.message : "Typing failed.";
        sendResponse({ ok: false, status: getStatus(), error: detail });
      });
    return true;
  });

  window.addEventListener("message", (event) => {
    if (event.source !== window || event.origin !== window.origin) return;

    const data = event.data;
    if (!data || typeof data !== "object" || data.source !== BRIDGE_REQUEST_SOURCE) return;

    // The page can post this message itself; the user's toggle is what permits it.
    if (apiModeEnabled) void dispatchBridgeRequest(data as BridgeRequest);
  });

  void readStored(API_MODE_STORAGE_KEY, false).then((enabled) => {
    applyApiMode(enabled);
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    const change = area === "local" ? changes[API_MODE_STORAGE_KEY] : undefined;
    if (change) applyApiMode(Boolean(change.newValue));
  });
}

if (!globalThis.__clankwriterFrame) attach();

async function handleMessage(message: ClankwriterMessage): Promise<ClankwriterResponse> {
  switch (message?.type) {
    case "GET_STATUS":
      return { ok: true, status: getStatus() };

    case "STOP_TYPING": {
      // Awaited so the run's unwind (which captures the resumable state after any
      // in-flight insert settles) has finished and the status is final.
      const result = await stopTyping();
      return { ok: result.ok, status: result.status };
    }

    case "RESUME_TYPING": {
      const result = resumeTyping(message.payload);
      return { ok: result.ok, status: result.status, error: result.error };
    }

    case "RUN_DIAGNOSTICS": {
      const result = runDiagnostics();
      return { ok: result.ok, status: result.status };
    }

    case "START_TYPING": {
      if (!message.payload || typeof message.payload.text !== "string") {
        return { ok: false, status: getStatus(), error: "Missing settings." };
      }
      const result = startTyping(message.payload);
      return { ok: result.ok, status: result.status, error: result.error };
    }

    default:
      return { ok: false, status: getStatus(), error: "Unknown message." };
  }
}

function startTyping(
  settings: ClankwriterSettings,
  onSettled?: (result: { ok: boolean; error?: string }) => void
): { ok: boolean; status: TypingStatus; error?: string } {
  if (!settings.text.trim()) {
    setStatus(false, "Add some text first.");
    onSettled?.({ ok: false, error: currentStatus.detail });
    return { ok: false, status: currentStatus, error: currentStatus.detail };
  }

  // A deliberate Start discards any resumable progress from before.
  resumeState = null;
  stopRun("Restarting...", true);

  const { run, resolveHalt } = createRun(onSettled);

  activeRun = run;
  acquireWakeLock();
  setStatus(true, "Starting to type in 3...");

  void runClankwriter(run, normalizeSettings(settings))
    .finally(() => resolveHalt())
    .catch(() => {});

  return { ok: true, status: currentStatus };
}

/**
 * Continues a stopped run from its saved position. Deliberately popup-only: the
 * console bridge's public contract (start/stop/test/status) is unchanged, and
 * an API consumer that wants the rest typed can simply call start() again.
 */
function resumeTyping(
  payload: ({ text: string } & Partial<ClankwriterSettings>) | undefined
): { ok: boolean; status: TypingStatus; error?: string } {
  if (activeRun) {
    setStatus(true, "Clankwriter is already typing.");
    return { ok: false, status: currentStatus, error: currentStatus.detail };
  }

  const saved = resumeState;
  if (!saved) {
    const detail = "Nothing to resume. Press Start to begin a new run.";
    setStatus(false, detail);
    return { ok: false, status: currentStatus, error: detail };
  }

  // Only the text identifies the saved cursor. Typing knobs can change after
  // Stop; the resumed run picks up whatever the popup shows now.
  if (payload && !isResumeTextCompatible(payload.text, saved.settings.text)) {
    resumeState = null;
    const detail = "The text changed since the run was stopped. Press Start to retype it.";
    setStatus(false, detail);
    return { ok: false, status: currentStatus, error: detail };
  }

  const liveSettings = normalizeSettings(settingsForResume(saved.settings, payload));

  const { run, resolveHalt } = createRun();

  activeRun = run;
  acquireWakeLock();
  setStatus(true, "Starting to type in 3...");

  void runClankwriter(run, liveSettings, saved)
    .finally(() => resolveHalt())
    .catch(() => {});

  return { ok: true, status: currentStatus };
}

function createRun(
  onSettled?: (result: { ok: boolean; error?: string }) => void
): { run: RunState; resolveHalt: () => void } {
  let resolveHalt!: () => void;
  const haltPromise = new Promise<void>((resolve) => {
    resolveHalt = resolve;
  });

  return {
    run: { cancelled: false, activeTypingMs: 0, strayChars: 0, haltPromise, onSettled },
    resolveHalt
  };
}

async function stopTyping(): Promise<{ ok: boolean; status: TypingStatus }> {
  const run = activeRun;

  // Nothing to stop: report the live status as-is instead of clobbering a
  // resumable/completed status with a bare "Stopped." (double-Stop race).
  if (!run) {
    return { ok: true, status: currentStatus };
  }

  stopRun("Stopped.");

  // The run may still be finishing a verified insert right now; wait for it to
  // unwind so the reported status (and any saved resume state) is final.
  await run.haltPromise;

  return { ok: true, status: currentStatus };
}

function runDiagnostics(
  onSettled?: (result: { ok: boolean; error?: string }) => void
): { ok: boolean; status: TypingStatus } {
  // Diagnostics move the caret and (on Docs) leave marker text behind, which
  // would corrupt a saved position — so they invalidate it.
  resumeState = null;
  stopRun("Restarting diagnostics...", true);

  const { run, resolveHalt } = createRun(onSettled);

  activeRun = run;
  acquireWakeLock();
  setStatus(true, "Running typing diagnostics in 3...");

  void runTypingDiagnostics(run)
    .finally(() => resolveHalt())
    .catch(() => {});

  return { ok: true, status: currentStatus };
}

function getStatus(): TypingStatus {
  return currentStatus;
}

// `resumable` is intentionally excluded — only finalizeHaltedRun sets it directly.
function setStatus(running: boolean, detail: string, failed = false) {
  currentStatus = { running, detail, failed };
}

function statusForHarness(id: string): string {
  if (id === "docs") return "Checking Google Docs...";
  if (id === "word-online") return "Checking Word Online...";
  return "Checking editor...";
}

/**
 * Holding a Web Lock keeps the browser from freezing a backgrounded tab mid-run.
 * It is shared so that runs in several tabs don't queue behind each other, and
 * optional because the API doesn't exist on plain http:// pages.
 */
function acquireWakeLock() {
  const released = new Promise<void>((resolve) => { releaseLock = resolve; });
  void navigator.locks?.request("clankwriter-active", { mode: "shared" }, () => released);
}

function releaseWakeLock() {
  releaseLock?.();
  releaseLock = null;
}

function stopRun(detail?: string, supersede = false) {
  if (activeRun) {
    activeRun.cancelled = true;
    activeRun.superseded = supersede;
    activeRun.cancelWait?.();
    activeRun = null;
    releaseWakeLock();
  }

  if (detail) {
    setStatus(false, detail);
  }
}

async function runClankwriter(
  run: RunState,
  settings: ClankwriterSettings,
  resume: ResumeState | null = null
) {
  // First position NOT yet provably committed. Everything the loop verifies
  // moves it forward, so every exit path — including a failure thrown out of an
  // in-flight mutation — can snapshot a consistent resume point.
  let haltPoint = resume ? resume.nextIndex : 0;
  let harnessId = resume ? resume.harnessId : "default";

  // A resumed run inherits the saved run's un-corrected strays: they are still
  // sitting in the editor until prepareResume deletes them, so a Stop that
  // lands before or during cleanup must carry them into the new saved state.
  if (resume) {
    run.strayChars = resume.strayChars;
  }

  try {
    await runCountdown(run);

    if (run.cancelled || activeRun !== run) {
      // Routed through finalize so a resumed run stopped during the countdown
      // keeps its saved point (and strays) alive instead of losing them.
      await finalizeHaltedRun(run, settings, resume, harnessId, haltPoint);
      return;
    }

    const harness = selectHarness({
      onFirstWrite: () => setStatus(true, "Typing..."),
      isCancelled: () => run.cancelled || activeRun !== run,
      betweenDeletes: () => wait(run, randomBetween(35, 85), true)
    });
    harnessId = harness.id;

    // Stays "Checking..." until a character is PROVEN to have landed, so a
    // document that rejects our input never shows a fake progress percentage.
    setStatus(true, statusForHarness(harness.id));

    const text = normalizeResumeText(settings.text);

    if (resume) {
      await prepareResume(run, harness, text, resume);
      if (run.cancelled || activeRun !== run) {
        await finalizeHaltedRun(run, settings, resume, harnessId, haltPoint);
        return;
      }
    }

    let stopIndex: number | null = null;

    for (let index = resume ? resume.nextIndex : 0; index < text.length; index += 1) {
      if (run.cancelled || activeRun !== run) {
        stopIndex = index;
        break;
      }

      const char = characterAt(text, index);

      if (shouldTakeBreak(run, settings, text, index)) {
        await takeBreak(run, settings);
      }

      const mayErr = harness.allowsMistakeAtLineStart || !isLineStart(text, index);

      if (mayErr && isWordStart(text, index) && Math.random() < settings.detourRate / 100) {
        const detourWord = pickDetourWord(text, index);

        if (detourWord) {
          setStatus(true, `Typing... then deleting "${detourWord}"`);
          // typeLiteral accounts for every temporary char it inserts.
          await typeLiteral(run, harness, detourWord, settings);
          await wait(run, randomBetween(180, 320), true);
          const deleted = await harness.delete(detourWord.length);
          run.strayChars = Math.max(0, run.strayChars - deleted);
          await wait(run, randomBetween(80, 160), true);
          setStatus(true, "Typing...");
        }
      }

      if (run.cancelled || activeRun !== run) {
        stopIndex = index;
        break;
      }

      if (mayErr && shouldMistype(char, settings)) {
        const typo = getNearbyTypo(char);

        if (typo) {
          await harness.insert(typo);
          run.strayChars += 1;
          await wait(run, charDelay(typo, settings) * 0.8, true);
          const deleted = await harness.delete(1);
          run.strayChars = Math.max(0, run.strayChars - deleted);
          await wait(run, charDelay(char, settings) * 0.45, true);
        }
      }

      if (run.cancelled || activeRun !== run) {
        stopIndex = index;
        break;
      }

      const consumed = await harness.insert(char, text.slice(index + char.length));
      await wait(run, charDelay(char, settings), true);

      // On builds that reject lone whitespace it was pasted together with the
      // following character(s), which already landed — skip them.
      index += char.length - 1 + consumed;

      // The insert (plus any paired followers) is verified, so everything
      // through `index` is committed and the resume point moves past it.
      haltPoint = index + 1;

      if (index > 0 && index % 5 === 0) {
        const progress = Math.round((index / text.length) * 100);
        setStatus(true, `Typing... ${progress}%`);
      }
    }

    if (stopIndex !== null) {
      await finalizeHaltedRun(run, settings, resume, harnessId, stopIndex);
      return;
    }

    if (!run.cancelled && activeRun === run) {
      activeRun = null;
      releaseWakeLock();
      // Completion means nothing is left to continue — drop any stale point.
      resumeState = null;
      setStatus(false, "Finished typing.");
      run.onSettled?.({ ok: true });
    }
  } catch (error) {
    const cancelled = run.cancelled || activeRun !== run;

    if (cancelled) {
      // Stop or supersession raced a failing mutation; the loop index above is
      // still authoritative for what had verified before it.
      await finalizeHaltedRun(run, settings, resume, harnessId, haltPoint);
      return;
    }

    if (activeRun === run) {
      activeRun = null;
      releaseWakeLock();
    }

    // A failed run leaves the editor in an unverified state relative to any
    // saved point, so that point can no longer be trusted.
    resumeState = null;

    const detail = error instanceof Error ? error.message : "Typing failed.";
    setStatus(false, detail, true);
    run.onSettled?.({ ok: false, error: detail });
  }
}

/**
 * Finalizes a run that ended early: Stop, supersession, or a stop observed
 * while a correction was mid-flight.
 *
 * The snapshot is taken HERE — after the loop's in-flight verified insert has
 * resolved — never synchronously inside stopRun. An insertion that was already
 * running when Stop was pressed lands before its await returns, and the loop
 * index advances past it, so the saved position can never assume a write that
 * had not happened yet (and never misses one that did).
 */
async function finalizeHaltedRun(
  run: RunState,
  settings: ClankwriterSettings,
  resume: ResumeState | null,
  harnessId: string,
  nextIndex: number
): Promise<void> {
  // A superseded run (a newer Start/Resume/diagnostics took over) owns nothing:
  // its successor is live and already set the status it wants.
  if (run.superseded || (activeRun !== null && activeRun !== run)) {
    run.onSettled?.({ ok: false, error: "cancelled" });
    return;
  }

  activeRun = null;
  releaseWakeLock();

  if (nextIndex > 0) {
    resumeState = {
      settings: { ...settings, text: normalizeResumeText(settings.text) },
      nextIndex,
      strayChars: run.strayChars,
      harnessId
    };
    currentStatus = {
      running: false,
      detail: joinResumeDetail(nextIndex, run.strayChars),
      resumable: true
    };
  } else if (resume) {
    // A resumed run that gained nothing keeps the original stop point alive.
    currentStatus = { running: false, detail: "Stopped.", resumable: true };
  } else {
    setStatus(false, "Stopped.");
  }

  run.onSettled?.({ ok: false, error: "cancelled" });
}

function joinResumeDetail(nextIndex: number, strayChars: number): string {
  const typed =
    nextIndex === 1
      ? "1 character was typed"
      : `${nextIndex} characters were typed`;

  return strayChars > 0
    ? `Stopped. ${typed} — press Resume to continue (pending corrections will be cleaned up first).`
    : `Stopped. ${typed} — press Resume to continue.`;
}

/**
 * Re-establishes the world a stopped run left behind: deletes stray characters
 * a cancelled correction left behind, refuses when the text changed under us,
 * and verifies the saved position still matches the document before typing on.
 */
async function prepareResume(
  run: RunState,
  harness: Harness,
  text: string,
  resume: ResumeState
): Promise<void> {
  if (resume.harnessId !== harness.id) {
    throw new Error("The editor changed since the run was stopped. Press Start to retype it.");
  }

  if (resume.strayChars > 0) {
    setStatus(true, "Cleaning up after the stopped run...");
    const deleted = await harness.delete(resume.strayChars);
    // run.strayChars was seeded from the saved state, so after cleanup it holds
    // exactly the strays still present — finalize saves it if this cleanup
    // itself gets interrupted.
    run.strayChars = Math.max(0, run.strayChars - deleted);
  }

  if (!harness.holdsTyped(text.slice(0, resume.nextIndex))) {
    throw new Error("The text changed since the run was stopped. Press Start to retype it.");
  }

  // Resume verifies its first insert before counting any progress, so a stale
  // point against a modified editor fails here instead of corrupting the text.
  setStatus(true, `Resuming from character ${resume.nextIndex}...`);
}

async function runTypingDiagnostics(run: RunState) {
  const harness = selectHarness({ isCancelled: () => run.cancelled || activeRun !== run });

  // Off Google Docs there is no editor-build matrix to probe — a standard
  // editable either accepts our verified insert or it doesn't. Test it once.
  if (harness.id !== "docs") {
    await runGenericDiagnostics(run, harness);
    return;
  }

  try {
    await runCountdownWithPrefix(run, "Running typing diagnostics");

    for (const method of DIAGNOSTIC_METHODS) {
      if (run.cancelled || activeRun !== run) {
        run.onSettled?.({ ok: false, error: "cancelled" });
        return;
      }

      setStatus(true, `Testing ${method.label}: ${method.description}`);

      try {
        method.run();
      } catch {
        // Ignore per-method failures so the rest of the matrix still runs.
      }

      await wait(run, 900, false);
    }

    if (!run.cancelled && activeRun === run) {
      activeRun = null;
      releaseWakeLock();
      setStatus(false, "Diagnostics finished. Check which markers appeared in the doc.");
      run.onSettled?.({ ok: true });
    }
  } catch (error) {
    if (activeRun === run) {
      activeRun = null;
      releaseWakeLock();
    }

    const detail = error instanceof Error ? error.message : "Diagnostics failed.";
    setStatus(false, detail);
    run.onSettled?.({ ok: false, error: detail });
  }
}

async function runGenericDiagnostics(run: RunState, harness: Harness) {
  try {
    await runCountdownWithPrefix(run, "Testing this text box");

    if (run.cancelled || activeRun !== run) {
      run.onSettled?.({ ok: false, error: "cancelled" });
      return;
    }

    const marker = "Clankwriter test";

    for (const char of marker) {
      if (run.cancelled || activeRun !== run) {
        run.onSettled?.({ ok: false, error: "cancelled" });
        return;
      }
      await harness.insert(char);
      await wait(run, 55, false);
    }

    // Clean up the marker so the probe leaves the field as it found it.
    await harness.delete(marker.length);

    if (!run.cancelled && activeRun === run) {
      activeRun = null;
      releaseWakeLock();
      setStatus(false, "Test passed — this text box accepts Clankwriter input.");
      run.onSettled?.({ ok: true });
    }
  } catch (error) {
    if (activeRun === run) {
      activeRun = null;
      releaseWakeLock();
    }

    const detail = error instanceof Error ? error.message : "Test failed.";
    setStatus(false, detail, true);
    run.onSettled?.({ ok: false, error: detail });
  }
}

async function runCountdown(run: RunState) {
  await runCountdownWithPrefix(run, "Starting to type");
}

async function runCountdownWithPrefix(run: RunState, prefix: string) {
  for (const step of [3, 2, 1]) {
    if (run.cancelled || activeRun !== run) {
      return;
    }

    setStatus(true, `${prefix} in ${step}...`);
    await wait(run, 1000, false);
  }
}

function shouldTakeBreak(
  run: RunState,
  settings: ClankwriterSettings,
  text: string,
  index: number
) {
  if (run.nextBreakThresholdMs === undefined) {
    run.nextBreakThresholdMs = computeBreakThreshold(settings);
  }

  if (run.activeTypingMs < run.nextBreakThresholdMs) {
    return false;
  }

  return isBreakPoint(text, index);
}

async function takeBreak(run: RunState, settings: ClankwriterSettings) {
  const durationSeconds = randomBetween(settings.breakMinSeconds, settings.breakMaxSeconds);
  run.activeTypingMs = 0;
  run.nextBreakThresholdMs = computeBreakThreshold(settings);
  setStatus(true, `Taking a ${durationSeconds.toFixed(1)}s break...`);
  await wait(run, durationSeconds * 1000, false);
  setStatus(true, "Typing...");
}

async function typeLiteral(
  run: RunState,
  harness: Harness,
  text: string,
  settings: ClankwriterSettings
) {
  for (const char of text) {
    if (run.cancelled || activeRun !== run) {
      return;
    }

    await harness.insert(char);
    run.strayChars += 1;
    await wait(run, charDelay(char, settings), true);
  }
}

async function wait(run: RunState, ms: number, countsTowardTyping: boolean) {
  if (countsTowardTyping) {
    run.activeTypingMs += ms;
  }

  if (run.cancelled || activeRun !== run) {
    return;
  }

  await new Promise<void>((resolve) => {
    const timer = window.setTimeout(() => {
      run.cancelWait = undefined;
      resolve();
    }, ms);
    run.cancelWait = () => {
      window.clearTimeout(timer);
      run.cancelWait = undefined;
      resolve();
    };
  });
}

// ---- Bridge IPC (window._clankwriter) ----

async function dispatchBridgeRequest(request: BridgeRequest) {
  try {
    switch (request.method) {
      case "start": {
        const onSettled = (result: { ok: boolean; error?: string }) => {
          postToPage({
            source: BRIDGE_RESPONSE_SOURCE,
            id: request.id,
            ok: result.ok,
            error: result.error,
            status: currentStatus
          });
        };

        // startTyping invokes onSettled exactly once — synchronously on kickoff failure,
        // or asynchronously when runClankwriter exits. Nothing more to do here.
        startTyping(request.settings, onSettled);
        return;
      }
      case "stop": {
        // Awaited so the run's unwind (which captures the resumable state after
        // any in-flight insert settles) has finished before responding.
        const result = await stopTyping();
        postToPage({
          source: BRIDGE_RESPONSE_SOURCE,
          id: request.id,
          ok: result.ok,
          status: result.status
        });
        return;
      }
      case "test": {
        const onSettled = (result: { ok: boolean; error?: string }) => {
          postToPage({
            source: BRIDGE_RESPONSE_SOURCE,
            id: request.id,
            ok: result.ok,
            error: result.error,
            status: currentStatus
          });
        };
        runDiagnostics(onSettled);
        return;
      }
      case "status": {
        postToPage({
          source: BRIDGE_RESPONSE_SOURCE,
          id: request.id,
          ok: true,
          status: getStatus()
        });
        return;
      }
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Bridge request failed.";
    postToPage({
      source: BRIDGE_RESPONSE_SOURCE,
      id: request.id,
      ok: false,
      error: detail
    });
  }
}

// ---- API mode (enable/disable bridge from storage) ----

/** Opaque origins (file://, sandboxed frames) can't be named as a target. */
function postToPage(message: BridgeResponse | BridgeControl) {
  window.postMessage(message, window.origin === "null" ? "*" : window.origin);
}

function applyApiMode(enabled: boolean) {
  apiModeEnabled = enabled;

  if (enabled) {
    postToPage({
      source: BRIDGE_CONTROL_SOURCE,
      action: "enable",
      version: VERSION
    });
    return;
  }

  // Disable: stop API-induced runs only (popup-induced runs have no onSettled).
  if (activeRun?.onSettled) {
    void stopTyping();
  }
  postToPage({ source: BRIDGE_CONTROL_SOURCE, action: "disable" });
}
