import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { chatUser, fail } from "@/lib/chat-api";
import { allow } from "@/lib/rate-limit";
import { MAX_UPLOAD_BYTES, storageConfigured } from "@/lib/uploads";

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

// Foto para un mensaje, en la carpeta de quien la envía y con un nombre
// imposible de adivinar.
export async function POST(req: Request) {
  const user = await chatUser();
  if (user instanceof NextResponse) return user;
  if (!storageConfigured()) return fail("imageStorageOff", 503);

  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) return fail("noFile", 400);
  const extension = TYPES[file.type];
  if (!extension) return fail("imagesOnly", 400);
  if (file.size > MAX_UPLOAD_BYTES) return fail("imageTooBig", 400);
  if (!(await allow(`chat-photo:${user.me}`, 30, 600))) {
    return fail("tooManyChat", 429);
  }

  const blob = await put(`chat/${user.me}/${randomUUID()}.${extension}`, file, {
    access: "public",
  });
  return NextResponse.json({ url: blob.url });
}
