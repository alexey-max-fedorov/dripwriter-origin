"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion, useInView } from "@/lib/useInView";
import { useTypist, type DemoSettings } from "@/lib/useTypist";

/** Types `text` over and over with the extension's own typing model while it is on screen. */
export function AutoType({ text, settings, className }: { text: string; settings: DemoSettings; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box);
  const { sheet, state, start, pause, resume, finish } = useTypist(settings);
  const typing = useRef("");

  useEffect(() => {
    if (prefersReducedMotion()) {
      finish(text);
      return;
    }
    if (!inView) return;
    if (typing.current === text) void resume();
    else start(text);
    typing.current = text;
    return pause;
  }, [text, inView, start, resume, pause, finish]);

  useEffect(() => {
    if (state !== "done" || !inView || prefersReducedMotion()) return;
    const timer = setTimeout(() => start(text), 3200);
    return () => clearTimeout(timer);
  }, [state, inView, start, text]);

  return (
    <div ref={box} className={className} role="img" aria-label={text}>
      {sheet.typed}
      {sheet.slip && <span className="slip">{sheet.slip}</span>}
      <span className="caret" data-blink={state !== "typing"} />
    </div>
  );
}
