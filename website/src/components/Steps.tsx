"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion, useInView } from "@/lib/useInView";
import { AutoType } from "./AutoType";

const TEXT = "Scarcity means there are not enough resources to satisfy all of people’s wants.";
const STEPS = [
  { title: "Click where it should type", body: "Put the cursor in the document or text box, like you would yourself." },
  { title: "Paste your text", body: "Open Clankwriter from the toolbar. It remembers the text if you close it." },
  { title: "Press Start", body: "After a three-second countdown it types, and you can stop it whenever you like." }
];
const PACE = { wpm: 80, typoRate: 5, detourRate: 0 };

export function Steps() {
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root);
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    if (!auto || !inView || prefersReducedMotion()) return;
    const timer = setTimeout(() => setStep((step + 1) % STEPS.length), step === 2 ? 9000 : 3800);
    return () => clearTimeout(timer);
  }, [auto, inView, step]);

  return (
    <div className="steps" ref={root}>
      <div className="scene scene--room" data-step={step} aria-hidden="true">
        <div className="glass target">
          <span className="target__title">Untitled document</span>
          {step === 2 ? (
            <AutoType className="target__text" text={TEXT} settings={PACE} />
          ) : (
            <div className="target__text">
              <span className="caret" data-blink="true" />
            </div>
          )}
        </div>
        <div className="popup">
          <p className="popup__name">
            Clank<em>writer</em>
          </p>
          <p className="popup__status">{step === 2 ? "Typing..." : "Idle. Click into any text box, then press Start."}</p>
          <p className="popup__text">{step === 0 ? <span>Paste the text you want typed...</span> : TEXT}</p>
          <p className="popup__start">Start</p>
        </div>
      </div>
      <ol>
        {STEPS.map(({ title, body }, index) => (
          <li key={title} data-active={index === step} data-auto={auto && inView}>
            <button
              type="button"
              aria-pressed={index === step}
              onClick={() => {
                setAuto(false);
                setStep(index);
              }}
            >
              <span className="steps__title">{title}</span>
              <span>{body}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
