"use client";
import { useMemo, useState } from "react";
import { matches } from "@/lib/hangul";
import { createClient } from "@/lib/supabase/client";
import type { CharacterSummary } from "@/lib/types";

// 관리자: 한 줄 설명 바로 고치기 + 이름 여러 개 한 번에 등록
export default function AdminCharacters({ initial }: { initial: CharacterSummary[] }) {
  const supabase = useMemo(() => createClient(), []);
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const [bulk, setBulk] = useState("");
  const [bulkCat, setBulkCat] = useState<"oc" | "community">("oc");

  const shown = items.filter((c) => matches(q, [c.name, c.ocNumber, ...c.aliases])).slice(0, 200);

  const saveOneLine = async (c: CharacterSummary, value: string) => {
    if ((c.oneLine ?? "") === value) return;
    const { error } = await supabase.from("characters").update({ one_line: value || null }).eq("id", c.id);
    if (error) return setMsg(`저장 실패: ${error.message}`);
    await supabase.from("revisions").insert({ target_type: "character", target_id: c.id, summary: "한 줄 설명 수정" });
    setItems((all) => all.map((x) => (x.id === c.id ? { ...x, oneLine: value || null, documented: Boolean(value) || x.documented } : x)));
    setMsg(`${c.name} 저장됨`);
  };

  const addBulk = async () => {
    const names = bulk.split(/\n|;/).map((s) => s.trim()).filter(Boolean);
    if (!names.length) return;
    const prefix = bulkCat === "oc" ? "OC" : "CM";
    let n = Math.max(0, ...items.filter((c) => c.ocNumber.startsWith(prefix)).map((c) => Number(c.ocNumber.slice(3)))) + 1;
    const rows = names.map((raw) => {
      const [name, alias] = raw.split(/\s+-\s+|\|/).map((s) => s.trim());
      const no = `${prefix}-${String(n++).padStart(3, "0")}`;
      return { oc_number: no, slug: no.toLowerCase(), category: bulkCat, name, aliases: alias ? [alias] : [] };
    });
    const { data, error } = await supabase.from("characters").insert(rows).select("id, oc_number, slug, category, name, aliases");
    if (error) return setMsg(`등록 실패: ${error.message}`);
    setItems((all) => [...all, ...(data ?? []).map((r) => ({
      id: r.id, ocNumber: r.oc_number, slug: r.slug, category: r.category, name: r.name, aliases: r.aliases ?? [],
      englishName: null, oneLine: null, accentColor: null, thumbnail: null, worldName: null, documented: false, updatedAt: null,
    }))]);
    setBulk("");
    setMsg(`${rows.length}명 등록됨`);
  };

  return (
    <div style={{ display: "grid", gap: 32 }}>
      <section>
        <h3 className="serif" style={{ fontWeight: 500, margin: "0 0 6px" }}>이름 한꺼번에 등록</h3>
        <p className="mute" style={{ margin: "0 0 8px", fontSize: ".88rem" }}>한 줄에 한 명. “이름 - 별칭”으로 쓰면 별칭도 같이 들어가요. 번호는 자동으로 이어 붙어요.</p>
        <textarea className="input" rows={5} value={bulk} onChange={(e) => setBulk(e.target.value)} style={{ minHeight: 120, padding: 12, border: "1px solid var(--line)", borderRadius: 8 }} />
        <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
          <select className="input" style={{ width: "auto" }} value={bulkCat} onChange={(e) => setBulkCat(e.target.value as "oc" | "community")}>
            <option value="oc">OC</option><option value="community">커뮤</option>
          </select>
          <button className="btn primary" onClick={addBulk}>등록</button>
        </div>
      </section>

      <section>
        <h3 className="serif" style={{ fontWeight: 500, margin: "0 0 6px" }}>한 줄 설명 빠르게 고치기</h3>
        <input className="input" placeholder="이름·번호·초성으로 찾기" value={q} onChange={(e) => setQ(e.target.value)} />
        <ul className="rows">
          {shown.map((c) => (
            <li key={c.id} style={{ flexWrap: "wrap" }}>
              <span className="k num" style={{ width: "4.4rem" }}>{c.ocNumber}</span>
              <span style={{ width: "8rem" }}>{c.name}</span>
              <input className="input" style={{ flex: 1, minWidth: 200, minHeight: 40 }} defaultValue={c.oneLine ?? ""}
                placeholder="한 줄 설명" onBlur={(e) => saveOneLine(c, e.target.value.trim())}
                onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />
            </li>
          ))}
        </ul>
        {items.length > shown.length && <p className="mute" style={{ fontSize: ".85rem" }}>검색해서 더 찾을 수 있어요. ({items.length}명 중 {shown.length}명 표시)</p>}
      </section>
      <p role="status" className="mute">{msg}</p>
    </div>
  );
}
