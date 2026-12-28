"use client";

import { PauseIcon, PlayIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useMediaQuery } from "@/hooks/use-media-query";
import { projectPoster, videoCover, videoPlaybackUrl } from "@/lib/project-media";
import { cn } from "@/lib/utils";
import type { ProjectData } from "@/types/content";

export function ProjectVideo({ project, suspended = false, controlClassName }: {
  project: ProjectData;
  suspended?: boolean;
  controlClassName?: string;
}) {
  const player = useRef<HTMLVideoElement>(null);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [manualPlay, setManualPlay] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const src = videoCover(project);
  const fallback = project.PhotoUrl || project.projectSS[0];

  useEffect(() => {
    const video = player.current;
    if (!video || !src || failed) return;

    let visible = false;
    function update() {
      if (!video) return;
      const shouldPlay = visible && !document.hidden && !suspended && (manualPlay ?? !reduced);
      if (!shouldPlay) {
        video.pause();
        return;
      }
      video.muted = true;
      void video.play().catch((error) => {
        if (error.name === "NotSupportedError") setFailed(true);
      });
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(video);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      video.pause();
    };
  }, [src, suspended, manualPlay, reduced, failed]);

  return (
    <>
      <video
        ref={player}
        src={failed ? undefined : videoPlaybackUrl(src)}
        poster={failed ? fallback : projectPoster(project)}
        muted
        loop
        playsInline
        preload="none"
        aria-label={`${project.title} video preview`}
        className="pointer-events-none absolute inset-0 size-full bg-black object-cover object-top"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
      />
      {!failed && (
        <button
          type="button"
          className={cn("pointer-events-auto absolute top-3 left-3 z-20 grid size-10 place-items-center rounded-full border border-white/25 bg-black/80 text-white hover:bg-black", controlClassName)}
          aria-label={playing ? "Pause cover video" : "Play cover video"}
          onClick={() => setManualPlay(!playing)}
        >
          {playing ? <PauseIcon className="size-4" /> : <PlayIcon className="size-4" />}
        </button>
      )}
    </>
  );
}
