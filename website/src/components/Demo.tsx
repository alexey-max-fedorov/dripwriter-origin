"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion, useInView } from "@/lib/useInView";
import { useTypist, type DemoSettings, type TypistState } from "@/lib/useTypist";

const SAMPLE =
  "I typed this myself. Every word, every pause, every mistake. It took me a while, because I kept losing my train of thought and hitting the wrong keys. Then I found a better word, went back, and lost my place again. You know how it goes.";

const KNOBS: { key: keyof DemoSettings; label: string; min: number; max: number; unit: string }[] = [
  { key: "wpm", label: "Speed", min: 20, max: 150, unit: " wpm" },
  { key: "typoRate", label: "Typos", min: 0, max: 25, unit: "%" },
  { key: "detourRate", label: "False starts", min: 0, max: 20, unit: "%" }
];

const STATUS: Record<TypistState, string> = {
  idle: "Ready",
  typing: "Typing",
  paused: "Paused",
  done: "Finished"
};

export function Demo() {
  const [settings, setSettings] = useState<DemoSettings>({ wpm: 80, typoRate: 7, detourRate: 8 });
  const [draft, setDraft] = useState(SAMPLE);
  const [editing, setEditing] = useState(false);
  const { sheet, state, slips, start, pause, resume, finish } = useTypist(settings);
  const stage = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const inView = useInView(stage);

  useEffect(() => {
    if (prefersReducedMotion()) finish(SAMPLE);
  }, [finish]);

  // Starts the first time the page is scrolled to it.
  useEffect(() => {
    if (inView && state === "idle") start(SAMPLE);
  }, [inView, state, start]);

  useEffect(() => {
    if (paper.current) paper.current.scrollTop = paper.current.scrollHeight;
  }, [sheet]);

  const typeDraft = () => {
    setEditing(false);
    start(draft.trim() || SAMPLE);
  };

  return (
    <div className="stage" ref={stage}>
      <div className="sheet">
        {editing ? (
          <textarea
            className="sheet__text"
            aria-label="Text to type"
            value={draft}
            maxLength={2000}
            autoFocus
            onFocus={(event) => event.target.select()}
            onChange={(event) => setDraft(event.target.value)}
          />
        ) : (
          <div className="sheet__text" ref={paper} role="img" aria-label="Text being typed one key at a time">
            {sheet.typed}
            {sheet.slip && <span className="slip">{sheet.slip}</span>}
            <span className="caret" data-blink={state !== "typing"} />
          </div>
        )}
      </div>

      <div className="glass console">
        <p className="console__status" data-live={state === "typing"}>
          <span>{editing ? "Your text" : STATUS[state]}</span>
          <span>
            {slips} {slips === 1 ? "slip" : "slips"} fixed
          </span>
        </p>
        {KNOBS.map(({ key, label, min, max, unit }) => (
          <label key={key} className="knob">
            <span>{label}</span>
            <output>
              {settings[key]}
              {unit}
            </output>
            <input
              type="range"
              min={min}
              max={max}
              value={settings[key]}
              style={{ "--fill": `${((settings[key] - min) / (max - min)) * 100}%` } as React.CSSProperties}
              onChange={(event) => setSettings({ ...settings, [key]: Number(event.target.value) })}
            />
          </label>
        ))}
        <div className="console__actions">
          {editing ? (
            <>
              <button type="button" className="button" onClick={typeDraft}>
                Type it
              </button>
              <button type="button" className="button button--glass" onClick={() => setEditing(false)}>
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="button"
                onClick={state === "typing" ? pause : state === "paused" ? () => void resume() : typeDraft}
              >
                {state === "typing" ? "Pause" : state === "paused" ? "Resume" : "Type it again"}
              </button>
              <button
                type="button"
                className="button button--glass"
                onClick={() => {
                  if (state === "typing") pause();
                  setEditing(true);
                }}
              >
                Use my text
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
