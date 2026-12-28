"use client";

import { gsap } from "gsap";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ImageIcon,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { ProjectDialog } from "@/components/projects/project-dialog";
import { ProjectVideo } from "@/components/projects/project-video";
import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/hooks/use-media-query";
import { projectPoster, videoCover } from "@/lib/project-media";
import { projectGroup, projectGroups } from "@/lib/selected-work";
import { cn, externalHref, stripHtml, truncate } from "@/lib/utils";
import type { ProjectData } from "@/types/content";

export function ProjectShowcase({ projects }: { projects: ProjectData[] }) {
  const [filter, setFilter] = useState("All");
  const groups = ["All", ...projectGroups].map((label) => ({
    label,
    items: label === "All" ? projects : projects.filter((item) => projectGroup(item) === label),
  })).filter((group) => group.items.length > 0);
  const visible = groups.find((group) => group.label === filter) ?? groups[0];

  return (
    <>
      {groups.length > 2 && (
        <div role="group" aria-label="Filter projects by technology" className="mb-5 flex flex-wrap gap-x-5 border-b border-border sm:gap-x-7 md:mb-7">
          {groups.map(({ label, items }) => (
            <button
              key={label}
              type="button"
              aria-pressed={label === visible.label}
              onClick={() => setFilter(label)}
              className={cn(
                "relative inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium transition-colors",
                label === visible.label ? "text-cyan-brand" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
              <span aria-hidden className="hidden font-mono text-xs opacity-75 sm:inline">{items.length}</span>
              {label === visible.label && <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-cyan-brand" />}
            </button>
          ))}
        </div>
      )}
      <ProjectCarousel key={visible.label} projects={visible.items} />
    </>
  );
}

function ProjectCarousel({ projects }: { projects: ProjectData[] }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number } | null>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const behavior = reduced ? "instant" : "smooth";
  const project = projects[index] ?? projects[0];
  const screenshot = projectPoster(project);
  const video = videoCover(project);
  const description = stripHtml(project.description);
  const summary =
    project.outcome ||
    description.match(/^.{45,210}?[.!?](?=\s|$)/)?.[0] ||
    truncate(description, 215);

  useEffect(() => {
    const row = strip.current;
    if (!row) return;

    function updateEdges() {
      if (!row) return;
      const start = row.scrollLeft <= 1;
      const end = row.scrollLeft + row.clientWidth >= row.scrollWidth - 1;
      setEdges((prev) => prev.start === start && prev.end === end ? prev : { start, end });
    }

    // A desktop mouse wheel scrolls the strip until the page can take over again.
    function wheel(event: WheelEvent) {
      if (!row || event.ctrlKey || event.shiftKey || event.deltaX || !event.deltaY) return;
      const max = row.scrollWidth - row.clientWidth;
      if (event.deltaY < 0 ? row.scrollLeft <= 0 : row.scrollLeft >= max - 1) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? row.clientWidth : 1;
      row.scrollLeft += event.deltaY * unit;
    }

    const observer = new ResizeObserver(updateEdges);
    observer.observe(row);
    row.addEventListener("scroll", updateEdges);
    row.addEventListener("wheel", wheel, { passive: false });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", updateEdges);
      row.removeEventListener("wheel", wheel);
    };
  }, [projects.length]);

  function scrollStrip(direction: number) {
    const row = strip.current;
    if (!row) return;
    const [first, second] = row.children;
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    row.scrollBy({ left: step * direction, behavior });
  }

  function select(next: number) {
    const target = (next + projects.length) % projects.length;
    const row = strip.current;
    const card = row?.children[target];
    if (row && card) {
      const offset = card.getBoundingClientRect().left - row.getBoundingClientRect().left;
      // Center the selected card on desktop. Keep two full cards on a phone.
      const inset = card.clientWidth > row.clientWidth / 3 ? 0 : (row.clientWidth - card.clientWidth) / 2;
      row.scrollBy({ left: offset - inset, behavior });
    }

    const preview = stage.current;
    if (preview && preview.getBoundingClientRect().top < 64) {
      preview.scrollIntoView({ block: "start", behavior });
    }
    if (index === target) return;
    setIndex(target);
    if (preview && !reduced) {
      gsap.fromTo(preview.querySelectorAll("[data-slide]"),
        { opacity: 0.35, y: 14 },
        { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", overwrite: true, clearProps: "opacity,transform" },
      );
    }
  }

  return (
    <>
      <div ref={stage} data-project-preview className="grid items-center gap-6 md:grid-cols-[1.45fr_1fr] md:gap-9 lg:gap-14">
        <div
          className="project-stage group relative grid aspect-[1.6] w-full cursor-pointer place-items-center overflow-hidden rounded-2xl md:aspect-[1.42] lg:aspect-[1.55] lg:rounded-3xl"
        >
          <div data-slide className="pointer-events-none relative z-20 aspect-[1.84] w-[87%] overflow-hidden rounded-lg bg-panel-strong shadow-[0_24px_55px_-12px_#061332aa] ring-1 ring-white/40 md:rounded-xl">
            {video ? (
              <ProjectVideo key={video} project={project} suspended={open} />
            ) : screenshot ? (
              <Image
                key={screenshot}
                src={screenshot}
                alt={`${project.title} preview`}
                fill
                sizes="(max-width: 767px) 90vw, 590px"
                loading="eager"
                className="object-cover object-top transition-transform duration-300 motion-safe:group-active:scale-[1.035]"
              />
            ) : (
              <span className="grid h-full place-items-center"><ImageIcon /></span>
            )}
          </div>
          <span aria-hidden className="pointer-events-none absolute right-3 bottom-3 z-20 grid size-10 place-items-center rounded-full border border-white/25 bg-slate-950/85 text-white transition-colors group-hover:bg-slate-950 md:right-5 md:bottom-5 md:size-12">
            <ArrowUpRightIcon className="size-5" />
          </span>
          <button
            type="button"
            aria-label={`Open details for ${project.title}`}
            aria-haspopup="dialog"
            className="absolute inset-0 z-10 cursor-pointer focus-visible:-outline-offset-4"
            onClick={() => setOpen(true)}
          />
        </div>

        <div className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <span className="font-mono text-xs tracking-widest text-muted-foreground">
              <span className="text-cyan-brand">{String(index + 1).padStart(2, "0")}</span>
              {" / "}{String(projects.length).padStart(2, "0")}
            </span>
            {projects.length > 1 && (
              <div className="flex gap-2">
                <Button variant="outline" size="icon" aria-label="Previous project" onClick={() => select(index - 1)}><ArrowLeftIcon /></Button>
                <Button variant="outline" size="icon" aria-label="Next project" onClick={() => select(index + 1)}><ArrowRightIcon /></Button>
              </div>
            )}
          </div>
          <div data-slide id="selected-project" aria-live="polite" aria-atomic="true">
            <h2 className="font-display text-3xl leading-[1.12] font-semibold tracking-tight text-balance wrap-anywhere lg:text-[2.6rem]">
              {project.title}
            </h2>
            {project.role && <p className="mt-2 text-sm font-medium text-cyan-brand">{project.role}</p>}
            {summary && <p className="mt-4 line-clamp-4 text-base leading-relaxed text-muted-foreground">{summary}</p>}
            <ul className="mt-5 flex flex-wrap gap-2">
              {project.skills.slice(0, 4).map(skill => (
                <li key={skill} className="rounded-lg border border-border bg-panel px-2.5 py-1 font-mono text-xs text-foreground/85">{skill}</li>
              ))}
            </ul>
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-4 sm:gap-6">
            <Button className="h-11 bg-cyan-brand px-5 text-background hover:brightness-110" aria-haspopup="dialog" onClick={() => setOpen(true)}>
              View details <ArrowRightIcon />
            </Button>
            {project.liveLink && (
              <a className="inline-flex items-center gap-1.5 text-sm font-medium hover:text-cyan-brand" href={externalHref(project.liveLink)} target="_blank" rel="noopener noreferrer">
                Live site <ArrowUpRightIcon className="size-4" />
              </a>
            )}
          </div>
        </div>
      </div>

      {projects.length > 1 && (
        <div className="mt-8 flex items-center gap-2 md:mt-10 md:gap-4" role="group" aria-label="Selected projects">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Scroll projects left"
            disabled={edges.start}
            onClick={() => scrollStrip(-1)}
            className="shrink-0"
          >
            <ChevronLeftIcon />
          </Button>
          <div
            ref={strip}
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              const row = event.currentTarget;
              const current = Array.from(row.children).indexOf(event.target as Element);
              if (current < 0) return;
              event.preventDefault();
              const direction = event.key === "ArrowLeft" ? -1 : 1;
              const next = (current + direction + projects.length) % projects.length;
              (row.children[next] as HTMLButtonElement).focus({ preventScroll: true });
              select(next);
            }}
            className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto overscroll-x-contain py-1 select-none md:gap-4 pointer-coarse:snap-x pointer-coarse:snap-proximity"
            onPointerDown={(event) => {
              if (event.pointerType === "mouse" && event.button === 0) {
                drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft };
              }
            }}
            onPointerMove={(event) => {
              if (!drag.current || event.buttons !== 1 || event.pointerType !== "mouse") return;
              const distance = event.clientX - drag.current.x;
              if (Math.abs(distance) < 6 && !event.currentTarget.hasPointerCapture(event.pointerId)) return;
              if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.setPointerCapture(event.pointerId);
              }
              event.currentTarget.scrollLeft = drag.current.left - distance;
            }}
            onPointerUp={() => { drag.current = null; }}
            onPointerCancel={() => { drag.current = null; }}
          >
            {projects.map((item, position) => {
              const image = projectPoster(item);
              return (
                <button
                  type="button"
                  key={item._id}
                  onClick={() => select(position)}
                  aria-controls="selected-project"
                  aria-pressed={position === index}
                  className={cn(
                    "flex min-w-0 basis-[calc((100%-0.5rem)/2)] shrink-0 cursor-grab snap-start flex-col gap-2 rounded-xl border p-2 text-left transition-colors focus-visible:-outline-offset-4 active:cursor-grabbing sm:basis-[calc((100%-1rem)/3)] md:basis-[calc((100%-2rem)/3)] md:flex-row md:items-center md:gap-3 md:p-3",
                    position === index
                      ? "border-cyan-brand/80 bg-cyan-brand/8"
                      : "border-border bg-panel/75 text-muted-foreground hover:border-cyan-brand/50 hover:text-foreground",
                  )}
                >
                  <span className="relative grid aspect-[1.65] w-full shrink-0 place-items-center overflow-hidden rounded-md bg-panel-strong md:w-16 lg:w-24">
                    {image ? <Image src={image} alt="" fill draggable={false} sizes="(max-width: 639px) 40vw, 112px" className="object-cover object-top" /> : <ImageIcon />}
                  </span>
                  <span className="line-clamp-2 text-xs leading-snug font-medium wrap-anywhere sm:text-sm lg:text-base">
                    {item.title}
                  </span>
                </button>
              );
            })}
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Scroll projects right"
            disabled={edges.end}
            onClick={() => scrollStrip(1)}
            className="shrink-0"
          >
            <ChevronRightIcon />
          </Button>
        </div>
      )}
      <ProjectDialog project={open ? project : null} onOpenChange={setOpen} />
    </>
  );
}
