// 기존 사이트 데이터 이전: data/legacy/archive-data.json → Supabase
// - base64 이미지를 Storage(media)에 업로드하고 경로로 저장
// - 사이트 설정, 세계관, 캐릭터(임보나) 프로필·갤러리·관계, 프롬프트(비공개 테이블)
// - 놀이터 단어 목록(data/seed/pools.json)
// 사용: npm run import:names 다음에 npm run migrate:legacy  (여러 번 실행해도 덮어쓰기)
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL 과 SUPABASE_SERVICE_ROLE_KEY 가 필요해요 (.env.local 참고).");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const legacy = JSON.parse(fs.readFileSync(new URL("../data/legacy/archive-data.json", import.meta.url), "utf8"));
const pools = JSON.parse(fs.readFileSync(new URL("../data/seed/pools.json", import.meta.url), "utf8"));

const must = ({ data, error }) => { if (error) throw error; return data; };
const clean = (v) => (typeof v === "string" && v.trim() && !["-", "."].includes(v.trim()) ? v.trim() : null);

/** data URL이면 Storage에 올리고 경로 반환, 일반 URL/경로면 그대로 */
async function upload(src, path) {
  if (!src) return null;
  const m = /^data:([^;]+);base64,(.+)$/.exec(src);
  if (!m) return src;
  const ext = m[1].split("/")[1]?.replace("jpeg", "jpg") ?? "bin";
  const full = `${path}.${ext}`;
  must(await db.storage.from("media").upload(full, Buffer.from(m[2], "base64"), { contentType: m[1], upsert: true }));
  console.log("  업로드", full);
  return full;
}

// 1) 사이트 설정
const h = legacy.home ?? {};
console.log("사이트 설정");
must(await db.from("site_settings").update({
  intro: clean(h.intro),
  notice_body: clean(h.noticeBody),
  notice_ng: clean(h.noticeRightBody),
  banner_image_path: await upload(h.bannerUrl, "site/banner"),
  banner_credit: "illust. Ublanc",
  bgm_title: clean(h.bgmTitle),
  bgm_artist: clean(h.bgmArtist),
  bgm_path: clean(h.bgmUrl),
  sns_links: [1, 2, 3, 4].map((i) => ({ label: clean(h[`sns${i}Label`]), url: clean(h[`sns${i}Url`]) })).filter((s) => s.label && s.url),
}).eq("id", 1));

// 2) 세계관
const worldIds = new Map();
for (const [i, w] of (legacy.worlds ?? []).entries()) {
  console.log("세계관", w.name);
  const slug = (w.id || `world-${i + 1}`).toLowerCase();
  const row = must(await db.from("worlds").upsert({
    slug, name: w.name, summary: clean(w.summary), description: clean(w.description),
    cover_image_path: await upload(w.image, `worlds/${slug}/cover`), status: "published", sort_order: i,
  }, { onConflict: "slug" }).select("id").single());
  worldIds.set(w.name, row.id);
  must(await db.from("world_sections").delete().eq("world_id", row.id));
  const sections = Object.entries(w.details ?? {}).filter(([, v]) => clean(v))
    .map(([title, body], n) => ({ world_id: row.id, title, body: body.trim(), sort_order: n }));
  if (sections.length) must(await db.from("world_sections").insert(sections));
}
const onlyWorld = worldIds.size === 1 ? [...worldIds.values()][0] : null;

