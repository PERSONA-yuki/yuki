import "server-only";
import { demoCharacter, demoCharacters, demoFortune, demoGeneratorPools, demoSettings } from "./demo";
import { compareKo } from "./hangul";
import { hasSupabase, mediaUrl } from "./supabase/env";
import { createClient } from "./supabase/server";
import type { CharacterDetail, CharacterSummary, Pools, SiteSettings } from "./types";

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
  updated_at: string | null; worlds: { name: string } | null;
};

const SUMMARY_COLUMNS =
  "id, oc_number, slug, category, name, aliases, english_name, one_line, accent_color, thumbnail_path, profile_image_path, updated_at, worlds(name)";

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
