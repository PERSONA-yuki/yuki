// Supabase 연결 전 미리보기용 데모 데이터.
// 실제 운영에서는 DB 값이 우선하며, 문장·단어 목록은 관리자 화면에서 편집합니다.
import fs from "node:fs";
import path from "node:path";
import { parseNames, slugOf } from "./names.mjs";
import pools from "../data/seed/pools.json";
import worldSeed from "../data/seed/worlds.json";
import type {
  ArchiveData, CharacterDetail, CharacterSummary, GalleryEntry, Pools, RelationEdge, SiteSettings, WorldDetail, WorldSummary,
} from "./types";

export const demoSettings: SiteSettings = {
  siteTitle: "ATELIER NOCTURNE",
  subtitle: "Original Character Encyclopedia",
  mainLine: "문장과 문장 사이 피어난 파편",
  ownerName: "Ublanc",
  logoImage: null,
  titleImage: null,
  bannerImage: "/demo/banner.jpg",
  bannerCredit: "illust. Ublanc",
  intro: "존재하지 않는 이들의 인명록. 흩어진 이름과 문장을 한곳에 모아 둡니다.",
  noticeBody: "우리 좋아하는 것만 하기 바쁘잖아요? 트위터는 종합 계정입니다. 탐둬 마리모로 두셔도 물지는 않습니다. 가끔 괴도 할 뿐.",
  noticeNg: "남들이 싫어하는 건 저도 싫어합니다. 특히 강요는 더더욱.",
  bgmTitle: "쭌뽀",
  bgmArtist: "랍저님",
  bgmSrc: "/audio/jjunbbo-theme.mp3",
};

const IM_BONA: Partial<CharacterDetail> = {
  englishName: "IM BO NA",
  codename: "NYRA",
  type: "B급 가이드",
  oneLine: "까칠 고양이. B급 가이드.",
  tagline: "까칠 고양이",
  quote: "바보 토끼는 조용히 해",
  keywords: ["고양이-가이드"],
  accentColor: "#8a1fa8",
  thumbnail: "/demo/im-bona-thumb.jpg",
  profileImage: "/demo/im-bona-profile.jpg",
  worldName: "LIMEN — 리멘",
  worldSlug: "limen",
  birthday: "3월 8일",
  documented: true,
  sections: [
    { key: "basic", title: "프로필", rows: [
      { label: "본명", value: "임보나" }, { label: "코드네임", value: "NYRA" },
      { label: "나이", value: "24" }, { label: "성별", value: "여성" },
      { label: "키", value: "158 cm" }, { label: "생일", value: "3월 8일" },
      { label: "등급", value: "B" },
    ] },
    { key: "appearance", title: "외형", rows: [
      { label: "외형", value: "마젠타에 가까운 붉은 머리, 보라색 눈, 고양이 입술" },
      { label: "평소 복장", value: "편안한 복장" },
      { label: "전투 복장", value: "화이트-블루 컬러의 테크웨어" },
      { label: "체향", value: "자몽 시트러스" },
    ] },
  ],
  relations: [{ name: "우준희", slug: null, label: "바보 토끼", description: "" }],
  variants: [],
  gallery: [
    { src: "/media/characters/oc-001/gallery-1.jpg", caption: "어린이날" },
    { src: "/media/characters/oc-001/gallery-2.jpg", caption: "호그와트 1학년" },
    { src: "/media/characters/oc-001/gallery-3.jpg", caption: "카지노 캣" },
  ],
  revisions: [],
};

let cache: CharacterSummary[] | null = null;

export function demoCharacters(): CharacterSummary[] {
  if (cache) return cache;
  const text = fs.readFileSync(path.join(process.cwd(), "data/seed/names.txt"), "utf8");
  cache = parseNames(text).map((c) => {
    const base: CharacterSummary = {
      id: c.ocNumber,
      ocNumber: c.ocNumber,
      slug: slugOf(c.ocNumber),
      category: c.category,
      name: c.name,
      aliases: c.aliases,
      englishName: c.category === "owner" ? "YUKI" : null,
      oneLine: c.category === "owner" ? "이 인명록의 주인." : null,
      accentColor: null,
      thumbnail: null,
      worldName: null,
      worldSlug: null,
      documented: false,
      updatedAt: null,
    };
    return c.name === "임보나" ? { ...base, ...IM_BONA, documented: true } as CharacterSummary : base;
  });
  return cache;
}

