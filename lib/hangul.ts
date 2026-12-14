// 한글 초성 / 색인 그룹 유틸
const CHO = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
const DOUBLE: Record<string, string> = { "ㄲ": "ㄱ", "ㄸ": "ㄷ", "ㅃ": "ㅂ", "ㅆ": "ㅅ", "ㅉ": "ㅈ" };

export const INDEX_KO = ["ㄱ","ㄴ","ㄷ","ㄹ","ㅁ","ㅂ","ㅅ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
export const INDEX_EN = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

/** 문자열 첫 글자의 색인 그룹 (ㄱ~ㅎ, A~Z, #) */
export function indexKey(text: string): string {
  const ch = text.trim().charAt(0);
  if (!ch) return "#";
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) {
    const c = CHO[Math.floor((code - 0xac00) / 588)];
    return DOUBLE[c] ?? c;
  }
  const up = ch.toUpperCase();
  if (up >= "A" && up <= "Z") return up;
  return "#";
}

/** 문자열 전체 초성 (검색용: "ㅎㅋㅁ" → 히카미) */
export function chosung(text: string): string {
  let out = "";
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) out += CHO[Math.floor((code - 0xac00) / 588)];
    else if (ch !== " ") out += ch.toLowerCase();
  }
  return out;
}

const KO_COLLATOR = new Intl.Collator("ko");
export const compareKo = (a: string, b: string) => KO_COLLATOR.compare(a, b);

/** 검색 일치: 이름·별칭·번호, 초성 검색 지원 */
export function matches(query: string, fields: string[]): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const onlyCho = /^[ㄱ-ㅎ]+$/.test(q);
  return fields.some((f) => {
    const v = f.toLowerCase();
    if (v.replace(/\s/g, "").includes(q.replace(/\s/g, ""))) return true;
    return onlyCho && chosung(f).includes(q);
  });
}
