import type { CSSProperties } from "react";

/** "It types it." with one slip, on an uneven human rhythm. Times are in milliseconds. */
const LETTERS: [string, number][] = [
  ["I", 700],
  ["t", 830],
  [" ", 900],
  ["t", 1080],
  ["y", 1190],
  ["p", 1390],
  ["e", 2130],
  ["s", 2250],
  [" ", 2330],
  ["i", 2590],
  ["t", 2690],
  [".", 2960]
];
const SLIP = { before: 6, letter: "r", from: 1500, to: 1980 };

export function TypedLine() {
  return (
    <span className="typed">
      {LETTERS.map(([letter, at], index) => {
        const next = index + 1 < LETTERS.length ? LETTERS[index + 1][1] : null;
        const style = { "--at": `${at}ms`, "--for": `${(next ?? at) - at}ms` } as CSSProperties;
        return (
          <span key={index} className={next ? "typed__key" : "typed__key typed__key--last"} style={style}>
            {index === SLIP.before && (
              <span
                className="typed__slip"
                aria-hidden="true"
                style={{ "--at": `${SLIP.from}ms`, "--for": `${SLIP.to - SLIP.from}ms` } as CSSProperties}
              >
                {SLIP.letter}
              </span>
            )}
            <span className="typed__letter">{letter}</span>
          </span>
        );
      })}
    </span>
  );
}
