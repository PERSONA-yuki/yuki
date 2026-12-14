"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { db } from "@/lib/admin/client";
import { ideaToCharacter, type IdeaPayload } from "@/lib/admin/ideas";
import styles from "./admin.module.css";

type Idea = { id: string; payload: IdeaPayload; memo: string | null; converted_character_id: string | null; created_at: string };
const LABELS: Record<string, string> = { concept: "콘셉트", p1: "성격", p2: "성격", appearance: "외형", role: "역할", color: "컬러", motif: "모티브" };

export default function IdeaDrawer({ initial }: { initial: Idea[] }) {
  const router = useRouter();
  const [ideas, setIdeas] = useState(initial);
  const [msg, setMsg] = useState("");

  const memo = async (it: Idea, value: string) => {
    if ((it.memo ?? "") === value) return;
    await db().from("idea_drafts").update({ memo: value || null }).eq("id", it.id);
    setIdeas((all) => all.map((x) => (x.id === it.id ? { ...x, memo: value } : x)));
  };
  const remove = async (it: Idea) => {
    const { error } = await db().from("idea_drafts").delete().eq("id", it.id);
    if (error) return setMsg(error.message);
    setIdeas((all) => all.filter((x) => x.id !== it.id));
  };
  const convert = async (it: Idea) => {
    try {
      setMsg("초안 만드는 중…");
      const id = await ideaToCharacter(it.payload, it.id);
      router.push(`/admin/characters/${id}`);
    } catch (e) { setMsg(`실패: ${(e as Error).message}`); }
  };

  return (
    <section className={styles.sec}>
      <h2>아이디어 서랍</h2>
      <p className={styles.hint}>놀이터의 OC 생성기에서 “아이디어 서랍에 저장”한 조합이 여기 모여요. “OC로 등록”하면 비공개 초안이 새 번호로 생겨요.</p>
      {ideas.length === 0 && <p className={styles.status}>아직 비어 있어요. <Link href="/play" style={{ color: "var(--acc)" }}>놀이터에서 뽑아 보기 →</Link></p>}
      <ul className={styles.list}>
        {ideas.map((it) => (
          <li key={it.id} style={{ display: "grid", gap: 8, alignItems: "start" }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <b style={{ font: "500 1.15rem var(--serif)" }}>{it.payload.concept?.value ?? "이름 없는 파편"}</b>
              {it.payload.color?.extra && <i style={{ width: 14, height: 14, borderRadius: "50%", background: it.payload.color.extra }} />}
              <span className={styles.tag}>{it.created_at.slice(0, 10)}</span>
            </div>
            <div className={styles.status}>
              {Object.entries(it.payload).filter(([k]) => k !== "concept").map(([k, v]) => `${LABELS[k] ?? k} ${v.value}`).join(" · ")}
            </div>
            <input className={styles.in} placeholder="메모" defaultValue={it.memo ?? ""} onBlur={(e) => memo(it, e.target.value.trim())} />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {it.converted_character_id
                ? <Link className={styles.btn} href={`/admin/characters/${it.converted_character_id}`}>등록된 OC 편집</Link>
                : <button className={`${styles.btn} ${styles.primary}`} onClick={() => convert(it)}>OC로 등록</button>}
              <button className={styles.btn} onClick={() => remove(it)}>지우기</button>
            </div>
          </li>
        ))}
      </ul>
      {msg && <p className={styles.status} role="status">{msg}</p>}
    </section>
  );
}
