import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { migrateLegacyStorage, readStored } from "../src/lib/storage.ts";

let store: Record<string, unknown>;

beforeEach(() => {
  store = {};
  (globalThis as { chrome?: unknown }).chrome = {
    storage: {
      local: {
        get: async (keys: string[]) =>
          Object.fromEntries(keys.filter((key) => key in store).map((key) => [key, store[key]])),
        set: async (values: Record<string, unknown>) => void Object.assign(store, values),
        remove: async (keys: string[]) => keys.forEach((key) => delete store[key])
      }
    }
  };
});

describe("settings saved before the rename", () => {
  it("are readable before migration runs", async () => {
    store.dripwriterApiMode = true;
    assert.equal(await readStored("clankwriterApiMode", false), true);
  });

  it("move to the new keys and leave nothing behind", async () => {
    store.dripwriterSettings = { wpm: 90 };
    store.dripwriterTheme = "light";
    await migrateLegacyStorage();
    assert.deepEqual(store, { clankwriterSettings: { wpm: 90 }, clankwriterTheme: "light" });
  });

  it("never overwrite a newer value", async () => {
    store.dripwriterApiMode = true;
    store.clankwriterApiMode = false;
    assert.equal(await readStored("clankwriterApiMode", true), false);
    await migrateLegacyStorage();
    assert.deepEqual(store, { clankwriterApiMode: false });
  });

  it("fall back to the default when nothing was saved", async () => {
    assert.equal(await readStored("clankwriterTheme", "dark"), "dark");
    await migrateLegacyStorage();
    assert.deepEqual(store, {});
  });
});
