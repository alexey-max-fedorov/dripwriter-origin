import { charDelay, isBreakPoint } from "../../../src/lib/cadence.ts";
import { DEFAULT_SETTINGS } from "../../../src/types.ts";

/** Repeatable randomness, so the server and the browser draw the same picture. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

const PASSAGE =
  "People slow down at the end of a sentence. They speed up when the words come easily, lose the thread, then find it again. Nobody holds one number.";

/** The real pace of the passage above: average speed over the last few keys. */
const curve = (() => {
  const random = seeded(41);
  const delays = [...PASSAGE].map((char) => charDelay(char, DEFAULT_SETTINGS, random));
  const span = 7;
  const speeds = delays.slice(span).map((_, i) => 12000 / (delays.slice(i, i + span).reduce((a, b) => a + b) / span));
  return speeds.map((wpm, i) => [(i / (speeds.length - 1)) * 400, 165 - ((wpm - 30) / 60) * 145]);
})();

const line = curve.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

export function Pace() {
  return (
    <svg className="graph" viewBox="0 0 400 170" role="img" aria-label="Typing speed drifting around 60 words per minute">
      <path className="graph__guide" d="M0 92.5H400" />
      <text x="400" y="164" textAnchor="end">
        around 60 wpm
      </text>
      <path className="graph__line" d={line} pathLength={1} />
    </svg>
  );
}

/** Keystrokes along a timeline, with two rests where the text allows a break. */
const strokes = (() => {
  const random = seeded(7);
  const marks: number[] = [];
  const rests: [number, number][] = [];
  let at = 0;
  let sinceRest = 0;
  for (let i = 0; i < PASSAGE.length && rests.length < 3; i++) {
    marks.push(at);
    at += charDelay(PASSAGE[i], DEFAULT_SETTINGS, random) / 52;
    if (++sinceRest > 26 && isBreakPoint(PASSAGE, i + 1)) {
      const rest = 46 + random() * 26;
      rests.push([at, at + rest]);
      at += rest;
      sinceRest = 0;
    }
  }
  return { marks: marks.filter((x) => x < 400), rests: rests.filter(([, end]) => end < 400) };
})();

export function Rests() {
  return (
    <svg className="graph" viewBox="0 0 400 170" role="img" aria-label="Bursts of typing with short rests between them">
      {strokes.marks.map((x, i) => (
        <path key={i} className="graph__key" d={`M${x.toFixed(1)} ${70 - ((i * 7) % 5) * 4}V110`} />
      ))}
      {strokes.rests.map(([from, to]) => (
        <text key={from} x={((from + to) / 2).toFixed(1)} y="96" textAnchor="middle">
          rest
        </text>
      ))}
      <path className="graph__guide" d="M0 122H400" />
    </svg>
  );
}
