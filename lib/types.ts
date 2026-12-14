export type Category = "owner" | "oc" | "community";

export interface CharacterSummary {
  id: string;
  ocNumber: string;
  slug: string;
  category: Category;
  name: string;
  aliases: string[];
  englishName: string | null;
  oneLine: string | null;
  accentColor: string | null;
  thumbnail: string | null;
  worldName: string | null;
  worldSlug: string | null;
  documented: boolean;
  updatedAt: string | null;
}

export interface Row { label: string; value: string }

export interface CharacterDetail extends CharacterSummary {
  codename: string | null;
  type: string | null;
  quote: string | null;
  tagline: string | null;
  keywords: string[];
  profileImage: string | null;
  birthday: string | null;
  sections: { key: string; title: string; rows: Row[] }[];
  variants: { name: string; summary: string; profile: Row[] }[];
  relations: { name: string; slug: string | null; label: string; description: string }[];
  gallery: { src: string; caption: string | null }[];
  revisions: { date: string; summary: string }[];
  createdAt: string | null;
}

export interface SiteSettings {
  siteTitle: string;
  subtitle: string;
  mainLine: string;
  ownerName: string;
  logoImage: string | null;
  titleImage: string | null;
  bannerImage: string | null;
  bannerCredit: string | null;
  intro: string | null;
  noticeBody: string | null;
  noticeNg: string | null;
  bgmTitle: string | null;
  bgmArtist: string | null;
  bgmSrc: string | null;
}

export interface Pools {
  [pool: string]: { value: string; extra?: string | null }[];
}

/** 클라이언트 컴포넌트(오늘의 캐릭터·운세)에 넘기는 가벼운 요약 */
export type CharacterPick = Pick<CharacterSummary,
  "ocNumber" | "slug" | "name" | "category" | "aliases" | "englishName" | "oneLine" | "accentColor" | "thumbnail" | "worldName" | "documented">;

// ── 세계관 ──
export interface WorldSummary {
  id: string;
  slug: string;
  name: string;
  summary: string | null;
  cover: string | null;
  characterCount: number;
  chapterCount: number;
  updatedAt: string | null;
}

export interface WorldDetail extends WorldSummary {
  description: string | null;
  sections: { title: string; body: string }[];
  characters: CharacterSummary[];
}

// ── 관계 ──
/** 관계도의 한 끝. slug가 없으면 인명록 밖 인물(이름만 기록) */
export interface RelationNode {
  key: string;
  name: string;
  slug: string | null;
  ocNumber: string | null;
  oneLine: string | null;
  accentColor: string | null;
  thumbnail: string | null;
}
export interface RelationEdge {
  id: string;
  from: RelationNode;
  to: RelationNode;
  label: string;
  description: string;
}

// ── 갤러리 ──
export interface GalleryEntry {
  id: string;
  src: string;
  caption: string | null;
  kind: string | null;
  credit: string | null;
  drawnOn: string | null;
  character: { name: string; slug: string; ocNumber: string; accentColor: string | null };
}

// ── 기록 보관소 ──
export interface RevisionEntry {
  id: string;
  createdAt: string;
  summary: string;
  targetType: "character" | "world" | "site";
  target: { name: string; href: string; code: string | null } | null;
}
export interface ArchiveEntry {
  id: string;
  title: string;
  body: string;
  recordedOn: string | null;
  character: { name: string; slug: string; ocNumber: string } | null;
}
export interface NoticeEntry {
  id: string;
  kind: "notice" | "update";
  title: string;
  body: string;
  pinned: boolean;
  publishedAt: string;
}
export interface ArchiveData {
  revisions: RevisionEntry[];
  entries: ArchiveEntry[];
  notices: NoticeEntry[];
}
