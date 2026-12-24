import assert from "node:assert/strict";
import { test } from "node:test";

import { FOCUSED_BEFORE_ATTACH, selectTargetFrame } from "../src/lib/frame-select.ts";

const frame = (frameId: number, focusedAt: number | null, running = false) => ({
  frameId,
  focusedAt,
  running
});

test("selectTargetFrame returns the most recently focused frame", () => {
  assert.equal(selectTargetFrame([frame(0, 10), frame(7, 42), frame(3, 30)]), 7);
});

test("selectTargetFrame returns null when no frame has an editable", () => {
  assert.equal(selectTargetFrame([]), null);
  assert.equal(selectTargetFrame([frame(0, null), frame(4, null)]), null);
});

test("selectTargetFrame includes the top frame (frameId 0) as a valid target", () => {
  assert.equal(selectTargetFrame([frame(0, 5)]), 0);
});

test("an observed focus beats one that predates the content script", () => {
  assert.equal(selectTargetFrame([frame(0, FOCUSED_BEFORE_ATTACH), frame(9, 1_700_000_000_000)]), 9);
  assert.equal(selectTargetFrame([frame(0, null), frame(9, FOCUSED_BEFORE_ATTACH)]), 9);
});

test("Stop follows the running frame; Start follows the latest click", () => {
  const frames = [frame(0, 10, true), frame(7, 42)];
  assert.equal(selectTargetFrame(frames, true), 0);
  assert.equal(selectTargetFrame(frames), 7);
  assert.equal(selectTargetFrame([frame(0, null, true)], true), 0);
});
