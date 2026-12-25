"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { AutoType } from "./AutoType";

const PLACES = [
  {
    id: "docs",
    name: "Google Docs",
    title: "Every letter is checked.",
    body: "Google Docs can miss a key. Clankwriter checks that each letter really landed before it types the next one.",
    bar: ["File", "Edit", "View", "Insert", "Format"],
    before: "Being watched changes the result\n\nIn the 1920s, a factory near Chicago raised the lights to see if people worked faster. They did. Then it lowered them, and people worked faster again.",
    text: "The Hawthorne effect is what happens when people change how they act because they know somebody is watching."
  },
  {
    id: "word",
    name: "Word on the web",
    title: "Whole papers, in one go.",
    body: "Several paragraphs, line breaks included. Stop in the middle and Resume picks up at the same letter.",
    bar: ["Home", "Insert", "Layout", "References", "Review"],
    before: "Application for the archive assistant position",
    text: "Dear hiring team,\n\nI am writing about the position you posted last week. I have spent four years in a university library, and I would love to bring that to your reading room."
  },
  {
    id: "canvas",
    name: "Canvas and Packback",
    title: "Even an editor inside an editor.",
    body: "Course sites love to embed one page in another. Click into the box and Clankwriter finds the right one.",
    bar: ["Text entry", "File upload", "Media"],
    before: "Reply to: Is a minimum price ever worth it?",
    text: "I agree with your point about supply, but I think the example leaves out what happens when prices rise and nobody can switch."
  },
  {
    id: "any",
    name: "Any text box",
    title: "If you can click into it, it can type.",
    body: "Emails, forms, comments, forums. Ordinary text boxes work on almost any website.",
    bar: ["Write", "Preview"],
    before: "Re: Project meeting",
    text: "Thanks for the quick reply! Thursday works for me. I can bring the projector if nobody else has one."
  }
];

const PACE = { wpm: 95, typoRate: 6, detourRate: 7 };

export function Places() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const place = PLACES[active];

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (active + step + PLACES.length) % PLACES.length;
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="places">
      <div className="tabs" role="tablist" aria-label="Where it works" onKeyDown={onKeyDown}>
        {PLACES.map(({ id, name }, index) => (
          <button
            key={id}
            ref={(element) => {
              tabs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={index === active}
            aria-controls="place"
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="place" id="place" role="tabpanel" aria-labelledby={`tab-${place.id}`}>
        <div className="scene scene--bars">
          <div className="glass editor" key={place.id}>
            <div className="editor__bar">
              {place.bar.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
            <div className="editor__page">
              <p>{place.before}</p>
              <AutoType text={place.text} settings={PACE} />
            </div>
          </div>
        </div>
        <div className="place__copy">
          <h3>{place.title}</h3>
          <p>{place.body}</p>
        </div>
      </div>
      <p className="places__not">
        It can’t type into desktop apps, desktop Word included, or into the browser’s own pages, like settings and the
        extension stores.
      </p>
    </div>
  );
}
