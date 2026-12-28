"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderIcon, SaveIcon } from "lucide-react";
import { toast } from "sonner";

import { AdminCard } from "@/components/admin/admin-page";
import { Field, FieldRow } from "@/components/admin/field";
import { ImageUploader } from "@/components/admin/image-uploader";
import { TagInput } from "@/components/admin/tag-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest, RequestError, uploadProjectVideo } from "@/lib/admin-client";
import { MAX_VIDEO_MB, videoPlaybackUrl } from "@/lib/project-media";
import {
  PROJECT_CATEGORIES,
  PROJECT_CATEGORY_LABELS,
  type ProjectCategory,
} from "@/lib/taxonomy";
import type { ProjectData } from "@/types/content";
import { RichTextEditor } from "./rich-text-editor";

type FormState = {
  title: string;
  role: string;
  outcome: string;
  description: string;
  liveLink: string;
  clientLink: string;
  serverLink: string;
  skills: string[];
  PhotoUrl: string;
  coverType: "image" | "video";
  coverVideo: string;
  projectSS: string[];
  status: "special" | "normal";
  category: ProjectCategory;
};

function initialState(project?: ProjectData): FormState {
  return {
    title: project?.title ?? "",
    role: project?.role ?? "",
    outcome: project?.outcome ?? "",
    description: project?.description ?? "",
    liveLink: project?.liveLink ?? "",
    clientLink: project?.clientLink ?? "",
    serverLink: project?.serverLink ?? "",
    skills: project?.skills ?? [],
    PhotoUrl: project?.PhotoUrl ?? "",
    coverType: project?.coverType ?? "image",
    coverVideo: project?.coverVideo ?? "",
    projectSS: project?.projectSS ?? [],
    status: project?.status ?? "normal",
    category: project?.category ?? "react",
  };
}

