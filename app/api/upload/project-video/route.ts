import { z } from "zod";

import { jsonOk, parseBody, route } from "@/lib/api";
import { signedProjectVideoUpload } from "@/lib/cloudinary";
import { MAX_VIDEO_BYTES, VIDEO_FORMATS } from "@/lib/project-media";

const requestSchema = z.object({
  bytes: z.number().int().positive().max(MAX_VIDEO_BYTES),
  extension: z.enum(VIDEO_FORMATS),
});

// Only the signed upload parameters go through Vercel. Send the file directly
// to Cloudinary, with a fresh asset id that cannot overwrite an existing video.
export const POST = route(async (request: Request) => {
  await parseBody(request, requestSchema);
  return jsonOk(signedProjectVideoUpload(), { headers: { "Cache-Control": "no-store" } });
}, { admin: true });
