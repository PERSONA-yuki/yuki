// data/seed/names.txt 파서 — 앱(데모 데이터)과 scripts/import-names.mjs가 함께 사용합니다.
// 형식: 세미콜론(;)으로 이름 구분, "이름|별칭, 별칭" , "===" 줄 아래는 커뮤 캐릭터.
// 번호는 마지막에 분류별 가나다순으로 다시 매깁니다.

/** @returns {{category:'owner'|'oc'|'community', ocNumber:string, name:string, aliases:string[]}[]} */
export function parseNames(text) {
  const [ocPart = "", communityPart = ""] = text.split(/^===\s*$/m);
  const out = [
    { category: "owner", ocNumber: "OC-000", name: "유키", aliases: ["YUKI"] },
    { category: "oc", ocNumber: "OC-001", name: "임보나", aliases: ["IM BO NA", "NYRA"] },
  ];
  const seen = new Set(out.map((c) => c.name));
  const push = (raw, category, prefix, start) => {
    let n = start;
    for (const item of raw.split(";").map((s) => s.trim()).filter(Boolean)) {
      if (item === "~") { n++; continue; } // 지워진 번호 자리
      if (seen.has(item)) continue; // 완전히 같은 줄은 한 번만
      seen.add(item);
      const [name, alias] = item.split("|").map((s) => s.trim());
      const aliases = alias ? alias.split(/\s*[,/]\s*/).filter(Boolean) : [];
      out.push({ category, ocNumber: `${prefix}-${String(n).padStart(3, "0")}`, name, aliases });
      n++;
    }
  };
  push(ocPart, "oc", "OC", 2);
  push(communityPart, "community", "CM", 1);
  // 번호는 분류별 가나다순 (오너캐 유키는 OC-000 고정)
  const col = new Intl.Collator("ko");
  for (const [cat, prefix] of [["oc", "OC"], ["community", "CM"]]) {
    out.filter((c) => c.category === cat).sort((a, b) => col.compare(a.name, b.name))
      .forEach((c, i) => { c.ocNumber = `${prefix}-${String(i + 1).padStart(3, "0")}`; });
  }
  return out.sort((a, b) => a.ocNumber.localeCompare(b.ocNumber));
}

export const slugOf = (ocNumber) => ocNumber.toLowerCase();
