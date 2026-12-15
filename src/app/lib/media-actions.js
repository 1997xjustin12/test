"use server";

import { cookies, headers } from "next/headers";
import { updateTag } from "next/cache";
import { getAdminUser, isDevBypass } from "@/app/lib/admin-auth";
import { MEDIA_MAX_BYTES, MEDIA_TAG, MediaError, formatBytes, isMediaConfigured, uploadMediaFile } from "@/app/lib/media";

/**
 * Uploads one file to the media library. Used by the Media page's uploader and
 * by the media picker, which both send files one at a time so each shows its
 * own progress and its own error.
 *
 * Server Actions are reachable by a direct POST, so this checks the admin
 * session itself (the proxy and layout only guard pages). Next.js already
 * refuses actions from another origin.
 *
 * Returns { ok: true, file } or { ok: false, error } — never throws to the
 * client, so a rejected file is a message, not an error page.
 */
export async function uploadMedia(formData) {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const isAdmin =
    isDevBypass(headerStore.get("host")) || Boolean(await getAdminUser({ cookies: cookieStore }));
  if (!isAdmin) return { ok: false, error: "Your admin session has expired. Sign in again." };

  if (!isMediaConfigured()) {
    return { ok: false, error: "The media library isn't connected on this store yet, so files can't be uploaded." };
  }

  const file = formData.get("file");
  if (!file || typeof file === "string" || !file.size) {
    return { ok: false, error: "Choose a file to upload." };
  }
  if (file.size > MEDIA_MAX_BYTES) {
    return { ok: false, error: `${file.name} is ${formatBytes(file.size)}; the limit is ${formatBytes(MEDIA_MAX_BYTES)}.` };
  }

  try {
    const stored = await uploadMediaFile(file);
    updateTag(MEDIA_TAG);
    return { ok: true, file: stored };
  } catch (error) {
    console.error("[media] upload failed:", error?.code || "", error?.message || error);
    const message =
      error instanceof MediaError
        ? error.message
        : error?.name === "TimeoutError"
          ? "The file service took too long to answer. Try again."
          : "The upload failed. Try again.";
    return { ok: false, error: message };
  }
}
