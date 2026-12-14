"use client";
import Link from "next/link";
import { useState } from "react";
import { db, logRevision } from "@/lib/admin/client";
import { matches } from "@/lib/hangul";
import type { CharacterSummary } from "@/lib/types";
import styles from "./admin/admin.module.css";

// 관리자 첫 화면: 인명록 찾기 → 문서 편집, 한 줄 설명 빠른 수정, 이름 일괄 등록
export default function AdminCharacters({ initial }: { initial: CharacterSummary[] }) {
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [bulk, setBulk] = useState("");
  const [bulkCat, setBulkCat] = useState<"oc" | "community">("oc");
  const [onlyEmpty, setOnlyEmpty] = useState(false);

  const filtered = items.filter((c) => matches(q, [c.name, c.ocNumber, ...c.aliases]) && (!onlyEmpty || !c.oneLine));
  const shown = filtered.slice(0, 120);

  const saveOneLine = async (c: CharacterSummary, value: string) => {
    if ((c.oneLine ?? "") === value) return;
    const { error } = await db().from("characters").update({ one_line: value || null }).eq("id", c.id);
    if (error) return setMsg({ text: `저장 실패: ${error.message}`, ok: false });
    await logRevision("character", c.id, "한 줄 설명 수정");
    setItems((all) => all.map((x) => (x.id === c.id ? { ...x, oneLine: value || null } : x)));
    setMsg({ text: `${c.name} 한 줄 설명 저장됨`, ok: true });
  };

  const addBulk = async () => {
    const names = bulk.split(/\n|;/).map((s) => s.trim()).filter(Boolean);
    if (!names.length) return;
    const prefix = bulkCat === "oc" ? "OC" : "CM";
    let n = Math.max(0, ...items.filter((c) => c.ocNumber.startsWith(prefix)).map((c) => Number(c.ocNumber.slice(3)) || 0)) + 1;
    const rows = names.map((raw) => {
      const [name, alias] = raw.split(/\s+-\s+|\|/).map((s) => s.trim());
      const no = `${prefix}-${String(n++).padStart(3, "0")}`;
      return { oc_number: no, slug: no.toLowerCase(), category: bulkCat, name, aliases: alias ? alias.split(/\s*,\s*/) : [], status: "published" };
    });
    const { data, error } = await db().from("characters").insert(rows).select("id, oc_number, slug, category, name, aliases");
    if (error) return setMsg({ text: `등록 실패: ${error.message}`, ok: false });
    setItems((all) => [...all, ...(data ?? []).map((r) => ({
      id: r.id, ocNumber: r.oc_number, slug: r.slug, category: r.category, name: r.name, aliases: r.aliases ?? [],
      englishName: null, oneLine: null, accentColor: null, thumbnail: null, worldName: null, worldSlug: null, documented: false, updatedAt: null,
    }))]);
    setBulk("");
    setMsg({ text: `${rows.length}명 등록됨 (${rows[0].oc_number}부터)`, ok: true });
  };

  return (
    <>
      <section className={styles.sec}>
        <h2>인명록</h2>
        <p className={styles.hint}>이름·번호·초성(ㅎㅋㅁ)으로 찾고, 한 줄 설명은 바로 고쳐요. 자세한 문서는 “편집”에서.</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 8 }}>
          <input className={styles.in} style={{ flex: "1 1 220px" }} placeholder="찾기" value={q} onChange={(e) => setQ(e.target.value)} />
          <label className={styles.status} style={{ display: "flex", gap: 6, alignItems: "center", minHeight: 44 }}>
            <input type="checkbox" checked={onlyEmpty} onChange={(e) => setOnlyEmpty(e.target.checked)} /> 한 줄 설명 없는 것만
          </label>
          <span className={styles.status}>{filtered.length}명</span>
        </div>
        <ul className={styles.list}>
          {shown.map((c) => (
            <li key={c.id} style={{ flexWrap: "wrap" }}>
              <span className={styles.no}>{c.ocNumber}</span>
              <span style={{ minWidth: "7rem" }}>{c.name}{c.category === "owner" && <span className={styles.tag} style={{ marginLeft: 6 }}>오너캐</span>}</span>
              <input className={`${styles.in} ${styles.grow}`} style={{ minWidth: 200 }} defaultValue={c.oneLine ?? ""} placeholder="한 줄 설명"
                onBlur={(e) => saveOneLine(c, e.target.value.trim())}
                onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />
              <Link className={styles.btn} href={`/admin/characters/${c.id}`}>편집</Link>
            </li>
          ))}
        </ul>
        {filtered.length > shown.length && <p className={styles.hint} style={{ marginTop: 8 }}>검색하면 나머지도 보여요 ({filtered.length}명 중 {shown.length}명 표시)</p>}
      </section>

      <section className={styles.sec}>
        <h2>이름 한꺼번에 등록</h2>
        <p className={styles.hint}>한 줄에 한 명. “이름 - 별칭”으로 쓰면 별칭도 들어가요. 번호는 마지막 번호 다음부터 자동으로 붙어요.</p>
        <textarea className={styles.ta} rows={5} value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={"새 이름\n다른 이름 - 별칭"} />
        <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
          <select className={styles.sel} style={{ width: "auto" }} value={bulkCat} onChange={(e) => setBulkCat(e.target.value as "oc" | "community")}>
            <option value="oc">OC</option><option value="community">커뮤</option>
          </select>
          <button className={`${styles.btn} ${styles.primary}`} onClick={addBulk}>등록</button>
        </div>
      </section>
      {msg && <p role="status" className={`${styles.status} ${msg.ok ? styles.ok : styles.err}`}>{msg.text}</p>}
    </>
  );
}
