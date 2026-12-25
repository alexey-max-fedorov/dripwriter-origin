import { useCallback, useEffect, useRef, useState } from "react";
// The extension's own typing model, so the demo behaves like the real thing.
import {
  characterAt,
  charDelay,
  getNearbyTypo,
  isWordStart,
  pickDetourWord,
  randomBetween,
  shouldMistype
} from "../../../src/lib/cadence.ts";
import { DEFAULT_SETTINGS } from "../../../src/types.ts";

export interface DemoSettings {
  wpm: number;
  typoRate: number;
  detourRate: number;
}

export type TypistState = "idle" | "typing" | "paused" | "done";

interface Sheet {
  /** Text that is staying. */
  typed: string;
  /** A slip that is about to be deleted. */
  slip: string;
}

const EMPTY: Sheet = { typed: "", slip: "" };

export function useTypist(settings: DemoSettings) {
  const [sheet, setSheet] = useState<Sheet>(EMPTY);
  const [state, setState] = useState<TypistState>("idle");
  const [slips, setSlips] = useState(0);
  const latest = useRef(settings);
  const runId = useRef(0);
  const position = useRef({ text: "", index: 0 });

  useEffect(() => {
    latest.current = settings;
  }, [settings]);

  const run = useCallback(async () => {
    const id = ++runId.current;
    const { text } = position.current;
    const live = () => runId.current === id;
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    const show = (typed: string, slip = "") => live() && setSheet({ typed, slip });

    setState("typing");

    while (live() && position.current.index < text.length) {
      const { index } = position.current;
      const typed = text.slice(0, index);
      const char = characterAt(text, index);
      const now = { ...DEFAULT_SETTINGS, ...latest.current };

      if (index > 0 && isWordStart(text, index) && Math.random() < now.detourRate / 100) {
        const word = pickDetourWord(text, index);
        if (word) {
          setSlips((count) => count + 1);
          for (let i = 1; i <= word.length && live(); i++) {
            show(typed, word.slice(0, i));
            await wait(charDelay(word[i - 1], now));
          }
          await wait(randomBetween(180, 320));
          for (let i = word.length - 1; i >= 0 && live(); i--) {
            show(typed, word.slice(0, i));
            await wait(randomBetween(35, 85));
          }
        }
      }

      const typo = live() && shouldMistype(char, now) ? getNearbyTypo(char) : null;
      if (typo) {
        setSlips((count) => count + 1);
        show(typed, typo);
        await wait(charDelay(typo, now) * 0.8);
        show(typed);
        await wait(charDelay(char, now) * 0.45);
      }

      if (!live()) return;
      position.current.index = index + char.length;
      show(typed + char);
      await wait(charDelay(char, now));
    }

    if (live()) setState("done");
  }, []);

  const start = useCallback(
    (text: string) => {
      position.current = { text, index: 0 };
      setSheet(EMPTY);
      setSlips(0);
      void run();
    },
    [run]
  );

  const pause = useCallback(() => {
    runId.current++;
    setSheet((current) => ({ ...current, slip: "" }));
    setState("paused");
  }, []);

  /** Shows the finished text at once, for visitors who prefer reduced motion. */
  const finish = useCallback((text: string) => {
    runId.current++;
    position.current = { text, index: text.length };
    setSheet({ typed: text, slip: "" });
    setState("done");
  }, []);

  useEffect(() => () => void runId.current++, []);

  return { sheet, state, slips, start, pause, resume: run, finish };
}
