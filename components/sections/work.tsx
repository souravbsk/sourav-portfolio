import Link from "next/link";
import { ArrowRightIcon, ArrowUpRightIcon } from "lucide-react";

import { ProjectShowcase } from "@/components/projects/project-showcase";
import { HashLink } from "@/components/site/hash-link";
import { WorkSculpture } from "@/components/three/work-sculpture";
import { Button } from "@/components/ui/button";
import { selectedWork } from "@/lib/selected-work";
import { resumeDownloadHref } from "@/lib/resume";
import type { ProfileData, ProjectData } from "@/types/content";

export function Work({ projects, profile }: { projects: ProjectData[]; profile: ProfileData }) {
  return (
    <section id="work" className="relative isolate overflow-hidden bg-background/85 pt-20 pb-8 md:pt-24 md:pb-12">
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(black,transparent_90%)]" />
      <div className="container-page">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 md:mb-4">
          <div className="relative max-lg:w-full">
            {profile.roles[0] && (
              <p className="mb-2 flex items-center gap-3 font-mono text-[0.68rem] tracking-[0.16em] text-cyan-brand uppercase">
                <span className="h-px w-8 bg-cyan-brand" />
                {profile.roles[0]}
              </p>
            )}
            <h1 className="font-display text-[clamp(2.25rem,5.3vw,4.75rem)] leading-[1.06] font-semibold tracking-[-0.055em]">
              Selected work<span className="text-cyan-brand">.</span>
            </h1>
            <WorkSculpture />
          </div>
          <div className="flex flex-wrap items-center gap-3 md:gap-6">
            {profile.availability && (
              <span className="inline-flex items-center gap-2 text-xs text-muted-foreground sm:text-sm">
                <span className="size-2 rounded-full bg-cyan-brand shadow-[0_0_10px_var(--brand-cyan)]" />
                {profile.availability}
              </span>
            )}
            <Button variant="outline" asChild>
              <HashLink href="#contact">Get in touch <ArrowUpRightIcon /></HashLink>
            </Button>
          </div>
        </div>

        {projects.length > 0 ? (
          <ProjectShowcase projects={selectedWork(projects)} />
        ) : (
          <p className="text-muted-foreground">{profile.headline}</p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <Link className="hover:text-foreground" href="/resume">View resume</Link>
            {profile.resumeFileUrl && (
              <a className="hover:text-foreground" href={resumeDownloadHref(profile.resumeFileUrl)}>
                Download resume
              </a>
            )}
          </div>
          {projects.length > 0 && (
            <Link href="/projects" className="inline-flex items-center gap-2 text-sm font-medium hover:text-cyan-brand">
              All {projects.length} projects <ArrowRightIcon className="size-4" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
