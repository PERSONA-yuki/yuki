"use client";
// 관리: 세계관 문서 편집 — 기본 정보, 표지, 장(章) 추가·삭제·순서·비공개, 삭제
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconLock } from "@/components/Icons";
import { db, logRevision, uploadImage } from "@/lib/admin/client";
import { mediaUrl } from "@/lib/supabase/env";
import styles from "./admin.module.css";
import { SLUG_RE } from "./WorldsAdmin";

type Section = { title: string; body: string; is_private: boolean };
type World = { id: string; slug: string; name: string; summary: string | null; description: string | null; cover_image_path: string | null; status: string };

export default function WorldEditor({ world, sections: initial, characters }: {
  world: World; sections: Section[]; characters: { id: string; name: string; oc_number: string }[];
}) {
  const router = useRouter();
  const [info, setInfo] = useState({
    name: world.name, slug: world.slug, summary: world.summary ?? "", description: world.description ?? "",
    cover_image_path: world.cover_image_path ?? "", status: world.status,
  });
  const [sections, setSections] = useState<Section[]>(initial);
  const [state, setState] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const set = (k: keyof typeof info) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setInfo((s) => ({ ...s, [k]: e.target.value }));
  const setSec = (i: number, patch: Partial<Section>) => setSections((all) => all.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const move = (i: number, d: number) => setSections((all) => {
    const j = i + d;
    if (j < 0 || j >= all.length) return all;
    const next = [...all];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setState({ text: "표지 올리는 중…", ok: true });
    try {
      const path = await uploadImage(file, `worlds/${info.slug || world.id}`, 2400);
      setInfo((s) => ({ ...s, cover_image_path: path }));
      setState({ text: "표지를 올렸어요. 저장을 눌러야 반영돼요.", ok: true });
    } catch (e) {
      setState({ text: `표지 올리기 실패: ${(e as Error).message}`, ok: false });
    }
  };

  const save = async () => {
    if (!info.name.trim()) return setState({ text: "이름을 적어 주세요.", ok: false });
    if (!SLUG_RE.test(info.slug)) return setState({ text: "주소(slug)는 영문 소문자·숫자·하이픈(-)만 쓸 수 있어요.", ok: false });
    setBusy(true);
    setState({ text: "저장 중…", ok: true });
    const s = db();
    const r1 = await s.from("worlds").update({
      name: info.name.trim(), slug: info.slug, summary: info.summary.trim() || null, description: info.description.trim() || null,
      cover_image_path: info.cover_image_path || null, status: info.status,
    }).eq("id", world.id);
    if (r1.error) { setBusy(false); return setState({ text: `저장 실패: ${r1.error.message}`, ok: false }); }
    // 장 목록은 통째로 다시 씁니다 (순서 = 화면 순서)
    const r2 = await s.from("world_sections").delete().eq("world_id", world.id);
    if (r2.error) { setBusy(false); return setState({ text: `장 저장 실패: ${r2.error.message}`, ok: false }); }
    const rows = sections.filter((x) => x.title.trim()).map((x, i) => ({ world_id: world.id, title: x.title.trim(), body: x.body.trim(), is_private: x.is_private, sort_order: i }));
    if (rows.length) {
      const r3 = await s.from("world_sections").insert(rows);
      if (r3.error) { setBusy(false); return setState({ text: `장 저장 실패: ${r3.error.message}`, ok: false }); }
    }
    await logRevision("world", world.id, "세계관 문서 수정");
    setBusy(false);
    setState({ text: "저장했어요.", ok: true });
    router.refresh();
  };

  const remove = async () => {
    const { error } = await db().from("worlds").delete().eq("id", world.id);
    if (error) return setState({ text: `삭제 실패: ${error.message}`, ok: false });
    router.push("/admin/worlds");
    router.refresh();
  };

  return (
    <div>
      <p className={styles.hint}>
        <Link href="/admin/worlds">← 세계관</Link> · <Link href={`/worlds/${world.slug}`} target="_blank">공개 문서 보기 ↗</Link>
        {world.status !== "published" && " (초안은 공개 화면에 보이지 않아요)"}
      </p>

      <section className={styles.sec}>
        <h2>기본 정보</h2>
        <div className={styles.grid}>
          <label className={styles.field}><span>이름 (영문 — 한글로 쓰면 표지에서 나눠 보여요)</span><input className={styles.in} value={info.name} onChange={set("name")} /></label>
          <label className={styles.field}><span>주소 slug</span><input className={styles.in} value={info.slug} onChange={(e) => setInfo((s) => ({ ...s, slug: e.target.value.trim() }))} /></label>
          <label className={styles.field}><span>공개 상태</span>
            <select className={styles.sel} value={info.status} onChange={set("status")}>
              <option value="published">공개</option><option value="draft">비공개(초안)</option>
            </select></label>
        </div>
        <div className={styles.grid} style={{ marginTop: 14, gridTemplateColumns: "minmax(0, 1fr)" }}>
          <label className={styles.field}><span>한 줄 요약 (표지 아래 문장)</span><input className={styles.in} value={info.summary} onChange={set("summary")} /></label>
          <label className={styles.field}><span>서문 (빈 줄로 문단을 나눠요)</span><textarea className={styles.ta} rows={8} value={info.description} onChange={set("description")} /></label>
        </div>
      </section>

      <section className={styles.sec}>
        <h2>표지</h2>
        <p className={styles.hint}>가로로 긴 그림이 잘 어울려요 (16:9 정도). 자동으로 줄여서 올려요.</p>
        <div className={styles.field}>
          {info.cover_image_path
            ? <img src={mediaUrl(info.cover_image_path)!} alt="" style={{ width: "min(100%, 420px)", aspectRatio: "16 / 10", objectFit: "cover", borderRadius: 8, border: "1px solid var(--line)" }} />
            : <div className={styles.drop} style={{ width: "min(100%, 420px)", aspectRatio: "16 / 10", cursor: "default" }}>표지 없음</div>}
          <span style={{ display: "flex", gap: 6, marginTop: 6 }}>
            <label className={styles.btn}>올리기<input type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} /></label>
            {info.cover_image_path && <button className={styles.btn} onClick={() => setInfo((s) => ({ ...s, cover_image_path: "" }))}>빼기</button>}
          </span>
        </div>
      </section>

      <section className={styles.sec}>
        <h2>장 (章)</h2>
        <p className={styles.hint}>시대와 배경, 조직, 지역 … 위에서부터 Ch. 01, 02 순서로 보여요. “A · B · C”처럼 한 줄로 쓰면 용어 목록이 돼요. 자물쇠를 잠그면 공개 화면에서 숨겨요.</p>
        {sections.map((x, i) => (
          <div key={i} style={{ display: "grid", gap: 6, padding: "12px 0", borderBottom: "1px solid var(--hair)" }}>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <span className={styles.no} style={{ width: "3rem" }}>Ch.{String(i + 1).padStart(2, "0")}</span>
              <input className={styles.in} placeholder="장 제목" value={x.title} onChange={(e) => setSec(i, { title: e.target.value })} />
              <button className={styles.icon} aria-label="위로" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button className={styles.icon} aria-label="아래로" disabled={i === sections.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button className={styles.icon} aria-label={x.is_private ? "공개로 바꾸기" : "비공개로 바꾸기"} aria-pressed={x.is_private} title={x.is_private ? "비공개 장" : "공개 장"}
                onClick={() => setSec(i, { is_private: !x.is_private })} style={{ color: x.is_private ? "var(--fly)" : undefined }}><IconLock size={18} open={!x.is_private} /></button>
              <button className={styles.icon} aria-label="이 장 지우기" onClick={() => setSections((all) => all.filter((_, j) => j !== i))}>✕</button>
            </div>
            <textarea className={styles.ta} rows={5} placeholder="내용" value={x.body} onChange={(e) => setSec(i, { body: e.target.value })} />
          </div>
        ))}
        <button className={styles.btn} style={{ marginTop: 10 }} onClick={() => setSections((all) => [...all, { title: "", body: "", is_private: false }])}>+ 장 추가</button>
      </section>

      <section className={styles.sec}>
        <h2>이 세계의 인물</h2>
        <p className={styles.hint}>인물은 캐릭터 편집 화면의 “세계관”에서 연결해요.</p>
        {characters.length === 0 ? <p className={styles.status}>아직 연결된 인물이 없어요.</p> : (
          <ul className={styles.list}>
            {characters.map((c) => (
              <li key={c.id}><span className={styles.no}>{c.oc_number}</span><span className={styles.grow}>{c.name}</span><Link className={styles.btn} href={`/admin/characters/${c.id}`}>편집</Link></li>
            ))}
          </ul>
        )}
      </section>

      <section className={styles.sec}>
        <h2>삭제</h2>
        {!confirmDelete
          ? <button className={`${styles.btn} ${styles.danger}`} onClick={() => setConfirmDelete(true)}>이 세계관 지우기…</button>
          : <span style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <span className={styles.err}>{info.name}의 문서와 장이 모두 지워져요. 연결된 인물은 남고 세계관만 비어요.</span>
              <button className={`${styles.btn} ${styles.danger}`} onClick={remove}>정말 지우기</button>
              <button className={styles.btn} onClick={() => setConfirmDelete(false)}>취소</button>
            </span>}
      </section>

      <div className={styles.bar}>
        <button className={`${styles.btn} ${styles.primary}`} onClick={save} disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
        {state && <span role="status" className={`${styles.status} ${state.ok ? styles.ok : styles.err}`}>{state.text}</span>}
      </div>
    </div>
  );
}
