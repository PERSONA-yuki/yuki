import "server-only";
import {
  demoArchive, demoCharacter, demoCharacters, demoFortune, demoGallery, demoGeneratorPools, demoRelations, demoSettings,
  demoWorld, demoWorlds,
} from "./demo";
import { compareKo } from "./hangul";
import { hasSupabase, mediaUrl } from "./supabase/env";
import { createClient } from "./supabase/server";
import type {
  ArchiveData, CharacterDetail, CharacterSummary, GalleryEntry, Pools, RelationEdge, RelationNode, SiteSettings,
  WorldDetail, WorldSummary,
} from "./types";

const SECTION_TITLES: Record<string, string> = {
  basic: "프로필", appearance: "외형", personality: "성격", ability: "능력", story: "이야기",
};

/** OC-000(오너캐) → OC → 커뮤 순, 같은 분류 안에서는 번호순 */
export function byNumber(a: CharacterSummary, b: CharacterSummary) {
  const rank = { owner: 0, oc: 1, community: 2 } as const;
  return rank[a.category] - rank[b.category] || a.ocNumber.localeCompare(b.ocNumber);
}
export function byName(a: CharacterSummary, b: CharacterSummary) {
  if (a.category === "owner" || b.category === "owner") return byNumber(a, b);
  return compareKo(a.name, b.name);
}

export async function getSettings(): Promise<SiteSettings> {
  if (!hasSupabase) return demoSettings;
  const supabase = await createClient();
  const { data } = await supabase.from("site_settings").select("*").eq("id", 1).maybeSingle();
  if (!data) return demoSettings;
  return {
    siteTitle: data.site_title,
    subtitle: data.subtitle,
    mainLine: data.main_line,
    ownerName: data.owner_name,
    logoImage: mediaUrl(data.logo_image_path),
    titleImage: mediaUrl(data.title_image_path),
    bannerImage: mediaUrl(data.banner_image_path) ?? demoSettings.bannerImage,
    bannerCredit: data.banner_credit,
    intro: data.intro,
    noticeBody: data.notice_body,
    noticeNg: data.notice_ng,
    bgmTitle: data.bgm_title,
    bgmArtist: data.bgm_artist,
    bgmSrc: mediaUrl(data.bgm_path) ?? demoSettings.bgmSrc,
  };
}

type CharRow = {
  id: string; oc_number: string; slug: string; category: CharacterSummary["category"];
  name: string; aliases: string[] | null; english_name: string | null; one_line: string | null;
  accent_color: string | null; thumbnail_path: string | null; profile_image_path: string | null;
  updated_at: string | null; worlds: { name: string; slug: string } | null;
};

const SUMMARY_COLUMNS =
  "id, oc_number, slug, category, name, aliases, english_name, one_line, accent_color, thumbnail_path, profile_image_path, updated_at, worlds(name, slug)";

function toSummary(r: CharRow): CharacterSummary {
  return {
    id: r.id,
    ocNumber: r.oc_number,
    slug: r.slug,
    category: r.category,
    name: r.name,
    aliases: r.aliases ?? [],
    englishName: r.english_name,
    oneLine: r.one_line,
    accentColor: r.accent_color,
    thumbnail: mediaUrl(r.thumbnail_path ?? r.profile_image_path),
    worldName: r.worlds?.name ?? null,
    worldSlug: r.worlds?.slug ?? null,
    documented: Boolean(r.one_line || r.thumbnail_path || r.profile_image_path),
    updatedAt: r.updated_at,
  };
}

export async function getCharacters(): Promise<CharacterSummary[]> {
  if (!hasSupabase) return [...demoCharacters()].sort(byNumber);
  const supabase = await createClient();
  const { data, error } = await supabase.from("characters").select(SUMMARY_COLUMNS).limit(5000);
  if (error || !data) return [];
  return (data as unknown as CharRow[]).map(toSummary).sort(byNumber);
}

