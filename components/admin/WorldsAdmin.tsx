"use client";
// 관리: 세계관 목록 — 순서 바꾸기, 새 세계관 만들기(비공개 초안으로 시작)
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { db, logRevision } from "@/lib/admin/client";
import styles from "./admin.module.css";

type W = { id: string; slug: string; name: string; summary: string | null; status: string; sort_order: number; updated_at: string | null };

/** 이름에서 주소용 영문 slug 추천 (영문이 없으면 빈 값) */
export const suggestSlug = (name: string) =>
  name.split(/\s+[—–-]\s+/)[0].toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export default function WorldsAdmin({ initial, characterCount, sectionCount }: {
  initial: W[]; characterCount: Record<string, number>; sectionCount: Record<string, number>;
}) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const effSlug = slugTouched ? slug : suggestSlug(name);

  const create = async () => {
    if (!name.trim()) return setMsg({ text: "이름을 적어 주세요.", ok: false });
    if (!SLUG_RE.test(effSlug)) return setMsg({ text: "주소(slug)는 영문 소문자·숫자·하이픈(-)만 쓸 수 있어요.", ok: false });
    setBusy(true);
    const sort = Math.max(0, ...items.map((w) => w.sort_order)) + 1;
    const { data, error } = await db().from("worlds").insert({ name: name.trim(), slug: effSlug, status: "draft", sort_order: sort }).select("id").single();
    setBusy(false);
    if (error || !data) return setMsg({ text: `만들기 실패: ${error?.message ?? "알 수 없는 오류"}`, ok: false });
    await logRevision("world", data.id, "세계관 문서 만듦");
    router.push(`/admin/worlds/${data.id}`);
  };

  const move = async (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    const withOrder = next.map((w, k) => ({ ...w, sort_order: k }));
    setItems(withOrder);
    const s = db();
    const res = await Promise.all([withOrder[i], withOrder[j]].map((w) => s.from("worlds").update({ sort_order: w.sort_order }).eq("id", w.id)));
    const failed = res.find((r) => r.error);
    setMsg(failed?.error ? { text: `순서 저장 실패: ${failed.error.message}`, ok: false } : { text: "순서를 바꿨어요.", ok: true });
  };

  return (
    <>
      <section className={styles.sec}>
        <h2>세계관</h2>
        <p className={styles.hint}>공개 화면 서가에 이 순서대로 꽂혀요. “편집”에서 표지·설명·장(章)을 고쳐요.</p>
        {items.length === 0 && <p className={styles.status}>아직 세계관이 없어요. 아래에서 첫 권을 만들어 보세요.</p>}
        <ul className={styles.list}>
          {items.map((w, i) => (
            <li key={w.id} style={{ flexWrap: "wrap" }}>
              <span className={styles.no}>Vol.{String(i + 1).padStart(2, "0")}</span>
              <span className={styles.grow} style={{ minWidth: "10rem" }}>
                <b style={{ fontWeight: 500 }}>{w.name}</b>
                <span className={styles.status} style={{ display: "block" }}>/worlds/{w.slug} · {sectionCount[w.id] ?? 0}장 · 인물 {characterCount[w.id] ?? 0}명</span>
              </span>
              <span className={styles.tag}>{w.status === "published" ? "공개" : "초안"}</span>
              <span style={{ display: "flex" }}>
                <button className={styles.icon} aria-label={`${w.name} 위로`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                <button className={styles.icon} aria-label={`${w.name} 아래로`} disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
              </span>
              <Link className={styles.btn} href={`/admin/worlds/${w.id}`}>편집</Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.sec}>
        <h2>새 세계관</h2>
        <p className={styles.hint}>비공개 초안으로 만들어지고, 편집 화면에서 공개로 바꿀 수 있어요.</p>
        <div className={styles.grid}>
          <label className={styles.field}><span>이름 (예: LIMEN — 리멘)</span><input className={styles.in} value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className={styles.field}><span>주소 slug (영문 소문자·숫자·-)</span>
            <input className={styles.in} value={effSlug} placeholder="limen" onChange={(e) => { setSlugTouched(true); setSlug(e.target.value.trim()); }} /></label>
        </div>
        <div style={{ marginTop: 10 }}>
          <button className={`${styles.btn} ${styles.primary}`} onClick={create} disabled={busy}>{busy ? "만드는 중…" : "만들고 편집하기"}</button>
        </div>
      </section>
      {msg && <p role="status" className={`${styles.status} ${msg.ok ? styles.ok : styles.err}`}>{msg.text}</p>}
    </>
  );
}