export function demoCharacter(slug: string): CharacterDetail | null {
  const c = demoCharacters().find((x) => x.slug === slug);
  if (!c) return null;
  const empty = {
    codename: null, type: null, quote: null, tagline: null, keywords: [], profileImage: null,
    birthday: null, sections: [], variants: [], relations: [], gallery: [], revisions: [], createdAt: null,
  };
  return c.name === "임보나" ? { ...empty, ...c, ...IM_BONA } as CharacterDetail : { ...empty, ...c };
}

// ── 놀이터 단어 목록 (data/seed/pools.json, 관리자 화면에서 편집 예정) ──
export const demoGeneratorPools: Pools = pools.generator;
export const demoFortune: Pools = {
  line: pools.fortune.line,
  keyword: pools.fortune.keyword,
  color: pools.generator.color,
  motif: pools.generator.motif,
};

// ── 세계관 · 관계 · 갤러리 · 기록 (data/seed/worlds.json = 기존 사이트 LIMEN 문서) ──
const DEMO_DATE = "2026-12-14T00:00:00+09:00";

function demoWorldCharacters(slug: string) {
  return demoCharacters().filter((c) => c.worldSlug === slug);
}

export function demoWorlds(): WorldSummary[] {
  return worldSeed.map((w) => ({
    id: w.slug, slug: w.slug, name: w.name, summary: w.summary, cover: w.cover,
    characterCount: demoWorldCharacters(w.slug).length, chapterCount: w.sections.length, updatedAt: DEMO_DATE,
  }));
}

export function demoWorld(slug: string): WorldDetail | null {
  const w = worldSeed.find((x) => x.slug === slug);
  if (!w) return null;
  const chars = demoWorldCharacters(slug);
  return {
    id: w.slug, slug: w.slug, name: w.name, summary: w.summary, cover: w.cover, characterCount: chars.length, chapterCount: w.sections.length,
    updatedAt: DEMO_DATE, description: w.description, sections: w.sections, characters: chars,
  };
}

export function demoRelations(): RelationEdge[] {
  const bona = demoCharacters().find((c) => c.name === "임보나")!;
  return [{
    id: "demo-rel-1",
    from: { key: bona.id, name: bona.name, slug: bona.slug, ocNumber: bona.ocNumber, oneLine: bona.oneLine, accentColor: bona.accentColor, thumbnail: bona.thumbnail },
    to: { key: "name:우준희", name: "우준희", slug: null, ocNumber: null, oneLine: null, accentColor: null, thumbnail: null },
    label: "바보 토끼",
    description: "",
  }];
}

export function demoGallery(): GalleryEntry[] {
  const bona = demoCharacters().find((c) => c.name === "임보나")!;
  const character = { name: bona.name, slug: bona.slug, ocNumber: bona.ocNumber, accentColor: "#8a1fa8" };
  return [
    { id: "g2", src: "/media/characters/oc-001/gallery-2.jpg", caption: "호그와트 1학년", kind: null, credit: null, drawnOn: "2026-07-29", character },
    { id: "g3", src: "/media/characters/oc-001/gallery-3.jpg", caption: "카지노 캣", kind: null, credit: null, drawnOn: "2026-07-29", character },
    { id: "g1", src: "/media/characters/oc-001/gallery-1.jpg", caption: "어린이날", kind: null, credit: null, drawnOn: "2026-05-05", character },
  ];
}

export function demoArchive(): ArchiveData {
  return {
    revisions: [
      { id: "r3", createdAt: DEMO_DATE, summary: "세계관 문서 이전", targetType: "world", target: { name: "LIMEN — 리멘", href: "/worlds/limen", code: null } },
      { id: "r2", createdAt: DEMO_DATE, summary: "기존 사이트에서 이전", targetType: "character", target: { name: "임보나", href: "/characters/oc-132", code: "OC-132" } },
      { id: "r1", createdAt: DEMO_DATE, summary: "인명록 이름 일괄 등록", targetType: "site", target: null },
    ],
    entries: [],
    notices: [],
  };
}
