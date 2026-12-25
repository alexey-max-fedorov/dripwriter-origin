export interface ClankwriterSettings {
  text: string;
  wpm: number;
  speedVariance: number;
  typoRate: number;
  detourRate: number;
  breakFrequencySeconds: number;
  breakFrequencyVariance: number;
  breakMinSeconds: number;
  breakMaxSeconds: number;
}

export interface TypingStatus {
  running: boolean;
  detail: string;
  /** Set when a run ended because Google Docs rejected the text we tried to insert. */
  failed?: boolean;
  /**
   * Set when a stopped run kept enough state to continue later: a Resume
   * request will continue from the last successfully typed character.
   */
  resumable?: boolean;
}

export type ClankwriterMessage =
  | { type: "START_TYPING"; payload: ClankwriterSettings }
  | {
      /**
       * Echoes the popup's current settings. The content script refuses Resume
       * when the text changed, and otherwise continues with these knobs.
       */
      type: "RESUME_TYPING";
      payload: { text: string } & Partial<ClankwriterSettings>;
    }
  | { type: "RUN_DIAGNOSTICS" }
  | { type: "STOP_TYPING" }
  | { type: "GET_STATUS" };

export interface ClankwriterResponse {
  ok: boolean;
  status: TypingStatus;
  error?: string;
}

export const DEFAULT_SETTINGS: ClankwriterSettings = {
  text: "",
  wpm: 60,
  speedVariance: 30,
  typoRate: 3,
  detourRate: 3,
  breakFrequencySeconds: 55,
  breakFrequencyVariance: 30,
  breakMinSeconds: 3,
  breakMaxSeconds: 15
};

// ---- API mode / console bridge ----

export const API_MODE_STORAGE_KEY = "clankwriterApiMode";

/** Marker on every message the bridge and content script exchange. */
export const BRIDGE_REQUEST_SOURCE = "clankwriter-api-request";
export const BRIDGE_RESPONSE_SOURCE = "clankwriter-api-response";
export const BRIDGE_CONTROL_SOURCE = "clankwriter-api-control";

/** Sent from isolated content script to the MAIN-world bridge. */
export type BridgeControl =
  | { source: typeof BRIDGE_CONTROL_SOURCE; action: "enable"; version: string }
  | { source: typeof BRIDGE_CONTROL_SOURCE; action: "disable" };

/** Sent from MAIN-world bridge to isolated content script. */
export type BridgeRequest =
  | { source: typeof BRIDGE_REQUEST_SOURCE; id: string; method: "start"; settings: ClankwriterSettings }
  | { source: typeof BRIDGE_REQUEST_SOURCE; id: string; method: "stop" }
  | { source: typeof BRIDGE_REQUEST_SOURCE; id: string; method: "test" }
  | { source: typeof BRIDGE_REQUEST_SOURCE; id: string; method: "status" };

/** Sent from isolated content script back to the MAIN-world bridge. */
export interface BridgeResponse {
  source: typeof BRIDGE_RESPONSE_SOURCE;
  id: string;
  ok: boolean;
  error?: string;
  status?: TypingStatus;
}
