import type { ProjectData } from "@/types/content";

export const projectGroups = ["React & Next.js", "WordPress", "Other"] as const;

export function projectGroup({ category, skills }: ProjectData) {
  if (category === "wordpress") return "WordPress";
  if (category === "next" || category === "mern") return "React & Next.js";
  if (skills.some((skill) => /^(react|next)([.\s-]?js)?$|^mern( stack)?$/i.test(skill.trim()))) {
    return "React & Next.js";
  }
  // Old projects without a category are given "react" when read from the database.
  if (skills.some((skill) => /^word\s?press$/i.test(skill.trim()))) return "WordPress";
  return category === "react" ? "React & Next.js" : "Other";
}

/** Stable sort keeps the admin order within the same stack and featured status. */
export function selectedWork(projects: ProjectData[]) {
  return [...projects].sort((a, b) =>
    projectGroups.indexOf(projectGroup(a)) - projectGroups.indexOf(projectGroup(b)) ||
    Number(b.status === "special") - Number(a.status === "special"),
  );
}
