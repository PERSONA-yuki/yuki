"use client";
// 관리: 기록 보관소 — 과거 설정·리메이크 기록 추가·수정·삭제
import { useState } from "react";
import { db, logRevision } from "@/lib/admin/client";
import styles from "./admin.module.css";

type Entry = { id: string; title: string; body: string; recorded_on: string | null; character_id: string | null; status: string };
type Draft = Omit<Entry, "id">;
type Char = { id: string; name: string; oc_number: string };

const today = () => new Date().toISOString().slice(0, 10);
const blank = (): Draft => ({ title: "", body: "", recorded_on: today(), character_id: null, status: "published" });

function Form({ value, onChange, characters }: { value: Draft; onChange: (v: Draft) => void; characters: Char[] }) {
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => onChange({ ...value, [k]: v });
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <label className={styles.field}><span>제목</span><input className={styles.in} value={value.title} onChange={(e) => set("title", e.target.value)} placeholder="예: 임보나 초기 설정 (2024)" /></label>
      <label className={styles.field}><span>내용 (줄바꿈 그대로 보여요)</span><textarea className={styles.ta} rows={6} value={value.body} onChange={(e) => set("body", e.target.value)} /></label>
      <div className={styles.grid}>
        <label className={styles.field}><span>기록 날짜</span><input type="date" className={styles.in} value={value.recorded_on ?? ""} onChange={(e) => set("recorded_on", e.target.value || null)} /></label>
        <label className={styles.field}><span>관련 캐릭터 (선택)</span>
          <select className={styles.sel} value={value.character_id ?? ""} onChange={(e) => set("character_id", e.target.value || null)}>
            <option value="">없음</option>
            {characters.map((c) => <option key={c.id} value={c.id}>{c.oc_number} {c.name}</option>)}
          </select></label>
        <label className={styles.field}><span>공개 상태</span>
          <select className={styles.sel} value={value.status} onChange={(e) => set("status", e.target.value)}>
            <option value="published">공개</option><option value="draft">비공개(초안)</option>
          </select></label>
      </div>
    </div>
  );
}

export default function ArchiveAdmin({ initial, characters }: { initial: Entry[]; characters: Char[] }) {
  const [items, setItems] = useState(initial);
  const [draft, setDraft] = useState<Draft>(blank);
  const [open, setOpen] = useState<string | null>(null);
  const [edit, setEdit] = useState<Draft | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const charName = (id: string | null) => characters.find((c) => c.id === id);

  // 공개 기록만 변경 이력에 남깁니다 (초안 제목이 공개 이력에 새지 않도록)
  const log = async (e: Draft, verb: string) => {
    if (e.status !== "published") return;
    const c = charName(e.character_id);
    await logRevision(c ? "character" : "site", c?.id ?? null, `과거 설정 ${verb} — ${e.title.trim()}`);
  };
  const clean = (d: Draft) => ({ ...d, title: d.title.trim(), body: d.body.trim(), recorded_on: d.recorded_on || null });

  const add = async () => {
    if (!draft.title.trim()) return setMsg({ text: "제목을 적어 주세요.", ok: false });
    setBusy(true);
    const { data, error } = await db().from("archive_entries").insert(clean(draft)).select("id, title, body, recorded_on, character_id, status").single();
    setBusy(false);
    if (error || !data) return setMsg({ text: `추가 실패: ${error?.message ?? "알 수 없는 오류"}`, ok: false });
    await log(draft, "보관");
    setItems((all) => [data as Entry, ...all]);
    setDraft(blank());
    setMsg({ text: "보관했어요.", ok: true });
  };

  const save = async (id: string) => {
    if (!edit || !edit.title.trim()) return setMsg({ text: "제목을 적어 주세요.", ok: false });
    setBusy(true);
    const { error } = await db().from("archive_entries").update(clean(edit)).eq("id", id);
    setBusy(false);
    if (error) return setMsg({ text: `저장 실패: ${error.message}`, ok: false });
    await log(edit, "수정");
    setItems((all) => all.map((x) => (x.id === id ? { ...x, ...clean(edit) } : x)));
    setOpen(null);
    setMsg({ text: "저장했어요.", ok: true });
  };

  const remove = async (id: string) => {
    const { error } = await db().from("archive_entries").delete().eq("id", id);
    if (error) return setMsg({ text: `삭제 실패: ${error.message}`, ok: false });
    setItems((all) => all.filter((x) => x.id !== id));
    setConfirm(null);
    setOpen(null);
    setMsg({ text: "지웠어요.", ok: true });
  };

  return (
    <>
      <section className={styles.sec}>
        <h2>기록 보관소</h2>
        <p className={styles.hint}>리메이크 전의 설정, 접어 둔 초안을 날짜와 함께 보관해요. 공개로 두면 ARCHIVE 페이지의 “과거 설정”에 보여요. 변경 이력은 저장할 때 자동으로 쌓여요.</p>
        {items.length === 0 && <p className={styles.status}>아직 보관된 기록이 없어요.</p>}
        <ul className={styles.list}>
          {items.map((e) => (
            <li key={e.id} style={{ display: "grid", gap: 10, alignItems: "start" }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <span className={styles.no} style={{ width: "6.4rem" }}>{e.recorded_on?.replace(/-/g, ".") ?? "날짜 없음"}</span>
                <span className={styles.grow} style={{ minWidth: "8rem" }}>
                  <b style={{ fontWeight: 500 }}>{e.title}</b>
                  {charName(e.character_id) && <span className={styles.status}> · {charName(e.character_id)!.name}</span>}
                </span>
                <span className={styles.tag}>{e.status === "published" ? "공개" : "초안"}</span>
                <button className={styles.btn} aria-expanded={open === e.id}
                  onClick={() => { if (open === e.id) setOpen(null); else { setOpen(e.id); setEdit({ title: e.title, body: e.body, recorded_on: e.recorded_on, character_id: e.character_id, status: e.status }); setConfirm(null); } }}>
                  {open === e.id ? "닫기" : "편집"}
                </button>
              </div>
              {open === e.id && edit && (
                <div style={{ display: "grid", gap: 10, paddingBottom: 6 }}>
                  <Form value={edit} onChange={setEdit} characters={characters} />
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <button className={`${styles.btn} ${styles.primary}`} disabled={busy} onClick={() => save(e.id)}>저장</button>
                    {confirm === e.id
                      ? <>
                          <span className={styles.err}>이 기록을 지울까요?</span>
                          <button className={`${styles.btn} ${styles.danger}`} onClick={() => remove(e.id)}>정말 지우기</button>
                          <button className={styles.btn} onClick={() => setConfirm(null)}>취소</button>
                        </>
                      : <button className={`${styles.btn} ${styles.danger}`} onClick={() => setConfirm(e.id)}>지우기…</button>}
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.sec}>
        <h2>새 기록 보관하기</h2>
        <Form value={draft} onChange={setDraft} characters={characters} />
        <div style={{ marginTop: 12 }}>
          <button className={`${styles.btn} ${styles.primary}`} onClick={add} disabled={busy}>{busy ? "보관 중…" : "보관하기"}</button>
        </div>
      </section>
      {msg && <p role="status" className={`${styles.status} ${msg.ok ? styles.ok : styles.err}`}>{msg.text}</p>}
    </>
  );
}
