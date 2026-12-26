"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion, useInView } from "@/lib/useInView";

interface FilmProps {
  name: string;
  /** Load right away. For the film at the top of the page. */
  eager?: boolean;
}

/** A silent, looping background film. It only plays on screen, and stays a still for reduced motion. */
export function Film({ name, eager = false }: FilmProps) {
  const video = useRef<HTMLVideoElement>(null);
  const inView = useInView(video, 0.05);

  useEffect(() => {
    if (!video.current) return;
    if (inView && !prefersReducedMotion()) void video.current.play().catch(() => {});
    else video.current.pause();
  }, [inView]);

  return (
    <video
      ref={video}
      className="film"
      src={`/media/${name}.mp4`}
      poster={`/media/${name}.webp`}
      muted
      loop
      playsInline
      preload={eager ? "auto" : "none"}
      aria-hidden="true"
      tabIndex={-1}
    />
  );
}
