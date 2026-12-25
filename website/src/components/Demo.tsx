"use client";

import { useEffect, useRef, useState } from "react";
import { useTypist, type DemoSettings } from "@/lib/useTypist";

const SAMPLE =
  "I typed this myself. Every word, every pause, every mistake. It took me a while, because I kept losing my train of thought and hitting the wrong keys.";

const KNOBS: { key: keyof DemoSettings; label: string; min: number; max: number; unit: string }[] = [
  { key: "wpm", label: "Speed", min: 20, max: 150, unit: " wpm" },
  { key: "typoRate", label: "Typos", min: 0, max: 25, unit: "%" },
  { key: "detourRate", label: "False starts", min: 0, max: 20, unit: "%" }
];

export function Demo() {
  const [settings, setSettings] = useState<DemoSettings>({ wpm: 80, typoRate: 7, detourRate: 8 });
  const [draft, setDraft] = useState(SAMPLE);
  const [editing, setEditing] = useState(false);
  const { sheet, state, start, pause, resume, finish } = useTypist(settings);
  const paper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish(SAMPLE);
      return;
    }
    const timer = setTimeout(() => start(SAMPLE), 700);
    return () => clearTimeout(timer);
  }, [start, finish]);

  useEffect(() => {
    if (paper.current) paper.current.scrollTop = paper.current.scrollHeight;
  }, [sheet]);

  const typeDraft = () => {
    setEditing(false);
    start(draft.trim() || SAMPLE);
  };

  return (
    <section className="demo" aria-label="Live demo">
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
        <div className="sheet__actions">
          {editing ? (
            <>
              <button type="button" onClick={typeDraft}>
                Type it
              </button>
              <button type="button" onClick={() => setEditing(false)}>
                Cancel
              </button>
            </>
          ) : (
            <>
              {state === "typing" && (
                <button type="button" onClick={pause}>
                  Pause
                </button>
              )}
              {state === "paused" && (
                <button type="button" onClick={() => void resume()}>
                  Resume
                </button>
              )}
              {state === "done" && (
                <button type="button" onClick={typeDraft}>
                  Type it again
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (state === "typing") pause();
                  setEditing(true);
                }}
              >
                Try your own text
              </button>
            </>
          )}
        </div>
      </div>

      <div className="knobs">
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
              onChange={(event) => setSettings({ ...settings, [key]: Number(event.target.value) })}
            />
          </label>
        ))}
      </div>
    </section>
  );
}