export async function getCharacter(slug: string): Promise<CharacterDetail | null> {
  if (!hasSupabase) return demoCharacter(slug);
  const supabase = await createClient();
  const { data: c } = await supabase
    .from("characters")
    .select(`${SUMMARY_COLUMNS}, codename, type, quote, tagline, keywords, birthday_month, birthday_day, created_at`)
    .eq("slug", slug)
    .maybeSingle();
  if (!c) return null;
  const id = c.id as string;
  const [fields, variants, relations, gallery, revisions] = await Promise.all([
    supabase.from("character_fields").select("section,label,value,sort_order").eq("character_id", id).order("sort_order"),
    supabase.from("character_variants").select("name,summary,profile").eq("character_id", id).order("sort_order"),
    supabase.from("character_relations").select("label,description,to_name,to:characters!character_relations_to_character_id_fkey(name,slug)").eq("from_character_id", id).order("sort_order"),
    supabase.from("gallery_items").select("image_path,caption").eq("character_id", id).order("sort_order"),
    supabase.from("revisions").select("summary,created_at").eq("target_type", "character").eq("target_id", id).order("created_at", { ascending: false }).limit(10),
  ]);

  const sections = Object.keys(SECTION_TITLES)
    .map((key) => ({
      key,
      title: SECTION_TITLES[key],
      rows: (fields.data ?? [])
        .filter((f) => f.section === key && f.value && f.value.trim() && !["-", "."].includes(f.value.trim()))
        .map((f) => ({ label: f.label, value: f.value })),
    }))
    .filter((s) => s.rows.length > 0); // 빈 항목은 숨김

  const summary = toSummary(c as unknown as CharRow);
  const bm = c.birthday_month as number | null;
  const bd = c.birthday_day as number | null;
  return {
    ...summary,
    codename: c.codename as string | null,
    type: c.type as string | null,
    quote: c.quote as string | null,
    tagline: c.tagline as string | null,
    keywords: (c.keywords as string[] | null) ?? [],
    profileImage: mediaUrl((c as unknown as CharRow).profile_image_path),
    birthday: bm && bd ? `${bm}월 ${bd}일` : null,
    sections,
    variants: (variants.data ?? []).map((v) => ({ name: v.name, summary: v.summary, profile: v.profile ?? [] })),
    relations: (relations.data ?? []).map((r) => {
      const to = r.to as unknown as { name: string; slug: string } | null;
      return { name: to?.name ?? r.to_name ?? "", slug: to?.slug ?? null, label: r.label, description: r.description };
    }),
    gallery: (gallery.data ?? []).map((g) => ({ src: mediaUrl(g.image_path)!, caption: g.caption })),
    revisions: (revisions.data ?? []).map((r) => ({ date: r.created_at.slice(0, 10), summary: r.summary })),
    createdAt: c.created_at as string | null,
  };
}

async function getPools(table: "generator_pools" | "fortune_lines", fallback: Pools): Promise<Pools> {
  if (!hasSupabase) return fallback;
  const supabase = await createClient();
  const key = table === "generator_pools" ? "pool" : "kind";
  const { data } = await supabase.from(table).select(`${key}, value, extra`).eq("is_active", true);
  if (!data || data.length === 0) return fallback;
  const pools: Pools = {};
  for (const row of data as Record<string, string>[]) (pools[row[key]] ??= []).push({ value: row.value, extra: row.extra });
  return { ...fallback, ...pools };
}

export const getGeneratorPools = () => getPools("generator_pools", demoGeneratorPools);
export const getFortunePools = () => getPools("fortune_lines", demoFortune);

// ─────────────────────────────────────────────
// 세계관 · 관계 · 갤러리 · 기록 보관소
// 관리자로 로그인한 채 공개 화면을 볼 때도 비공개가 섞이지 않도록 공개 조건을 쿼리에 직접 겁니다.
// ─────────────────────────────────────────────
type WorldRow = { id: string; slug: string; name: string; summary: string | null; description?: string | null; cover_image_path: string | null; updated_at: string | null };

function toWorld(w: WorldRow, count: number, chapters: number): WorldSummary {
  return {
    id: w.id, slug: w.slug, name: w.name, summary: w.summary, cover: mediaUrl(w.cover_image_path),
    characterCount: count, chapterCount: chapters, updatedAt: w.updated_at,
  };
}

