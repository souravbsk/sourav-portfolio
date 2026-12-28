import { MAX_VIDEO_BYTES, MAX_VIDEO_MB, PROJECT_VIDEO_URL, VIDEO_FORMATS } from "@/lib/project-media";

/**
 * Thin client-side wrapper around the admin API. Every call goes through here
 * so error shapes (401, 409, 422 zod trees) are unpacked into one message the
 * forms can show, instead of each form re-implementing that.
 */
export class RequestError extends Error {
  status: number;
  fieldErrors: Record<string, string>;

  constructor(
    status: number,
    message: string,
    fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type ZodTree = {
  errors?: string[];
  properties?: Record<string, ZodTree>;
};

function flattenZodTree(tree: ZodTree | undefined) {
  const result: Record<string, string> = {};
  if (!tree?.properties) return result;

  for (const [field, value] of Object.entries(tree.properties)) {
    const first = value.errors?.[0];
    if (first) result[field] = first;
  }

  return result;
}

export async function apiRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers:
      init?.body instanceof FormData
        ? init.headers
        : { "Content-Type": "application/json", ...init?.headers },
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const details = payload?.details;

    const fieldErrors =
      details && typeof details === "object" && "properties" in details
        ? flattenZodTree(details as ZodTree)
        : details && typeof details === "object"
          ? (Object.fromEntries(
              Object.entries(details as Record<string, unknown>).map(
                ([key, value]) => [key, String(value)],
              ),
            ) as Record<string, string>)
          : {};

    throw new RequestError(
      response.status,
      response.status === 401
        ? "Your session expired. Sign in again."
        : (payload?.error ?? "Request failed"),
      fieldErrors,
    );
  }

  return payload as T;
}

export async function uploadImages(files: File[], folder?: string) {
  const form = new FormData();
  files.forEach((file) => form.append("file", file));
  if (folder) form.append("folder", folder);

  return apiRequest<{ url: string; urls: string[] }>("/api/upload", {
    method: "POST",
    body: form,
  });
}

export async function uploadProjectVideo(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (!VIDEO_FORMATS.some((format) => format === extension) || (file.type && !file.type.startsWith("video/"))) {
    throw new Error("Choose an MP4, MOV or WebM video.");
  }
  if (!file.size || file.size > MAX_VIDEO_BYTES) {
    throw new Error(`Choose a video up to ${MAX_VIDEO_MB} MB.`);
  }

  const { endpoint, fields } = await apiRequest<{
    endpoint: string;
    fields: Record<string, string>;
  }>("/api/upload/project-video", {
    method: "POST",
    body: JSON.stringify({ extension, bytes: file.size }),
  });
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) body.append(name, value);
  body.append("file", file);
  const response = await fetch(endpoint, { method: "POST", body });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.resource_type !== "video" || !PROJECT_VIDEO_URL.test(result?.secure_url ?? "") || !result.width) {
    throw new Error(result?.error?.message || "Cloudinary could not process this video.");
  }
  return result.secure_url as string;
}

export async function uploadResume(file: File) {
  const form = new FormData();
  form.append("file", file);

  return apiRequest<{ url: string }>("/api/resume", {
    method: "POST",
    body: form,
  });
}
