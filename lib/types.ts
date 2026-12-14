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
