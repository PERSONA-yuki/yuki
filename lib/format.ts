// 화면 표기 도우미 (서버·클라이언트 공용)

/** 2026-12-14… → 2026.12.14 */
export const dotDate = (s: string | null | undefined) => (s ? s.slice(0, 10).replace(/-/g, ".") : null);

/** "LIMEN — 리멘" → { en: "LIMEN", ko: "리멘" } — 구분자가 없으면 이름 그대로 */
export function splitName(name: string): { en: string; ko: string | null } {
  const [a, b] = name.split(/\s+[—–-]\s+/);
  return b ? { en: a.trim(), ko: b.trim() } : { en: name, ko: null };
}

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** 본문 블록 나누기: 빈 줄 = 문단, "A · B · C" 한 줄 = 용어 목록, 짧은 첫 줄 + 본문 = 소제목 */
export type Block = { kind: "p"; lines: string[] } | { kind: "terms"; items: string[] } | { kind: "sub"; title: string; lines: string[] };
export function toBlocks(text: string | null | undefined): Block[] {
  if (!text) return [];
  return text.replace(/\r/g, "").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).map((b): Block => {
    const lines = b.split("\n").map((l) => l.trim()).filter(Boolean);
    const isTerms = (l: string) => l.includes(" · ") && l.split(" · ").every((x) => x.length <= 22) && !/[.다요]$/.test(l);
    if (lines.length === 1 && isTerms(lines[0])) return { kind: "terms", items: lines[0].split(" · ").map((x) => x.trim()) };
    if (lines.length > 1 && lines[0].length <= 24 && !/[.。!?다요]$/.test(lines[0])) return { kind: "sub", title: lines[0], lines: lines.slice(1) };
    return { kind: "p", lines };
  });
}
