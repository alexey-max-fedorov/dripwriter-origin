import type { PlasmoCSConfig } from "plasmo";

import {
  BRIDGE_CONTROL_SOURCE,
  BRIDGE_REQUEST_SOURCE,
  BRIDGE_RESPONSE_SOURCE,
  type BridgeControl,
  type BridgeRequest,
  type BridgeResponse,
  DEFAULT_SETTINGS,
  type ClankwriterSettings,
  type TypingStatus
} from "../types";
import { VERSION } from "../lib/version";

export const config: PlasmoCSConfig = {
  matches: ["<all_urls>"],
  all_frames: true,
  run_at: "document_idle",
  world: "MAIN"
};

interface ClankwriterApi {
  readonly version: string;
  config: ClankwriterSettings;
  start(): Promise<void>;
  stop(): Promise<void>;
  test(): Promise<void>;
  status(): Promise<TypingStatus>;
}

declare global {
  interface Window {
    _clankwriter?: ClankwriterApi;
    /** Name used before the rename to Clankwriter; kept so existing scripts still run. */
    _dripwriter?: ClankwriterApi;
  }
}

const pending = new Map<string, {
  resolve: (response: BridgeResponse) => void;
  reject: (error: Error) => void;
}>();

let nextRequestId = 0;
let apiVersion = VERSION;

window.addEventListener("message", (event) => {
  if (event.source !== window) return;
  if (event.origin !== window.origin) return;
  const data = event.data;
  if (!data || typeof data !== "object") return;

  if (data.source === BRIDGE_CONTROL_SOURCE) {
    handleControl(data as BridgeControl);
    return;
  }

  if (data.source === BRIDGE_RESPONSE_SOURCE) {
    const response = data as BridgeResponse;
    const entry = pending.get(response.id);
    if (!entry) return;
    pending.delete(response.id);
    entry.resolve(response);
  }
});

function handleControl(control: BridgeControl) {
  if (control.action === "enable") {
    apiVersion = control.version;
    if (!window._clankwriter) {
      window._clankwriter = createApi();
      window._dripwriter = window._clankwriter;
    }
    return;
  }

  if (control.action === "disable") {
    if (window._clankwriter) {
      delete window._clankwriter;
      delete window._dripwriter;
    }
    for (const entry of pending.values()) {
      entry.reject(new Error("Clankwriter API mode was disabled."));
    }
    pending.clear();
  }
}

function createApi(): ClankwriterApi {
  const userConfig: ClankwriterSettings = { ...DEFAULT_SETTINGS };

  function send<T extends BridgeRequest["method"]>(
    method: T,
    extra: Omit<Extract<BridgeRequest, { method: T }>, "source" | "id" | "method">
  ): Promise<BridgeResponse> {
    return new Promise((resolve, reject) => {
      const id = `clankwriter-${++nextRequestId}`;
      pending.set(id, { resolve, reject });
      const request = {
        source: BRIDGE_REQUEST_SOURCE,
        id,
        method,
        ...extra
      } as BridgeRequest;
      window.postMessage(request, window.origin === "null" ? "*" : window.origin);
    });
  }

  const api: ClankwriterApi = {
    get version() {
      return apiVersion;
    },
    config: userConfig,
    async start() {
      const response = await send("start", { settings: { ...userConfig } });
      if (!response.ok) {
        throw new Error(response.error ?? "Clankwriter start failed.");
      }
    },
    async stop() {
      const response = await send("stop", {});
      if (!response.ok) {
        throw new Error(response.error ?? "Clankwriter stop failed.");
      }
    },
    async test() {
      const response = await send("test", {});
      if (!response.ok) {
        throw new Error(response.error ?? "Clankwriter test failed.");
      }
    },
    async status() {
      const response = await send("status", {});
      if (!response.ok || !response.status) {
        throw new Error(response.error ?? "Could not fetch status.");
      }
      return response.status;
    }
  };

  return api;
}
