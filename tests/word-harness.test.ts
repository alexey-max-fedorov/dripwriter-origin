import assert from "node:assert/strict";
import { test } from "node:test";

import { isWordOnlineHost } from "../src/lib/harness/word.ts";

test("recognises the global and regional Word hosts", () => {
  for (const host of ["word-edit", "usc-word-edit", "euc-word-edit", "ukc-word-edit"]) {
    assert.equal(isWordOnlineHost(`${host}.officeapps.live.com`), true, host);
  }
});

test("leaves other Office apps and lookalike hosts to the default harness", () => {
  for (const host of [
    "excel.officeapps.live.com",
    "usc-powerpoint.officeapps.live.com",
    "word-edit.officeapps.live.com.evil.test",
    "notword-edit.officeapps.live.com",
    "docs.google.com",
    ""
  ]) {
    assert.equal(isWordOnlineHost(host), false, host);
  }
});