export async function getWorlds(): Promise<WorldSummary[]> {
  if (!hasSupabase) return demoWorlds();
  const supabase = await createClient();
  const [{ data: worlds }, { data: chars }, { data: secs }] = await Promise.all([
    supabase.from("worlds").select("id, slug, name, summary, cover_image_path, updated_at").eq("status", "published").order("sort_order").order("name"),
    supabase.from("characters").select("world_id").eq("status", "published").not("world_id", "is", null).limit(5000),
    supabase.from("world_sections").select("world_id").eq("is_private", false).limit(5000),
  ]);
  const tally = (rows: { world_id: string }[] | null) => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) m.set(r.world_id, (m.get(r.world_id) ?? 0) + 1);
    return m;
  };
  const count = tally(chars);
  const chapters = tally(secs);
  return ((worlds ?? []) as WorldRow[]).map((w) => toWorld(w, count.get(w.id) ?? 0, chapters.get(w.id) ?? 0));
}

export async function getWorld(slug: string): Promise<WorldDetail | null> {
  if (!hasSupabase) return demoWorld(slug);
  const supabase = await createClient();
  const { data: w } = await supabase.from("worlds").select("id, slug, name, summary, description, cover_image_path, updated_at")
    .eq("slug", slug).eq("status", "published").maybeSingle();
  if (!w) return null;
  const [sections, chars] = await Promise.all([
    supabase.from("world_sections").select("title, body").eq("world_id", w.id).eq("is_private", false).order("sort_order"),
    supabase.from("characters").select(SUMMARY_COLUMNS).eq("world_id", w.id).eq("status", "published").limit(2000),
  ]);
  const characters = ((chars.data ?? []) as unknown as CharRow[]).map(toSummary).sort(byNumber);
  const secs = (sections.data ?? []).filter((x) => x.body?.trim() && !["-", "."].includes(x.body.trim()));
  return {
    ...toWorld(w as WorldRow, characters.length, secs.length),
    description: (w as WorldRow).description ?? null,
    sections: secs,
    characters,
  };
}

type RelChar = { id: string; name: string; slug: string; oc_number: string; one_line: string | null; accent_color: string | null; thumbnail_path: string | null; profile_image_path: string | null; status: string };
const REL_CHAR = "id, name, slug, oc_number, one_line, accent_color, thumbnail_path, profile_image_path, status";
const relNode = (c: RelChar): RelationNode => ({
  key: c.id, name: c.name, slug: c.slug, ocNumber: c.oc_number, oneLine: c.one_line, accentColor: c.accent_color,
  thumbnail: mediaUrl(c.thumbnail_path ?? c.profile_image_path),
});

export async function getRelations(): Promise<RelationEdge[]> {
  if (!hasSupabase) return demoRelations();
  const supabase = await createClient();
  const { data } = await supabase.from("character_relations")
    .select(`id, label, description, to_name, sort_order, from:characters!character_relations_from_character_id_fkey(${REL_CHAR}), to:characters!character_relations_to_character_id_fkey(${REL_CHAR})`)
    .eq("is_private", false).order("sort_order");
  const out: RelationEdge[] = [];
  for (const r of data ?? []) {
    const from = r.from as unknown as RelChar | null;
    const to = r.to as unknown as RelChar | null;
    if (!from || from.status !== "published") continue;
    if (to && to.status !== "published") continue;
    const toName = to?.name ?? r.to_name?.trim();
    if (!toName) continue;
    out.push({
      id: r.id, label: r.label ?? "", description: r.description ?? "",
      from: relNode(from),
      to: to ? relNode(to) : { key: `name:${toName}`, name: toName, slug: null, ocNumber: null, oneLine: null, accentColor: null, thumbnail: null },
    });
  }
  return out.sort((a, b) => (a.from.ocNumber ?? "").localeCompare(b.from.ocNumber ?? ""));
}

