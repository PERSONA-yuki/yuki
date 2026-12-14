export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
/** Supabase 연결값이 없으면 data/seed 의 데모 데이터로 화면을 그립니다. */
export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^(https?:|data:|\/)/.test(path)) return path;
  return `${SUPABASE_URL}/storage/v1/object/public/media/${path}`;
}