// 3) 캐릭터 — 기존 사이트의 캐릭터는 OC-001(임보나)부터 순서대로 대응
const SECTIONS = { basicProfile: "basic", appearance: "appearance", personality: "personality", ability: "ability", story: "story" };
for (const [i, c] of (legacy.characters ?? []).entries()) {
  const ocNumber = `OC-${String(i + 1).padStart(3, "0")}`;
  console.log("캐릭터", ocNumber, c.name);
  const slug = ocNumber.toLowerCase();
  const birthday = /(\d{1,2})\s*월\s*(\d{1,2})\s*일/.exec(c.basicProfile?.["생일"] ?? "");
  const row = must(await db.from("characters").upsert({
    oc_number: ocNumber, slug, category: "oc", name: c.name,
    aliases: [c.englishName, c.codename].filter(Boolean),
    english_name: clean(c.englishName), codename: clean(c.codename), type: clean(c.type),
    tagline: clean(c.tagline), quote: clean(c.quote), keywords: c.keywords ?? [],
    one_line: [clean(c.tagline), clean(c.type)].filter(Boolean).join(". ") || null,
    accent_color: clean(c.accentColor),
    world_id: worldIds.get(c.world) ?? onlyWorld,
    birthday_month: birthday ? Number(birthday[1]) : null,
    birthday_day: birthday ? Number(birthday[2]) : null,
    thumbnail_path: await upload(c.thumbnail, `characters/${slug}/thumb`),
    profile_image_path: await upload(c.profileImage, `characters/${slug}/profile`),
    status: "published",
  }, { onConflict: "oc_number" }).select("id").single());
  const id = row.id;

  for (const t of ["character_fields", "gallery_items", "character_timeline", "character_relations", "character_prompts"]) {
    must(await db.from(t).delete().eq(t === "character_relations" ? "from_character_id" : "character_id", id));
  }
  const fields = Object.entries(SECTIONS).flatMap(([src, section]) =>
    Object.entries(c[src] ?? {}).filter(([, v]) => clean(v))
      .map(([label, value], n) => ({ character_id: id, section, label, value: value.trim(), sort_order: n })));
  if (fields.length) must(await db.from("character_fields").insert(fields));

  const gallery = [];
  for (const [n, g] of (c.gallery ?? []).entries()) {
    gallery.push({ character_id: id, image_path: await upload(g.url, `characters/${slug}/gallery-${n + 1}`), kind: clean(g.type), drawn_on: clean(g.date)?.replaceAll(".", "-") ?? null, sort_order: n });
  }
  if (gallery.length) must(await db.from("gallery_items").insert(gallery));

  const timeline = (c.timeline ?? []).map((t, n) => ({ character_id: id, date_label: t.date ?? t.year ?? null, title: t.title ?? t.event ?? "", body: t.description ?? "", sort_order: n }));
  if (timeline.length) must(await db.from("character_timeline").insert(timeline));

  const relations = (c.relationships ?? []).map((r, n) => ({ from_character_id: id, to_name: r.name ?? r.characterId ?? "?", label: r.relation ?? r.type ?? "", description: r.description ?? "", sort_order: n }));
  // 기존 사이트에 없던 관계(오너 확인): 임보나 → 우준희 "바보 토끼"
  if (ocNumber === "OC-001" && !relations.some((r) => r.to_name === "우준희")) {
    relations.push({ from_character_id: id, to_name: "우준희", label: "바보 토끼", description: "", sort_order: relations.length });
  }
  if (relations.length) must(await db.from("character_relations").insert(relations));

  // 🔒 프롬프트: 비공개 테이블로만
  const prompts = (c.prompts ?? []).map((p) => ({
    character_id: id, category: p.category, title: p.title ?? "", platform: p.platform, prompt: p.prompt ?? "",
    negative_prompt: p.negativePrompt, model: p.model, sampler: p.sampler, steps: p.steps, cfg: p.cfg, seed: p.seed, memo: p.memo,
  }));
  if (prompts.length) must(await db.from("character_prompts").insert(prompts));

  must(await db.from("revisions").insert({ target_type: "character", target_id: id, summary: "기존 사이트에서 이전" }));
}

// 4) 놀이터 단어 목록 (비어 있을 때만)
const { count } = await db.from("generator_pools").select("id", { count: "exact", head: true });
if (!count) {
  console.log("놀이터 단어 목록");
  const gen = Object.entries(pools.generator).flatMap(([pool, arr]) => arr.map((v) => ({ pool, value: v.value, extra: v.extra ?? null })));
  must(await db.from("generator_pools").insert(gen));
  const fortune = [
    ...pools.fortune.line.map((v) => ({ kind: "line", value: v.value })),
    ...pools.fortune.keyword.map((v) => ({ kind: "keyword", value: v.value })),
    ...pools.generator.color.map((v) => ({ kind: "color", value: v.value, extra: v.extra })),
    ...pools.generator.motif.map((v) => ({ kind: "motif", value: v.value })),
  ];
  must(await db.from("fortune_lines").insert(fortune));
}
console.log("완료");
