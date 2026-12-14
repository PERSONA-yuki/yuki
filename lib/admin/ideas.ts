"use client";
import { db, logRevision } from "./client";

export type IdeaPayload = Record<string, { value: string; extra?: string | null }>;

export async function saveIdea(payload: IdeaPayload, memo?: string) {
  const { error } = await db().from("idea_drafts").insert({ payload, memo: memo || null });
  if (error) throw error;
}

/** 생성기 조합으로 새 OC 초안(비공개)을 만들고 id를 돌려줍니다. */
export async function ideaToCharacter(p: IdeaPayload, ideaId?: string): Promise<string> {
  const s = db();
  const { data: last } = await s.from("characters").select("oc_number").like("oc_number", "OC-%").order("oc_number", { ascending: false }).limit(1);
  const n = Number(last?.[0]?.oc_number?.slice(3) ?? 0) + 1;
  const no = `OC-${String(n).padStart(3, "0")}`;
  const v = (k: string) => p[k]?.value?.trim() || null;
  const { data, error } = await s.from("characters").insert({
    oc_number: no, slug: no.toLowerCase(), category: "oc", name: "이름 미정",
    one_line: v("concept"), type: v("role"), accent_color: p.color?.extra ?? null,
    keywords: [v("p1"), v("p2"), v("motif")].filter(Boolean), status: "draft",
  }).select("id").single();
  if (error) throw error;
  const fields = [
    v("p1") || v("p2") ? { section: "personality", label: "성격 키워드", value: [v("p1"), v("p2")].filter(Boolean).join(" · ") } : null,
    v("appearance") ? { section: "appearance", label: "외형 포인트", value: v("appearance")! } : null,
    v("motif") ? { section: "basic", label: "모티브", value: v("motif")! } : null,
    p.color ? { section: "basic", label: "퍼스널 컬러", value: p.color.value } : null,
  ].filter(Boolean).map((f, i) => ({ ...f!, character_id: data.id, sort_order: i }));
  if (fields.length) await s.from("character_fields").insert(fields);
  if (ideaId) await s.from("idea_drafts").update({ converted_character_id: data.id }).eq("id", ideaId);
  await logRevision("character", data.id, "OC 생성기에서 초안 생성");
  return data.id;
}
