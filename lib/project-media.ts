import type { ProjectData } from "@/types/content";

export const MAX_VIDEO_MB = 50;
export const MAX_VIDEO_BYTES = MAX_VIDEO_MB * 1024 * 1024;
export const VIDEO_FORMATS = ["mp4", "mov", "webm"] as const;
export const PROJECT_VIDEO_URL = /^https:\/\/res\.cloudinary\.com\/[\w-]+\/video\/upload\/[^\s?#]+\.(?:mp4|mov|webm)$/i;

export function videoCover(project: ProjectData) {
  return project.coverType === "video" ? project.coverVideo : "";
}

export function videoPlaybackUrl(url: string) {
  return url
    .replace("/video/upload/", "/video/upload/c_limit,w_1280,vc_h264,ac_none/")
    .replace(/\.[^.]+$/, ".mp4");
}

export function projectPoster(project: ProjectData) {
  const video = videoCover(project);
  if (video) {
    // Cloudinary can deliver the first frame of an uploaded clip as a JPEG.
    return video.replace(/\.[^.]+$/, ".jpg");
  }
  return project.PhotoUrl || project.projectSS[0] || "";
}
