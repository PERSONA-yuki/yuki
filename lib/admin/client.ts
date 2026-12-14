"use client";
import { createClient } from "@/lib/supabase/client";

let client: ReturnType<typeof createClient> | null = null;
export const db = () => (client ??= createClient());

/** 이미지를 줄여서(긴 변 maxSide px, WebP) Storage media 버킷에 올리고 경로를 돌려줍니다. */
export async function uploadImage(file: File, folder: string, maxSide = 2000): Promise<string> {
  const blob = await shrink(file, maxSide);
  const path = `${folder}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}.webp`;
  const { error } = await db().storage.from("media").upload(path, blob, { contentType: "image/webp", upsert: false });
  if (error) throw error;
  return path;
}

async function shrink(file: File, maxSide: number): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("변환 실패"))), "image/webp", 0.86));
  } catch {
    return file; // 변환이 안 되는 형식(GIF 등)은 원본 그대로
  }
}

export async function logRevision(targetType: "character" | "world" | "site", targetId: string | null, summary: string) {
  await db().from("revisions").insert({ target_type: targetType, target_id: targetId, summary });
}

/** 이미지가 아닌 파일(BGM 등)을 그대로 올립니다. */
export async function uploadFile(file: File, folder: string): Promise<string> {
  const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${folder}/${Date.now().toString(36)}.${ext}`;
  const { error } = await db().storage.from("media").upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (error) throw error;
  return path;
}
