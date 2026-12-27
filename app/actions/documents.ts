"use server";

import { refresh } from "next/cache";
import { extractDocument } from "@/lib/document-extract";
import { docTypeMeta, isDocType, MAX_FILE_BYTES } from "@/lib/documents";
import { ensureProfile, saveDocument } from "@/lib/student-store";
import { getCurrentUser } from "@/lib/supabase-auth";

// Server Action for the document upload boxes at /portal (components/portal/document-upload.tsx).
// Takes 1 file, checks its type and size, has Gemini read it, then saves the extracted information
// to the profile. The browser never calls Supabase or Gemini directly.
// Whether a document is valid or must be resubmitted is computed on display (checkProfile in lib/documents.ts),
// so errors here only mean the file could NOT be processed (wrong format, too large, Gemini failed...).
// Anyone can call this with a direct POST, so sign-in and all input are checked again here.

export type UploadResult = { ok: true } | { ok: false; error: string };

/** Detects the file type from its first bytes; the file extension and the browser's `file.type` are not trusted. */
function sniffMimeType(bytes: Uint8Array): string | null {
  const starts = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (starts(0x25, 0x50, 0x44, 0x46)) return "application/pdf"; // %PDF
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0x89, 0x50, 0x4e, 0x47)) return "image/png";
  if (starts(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

export async function uploadDocument(formData: FormData): Promise<UploadResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Your session has expired. Please reload the page to sign in again." };

  const type = formData.get("docType");
  const file = formData.get("file");
  if (!isDocType(type) || !(file instanceof File)) {
    return { ok: false, error: "Invalid request data." };
  }
  const meta = docTypeMeta[type];

  if (file.size === 0) return { ok: false, error: "The file is empty. Please choose another one." };
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, error: "The file is larger than 4 MB. Please compress it or scan/photograph it at a lower resolution." };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = sniffMimeType(bytes);
  if (meta.kind === "pdf" && mimeType !== "application/pdf") {
    return { ok: false, error: "The transcript must be a PDF file." };
  }
  if (meta.kind === "image" && !mimeType?.startsWith("image/")) {
    return { ok: false, error: "This document must be a JPG, PNG or WEBP image." };
  }

  // Remove control characters and paths from the file name; it is only used for display.
  const fileName =
    (file.name.split(/[\\/]/).pop() ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 255) ||
    (meta.kind === "pdf" ? "transcript.pdf" : "photo.jpg");

  let data;
  try {
    data = await extractDocument(type, { bytes, mimeType: mimeType! });
  } catch (error) {
    console.error("Gemini error:", error);
    return {
      ok: false,
      error: "The document reader is overloaded, so this file was not processed. Please try again in a few minutes.",
    };
  }

  try {
    await ensureProfile(user.id);
    await saveDocument(user.id, type, fileName, data);
  } catch (error) {
    console.error("Supabase error:", error);
    return { ok: false, error: "The document could not be saved. Please try again." };
  }

  // Reload /portal to show the new status and information.
  refresh();
  return { ok: true };
}
