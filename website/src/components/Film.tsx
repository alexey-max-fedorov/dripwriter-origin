"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion, useInView } from "@/lib/useInView";

interface FilmProps {
  name: string;
  sound?: boolean;
}

/** A silent, looping background film. It only plays on screen and can always be paused. */
export function Film({ name, sound = false }: FilmProps) {
  const video = useRef<HTMLVideoElement>(null);
  const inView = useInView(video, 0.05);
  const [paused, setPaused] = useState(false);
  const [audible, setAudible] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) setPaused(true);
  }, []);

  useEffect(() => {
    if (!video.current) return;
    if (inView && !paused) void video.current.play().catch(() => {});
    else video.current.pause();
  }, [inView, paused]);

  return (
    <>
      <video
        ref={video}
        className="film"
        src={`/media/${name}.mp4`}
        poster={`/media/${name}.webp`}
        muted={!audible}
        loop
        playsInline
        preload={sound ? "auto" : "none"}
        aria-hidden="true"
        tabIndex={-1}
      />
      <div className="film__controls">
        {sound && (
          <button type="button" onClick={() => setAudible(!audible)}>
            {audible ? "Turn sound off" : "Turn sound on"}
          </button>
        )}
        <button type="button" onClick={() => setPaused(!paused)}>
          {paused ? "Play" : "Pause"}
        </button>
      </div>
    </>
  );
}