export function ProjectForm({ project }: { project?: ProjectData }) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(() => initialState(project));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const isEdit = Boolean(project);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function chooseVideo(file: File) {
    setUploading(true);
    setUploadError("");
    try {
      const coverVideo = await uploadProjectVideo(file);
      setForm((current) => ({ ...current, coverVideo, coverType: "video" }));
      toast.success("Video ready. Save the project to publish it.");
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Video upload failed. Try again.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || uploading) return;
    if (form.coverType === "video" && !form.coverVideo) {
      toast.error("Upload a cover video or choose Image.");
      return;
    }
    setPending(true);
    setErrors({});

    try {
      await apiRequest(
        isEdit ? `/api/projects/${project!._id}` : "/api/projects",
        {
          method: isEdit ? "PATCH" : "POST",
          body: JSON.stringify(form),
        },
      );

      toast.success(isEdit ? "Project updated" : "Project created");
      router.push("/admin/projects");
      router.refresh();
    } catch (error) {
      if (error instanceof RequestError) {
        setErrors(error.fieldErrors);
        toast.error(error.message);
      } else {
        toast.error("Could not save the project");
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <AdminCard title="Basics">
        <div className="space-y-4">
          <Field id="title" label="Title" error={errors.title}>
            <Input
              id="title"
              value={form.title}
              onChange={(event) => set("title", event.target.value)}
              required
              placeholder="Project name"
              aria-invalid={Boolean(errors.title)}
            />
          </Field>

          <Field id="role" label="Your role" error={errors.role}>
            <Input
              id="role"
              value={form.role}
              maxLength={90}
              onChange={(event) => set("role", event.target.value)}
              placeholder="e.g. Frontend developer"
            />
          </Field>

          <Field
            id="outcome"
            label="Project outcome"
            hint="One sentence about what changed for users. This appears on the homepage and in project details."
            error={errors.outcome}
          >
            <Textarea
              id="outcome"
              value={form.outcome}
              maxLength={200}
              onChange={(event) => set("outcome", event.target.value)}
              placeholder="What problem did your contribution solve?"
            />
          </Field>

          <Field
            id="description"
            label="Description"
            hint="Shown on the card and in the detail dialog."
            error={errors.description}
          >
            <RichTextEditor
              id="description"
              value={form.description}
              onChange={(html) => set("description", html)}
              placeholder="What the project does and what you built."
            />
          </Field>

          <Field
            id="skills"
            label="Skills"
            hint="Enter or comma to add. These show as tags on the card."
            error={errors.skills}
          >
            <TagInput
              id="skills"
              value={form.skills}
              onChange={(value) => set("skills", value)}
              placeholder="React, Express, MongoDB…"
            />
          </Field>
        </div>
      </AdminCard>

      <AdminCard title="Links">
        <div className="space-y-4">
          <Field id="liveLink" label="Live site" error={errors.liveLink}>
            <Input
              id="liveLink"
              value={form.liveLink}
              onChange={(event) => set("liveLink", event.target.value)}
              placeholder="https://example.com"
            />
          </Field>

          <FieldRow>
            <Field
              id="clientLink"
              label="Client repo"
              error={errors.clientLink}
            >
              <Input
                id="clientLink"
                value={form.clientLink}
                onChange={(event) => set("clientLink", event.target.value)}
                placeholder="https://github.com/…"
              />
            </Field>

            <Field
              id="serverLink"
              label="Server repo"
              error={errors.serverLink}
            >
              <Input
                id="serverLink"
                value={form.serverLink}
                onChange={(event) => set("serverLink", event.target.value)}
                placeholder="Optional"
              />
            </Field>
          </FieldRow>
        </div>
      </AdminCard>

      <AdminCard
        title="Project media"
        description="Choose the cover visitors see on the homepage, project cards and details."
      >
        <fieldset disabled={pending || uploading} className="min-w-0 space-y-6">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Cover type">
            {(["image", "video"] as const).map((kind) => (
              <Button
                key={kind}
                type="button"
                variant={form.coverType === kind ? "gradient" : "outline"}
                aria-pressed={form.coverType === kind}
                onClick={() => {
                  set("coverType", kind);
                  setUploadError("");
                }}
              >
                {kind === "image" ? "Image" : "Video"}
              </Button>
            ))}
          </div>

          {form.coverType === "video" && (
            <Field
              id="coverVideo"
              label="Cover video"
              hint={`MP4, MOV or WebM up to ${MAX_VIDEO_MB} MB. Plays muted on repeat when visible. A short landscape clip works best.`}
              error={uploadError || errors.coverVideo}
            >
              <input
                id="coverVideo"
                type="file"
                accept=".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime"
                className="block w-full text-sm text-muted-foreground file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-border file:bg-panel-strong file:px-4 file:py-2 file:text-foreground"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void chooseVideo(file);
                }}
              />
              {form.coverVideo && (
                <div className="space-y-2">
                  <video
                    key={form.coverVideo}
                    src={videoPlaybackUrl(form.coverVideo)}
                    className="aspect-video w-full max-w-lg rounded-xl bg-black object-contain"
                    aria-label="Cover video preview"
                    controls
                    muted
                    loop
                    playsInline
                  />
                  <Button
                    variant="outline"
                    type="button"
                    size="sm"
                    onClick={() => {
                      setForm((current) => ({ ...current, coverType: "image", coverVideo: "" }));
                      setUploadError("");
                    }}
                  >
                    Remove video
                  </Button>
                </div>
              )}
            </Field>
          )}

          <Field
            id="cover-image"
            label={form.coverType === "video" ? "Fallback image (optional)" : "Cover image"}
            error={errors.PhotoUrl}
          >
            <ImageUploader
              id="cover-image"
              disabled={pending || uploading}
              value={form.PhotoUrl ? [form.PhotoUrl] : []}
              onChange={(urls) => set("PhotoUrl", urls[0] ?? "")}
              label="cover"
              onUploadChange={setUploading}
            />
          </Field>

          <Field id="project-gallery" label="Screenshot gallery" error={errors.projectSS}>
            <ImageUploader
              id="project-gallery"
              disabled={pending || uploading}
              value={form.projectSS}
              onChange={(urls) => set("projectSS", urls)}
              multiple
              label="screenshots"
              onUploadChange={setUploading}
              activeCover={form.coverType === "image" ? form.PhotoUrl || form.projectSS[0] : ""}
              onMakeCover={(url) => {
                setForm((current) => ({ ...current, PhotoUrl: url, coverType: "image" }));
                setUploadError("");
              }}
            />
          </Field>
          {uploading && <p role="status" className="text-sm text-cyan-brand">Uploading media…</p>}
        </fieldset>
      </AdminCard>

      <AdminCard title="Classification">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" error={errors.category}>
            <Select
              value={form.category}
              onValueChange={(value) =>
                set("category", value as ProjectCategory)
              }
            >
              <SelectTrigger aria-label="Category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PROJECT_CATEGORIES.map((category) => (
                  <SelectItem key={category} value={category}>
                    {PROJECT_CATEGORY_LABELS[category]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Status" hint="Featured projects appear first within their technology group." error={errors.status}>
            <Select
              value={form.status}
              onValueChange={(value) =>
                set("status", value as FormState["status"])
              }
            >
              <SelectTrigger aria-label="Status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="special">Featured</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
      </AdminCard>

      <div className="flex flex-wrap gap-2.5">
        <Button type="submit" variant="gradient" size="lg" disabled={pending || uploading}>
          {pending ? (
            <>
              <LoaderIcon className="animate-spin" />
              Saving
            </>
          ) : (
            <>
              <SaveIcon />
              {isEdit ? "Save changes" : "Create project"}
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="lg"
          onClick={() => router.push("/admin/projects")}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
