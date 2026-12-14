"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ideaToCharacter, saveIdea } from "@/lib/admin/ideas";
import type { Pools } from "@/lib/types";
import { IconLock } from "./Icons";
import { Snowflake, Star4 } from "./Motifs";
import styles from "./Generator.module.css";

const ROWS: { key: string; label: string; pool: string }[] = [
  { key: "concept", label: "한 줄 콘셉트", pool: "concept" },
  { key: "p1", label: "성격 키워드", pool: "personality" },
  { key: "p2", label: "성격 키워드", pool: "personality" },
  { key: "appearance", label: "외형 포인트", pool: "appearance" },
  { key: "role", label: "역할 · 직업", pool: "role" },
  { key: "color", label: "퍼스널 컬러", pool: "color" },
  { key: "motif", label: "모티브", pool: "motif" },
];
type Cell = { value: string; extra?: string | null };

export default function Generator({ pools, isAdmin }: { pools: Pools; isAdmin: boolean }) {
  const [cells, setCells] = useState<Record<string, Cell>>({});
  const [locks, setLocks] = useState<Record<string, boolean>>({});
  const [n, setN] = useState(0);
  const [ownerMsg, setOwnerMsg] = useState("");
  const router = useRouter();
  const snapshot = () => Object.fromEntries(Object.entries(cells).map(([k, v]) => [k, { value: v.value, extra: v.extra ?? null }]));
  const onSave = async () => { try { await saveIdea(snapshot()); setOwnerMsg("아이디어 서랍에 넣었어요."); } catch (e) { setOwnerMsg(`실패: ${(e as Error).message}`); } };
  const onRegister = async () => { try { setOwnerMsg("초안 만드는 중…"); const id = await ideaToCharacter(snapshot()); router.push(`/admin/characters/${id}`); } catch (e) { setOwnerMsg(`실패: ${(e as Error).message}`); } };

  const pick = (pool: string, avoid?: string): Cell => {
    const arr = pools[pool] ?? [];
    if (!arr.length) return { value: "—" };
    let c = arr[Math.floor(Math.random() * arr.length)];
    if (arr.length > 1 && c.value === avoid) c = arr[(arr.indexOf(c) + 1) % arr.length];
    return c;
  };

  const roll = useCallback((keep: Record<string, boolean> = locks) => {
    setCells((prev) => {
      const next: Record<string, Cell> = { ...prev };
      for (const r of ROWS) if (!keep[r.key]) next[r.key] = pick(r.pool, r.key === "p2" ? next.p1?.value : undefined);
      return next;
    });
    setN((v) => v + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locks, pools]);

  // 첫 조합은 클라이언트에서 뽑아 서버 렌더와 어긋나지 않게
  useEffect(() => { roll(); }, []); // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect

  const locked = Object.values(locks).filter(Boolean).length;
  return (
    <div className={styles.gen} style={{ ["--pc" as string]: cells.color?.extra ?? "var(--acc)" }}>
      <div className={styles.gh}><Snowflake /><span className="cap">Fragment · 새로운 파편</span><span className={styles.ln} /><span className={styles.no}>No. ???-{String(n).padStart(3, "0")}</span></div>
      <h2 className={styles.title} key={`t${n}`}>{cells.concept?.value ?? "…"}</h2>
      <ul className={`rows data ${styles.rows}`}>
        {ROWS.map((r) => (
          <li key={r.key} className={`r ${locks[r.key] ? styles.on : ""}`}>
            <span className="k">{r.label}</span><span className="lead" />
            <span className="v" key={locks[r.key] ? r.key : `${r.key}${n}`}>
              {r.key === "color" && cells.color?.extra && <i className="sw" style={{ background: cells.color.extra }} />}
              {cells[r.key]?.value ?? "…"}
            </span>
            <button className={styles.lock} aria-label={`${r.label} ${locks[r.key] ? "잠금 풀기" : "잠그기"}`} aria-pressed={Boolean(locks[r.key])}
              onClick={() => setLocks((l) => ({ ...l, [r.key]: !l[r.key] }))}>
              <IconLock size={18} open={!locks[r.key]} />
            </button>
          </li>
        ))}
      </ul>
      <div className={styles.act}>
        <button className={styles.roll} onClick={() => roll()}><Star4 />다시 뽑기</button>
        <button className="lk m" onClick={() => { setLocks({}); roll({}); setN(0); }}>전체 초기화</button>
        {locked > 0 && <span className={styles.count}>잠금 {locked}줄</span>}
      </div>
      <div className={styles.owner}>
        <div className={styles.obtns}>
          <button disabled={!isAdmin} aria-disabled={!isAdmin} onClick={onSave}><IconLock size={16} />아이디어 서랍에 저장</button>
          <button disabled={!isAdmin} aria-disabled={!isAdmin} onClick={onRegister}><IconLock size={16} />OC로 등록</button>
        </div>
        {isAdmin && ownerMsg && <p className={styles.note} role="status">{ownerMsg}</p>}
        {!isAdmin && <p className={styles.note}><IconLock size={16} />아이디어 서랍 저장 · OC로 등록은 오너 전용</p>}
      </div>
    </div>
  );
}