export async function getGallery(): Promise<GalleryEntry[]> {
  if (!hasSupabase) return demoGallery();
  const supabase = await createClient();
  const { data } = await supabase.from("gallery_items")
    .select("id, image_path, caption, kind, credit, drawn_on, sort_order, characters(name, slug, oc_number, accent_color, status)")
    .eq("status", "published").limit(3000);
  type G = { id: string; image_path: string; caption: string | null; kind: string | null; credit: string | null; drawn_on: string | null; sort_order: number;
    characters: { name: string; slug: string; oc_number: string; accent_color: string | null; status: string } | null };
  return ((data ?? []) as unknown as G[])
    .filter((g) => g.characters?.status === "published")
    // 최근에 그린 것부터, 날짜가 없으면 뒤로 (같은 날은 캐릭터 번호 → 문서 순서)
    .sort((a, b) => (b.drawn_on ?? "").localeCompare(a.drawn_on ?? "") || a.characters!.oc_number.localeCompare(b.characters!.oc_number) || a.sort_order - b.sort_order)
    .map((g) => ({
      id: g.id, src: mediaUrl(g.image_path)!, caption: g.caption, kind: g.kind, credit: g.credit, drawnOn: g.drawn_on,
      character: { name: g.characters!.name, slug: g.characters!.slug, ocNumber: g.characters!.oc_number, accentColor: g.characters!.accent_color },
    }));
}

export async function getArchive(): Promise<ArchiveData> {
  if (!hasSupabase) return demoArchive();
  const supabase = await createClient();
  const [revs, entries, notices] = await Promise.all([
    supabase.from("revisions").select("id, target_type, target_id, summary, created_at").order("created_at", { ascending: false }).limit(400),
    supabase.from("archive_entries").select("id, title, body, recorded_on, characters(name, slug, oc_number, status)").eq("status", "published").order("recorded_on", { ascending: false, nullsFirst: false }),
    supabase.from("notices").select("id, kind, title, body, is_pinned, published_at").eq("status", "published").order("published_at", { ascending: false }).limit(100),
  ]);
  const rv = revs.data ?? [];
  const ids = (t: string) => [...new Set(rv.filter((r) => r.target_type === t && r.target_id).map((r) => r.target_id as string))];
  const [cs, ws] = await Promise.all([
    ids("character").length ? supabase.from("characters").select("id, name, slug, oc_number").eq("status", "published").in("id", ids("character")) : Promise.resolve({ data: [] }),
    ids("world").length ? supabase.from("worlds").select("id, name, slug").eq("status", "published").in("id", ids("world")) : Promise.resolve({ data: [] }),
  ]);
  const cmap = new Map((cs.data ?? []).map((c: { id: string; name: string; slug: string; oc_number: string }) => [c.id, c]));
  const wmap = new Map((ws.data ?? []).map((w: { id: string; name: string; slug: string }) => [w.id, w]));
  type E = { id: string; title: string; body: string; recorded_on: string | null; characters: { name: string; slug: string; oc_number: string; status: string } | null };
  return {
    revisions: rv
      // 비공개 문서의 이력은 대상이 보이지 않으면 감춥니다 (사이트 전체 기록은 그대로)
      .filter((r) => r.target_type === "site" || !r.target_id || (r.target_type === "character" ? cmap.has(r.target_id) : wmap.has(r.target_id)))
      .map((r) => {
        const c = r.target_type === "character" && r.target_id ? cmap.get(r.target_id) : undefined;
        const w = r.target_type === "world" && r.target_id ? wmap.get(r.target_id) : undefined;
        return {
          id: r.id, createdAt: r.created_at, summary: r.summary, targetType: r.target_type,
          target: c ? { name: c.name, href: `/characters/${c.slug}`, code: c.oc_number } : w ? { name: w.name, href: `/worlds/${w.slug}`, code: null } : null,
        };
      }),
    entries: ((entries.data ?? []) as unknown as E[]).map((e) => ({
      id: e.id, title: e.title, body: e.body ?? "", recordedOn: e.recorded_on,
      character: e.characters && e.characters.status === "published" ? { name: e.characters.name, slug: e.characters.slug, ocNumber: e.characters.oc_number } : null,
    })),
    notices: (notices.data ?? []).map((n) => ({ id: n.id, kind: n.kind, title: n.title, body: n.body ?? "", pinned: n.is_pinned, publishedAt: n.published_at })),
  };
}
