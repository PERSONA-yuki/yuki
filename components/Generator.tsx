"use client";
import { useCallback, useEffect, useState } from "react";
import type { Pools } from "@/lib/types";
import { IconLock } from "./Icons";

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

  const pick = (pool: string, avoid?: string): Cell => {
    const arr = pools[pool] ?? [];
    if (!arr.length) return { value: "—" };
    let c = arr[Math.floor(Math.random() * arr.length)];
    if (arr.length > 1 && c.value === avoid) c = arr[(arr.indexOf(c) + 1) % arr.length];
    return c;
  };

  const roll = useCallback(() => {
    setCells((prev) => {
      const next: Record<string, Cell> = { ...prev };
      for (const r of ROWS) if (!locks[r.key]) next[r.key] = pick(r.pool, r.key === "p2" ? next.p1?.value : undefined);
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locks, pools]);

  // 첫 조합은 클라이언트에서 뽑아 서버 렌더와 어긋나지 않게
  useEffect(() => { roll(); }, []); // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect

  return (
    <div className="glass" style={{ padding: "clamp(18px, 4vw, 32px)", maxWidth: 640, ["--pc" as string]: cells.color?.extra ?? "var(--acc)" }}>
      <div className="num mute" style={{ fontSize: ".78rem", letterSpacing: ".18em" }}>NEW FRAGMENT · 새로운 파편</div>
      <ul className="rows" style={{ marginTop: 10 }}>
        {ROWS.map((r) => (
          <li key={r.key}>
            <span className="k">{r.label}</span><span className="lead" />
            <span className="v" style={{ color: locks[r.key] ? "var(--pc)" : undefined }}>
              {r.key === "color" && cells.color?.extra && (
                <i style={{ display: "inline-block", width: 12, height: 12, borderRadius: "50%", background: cells.color.extra, marginRight: 6, verticalAlign: "-1px" }} />
              )}
              {cells[r.key]?.value ?? "…"}
            </span>
            <button aria-label={`${r.label} ${locks[r.key] ? "고정 해제" : "고정"}`} aria-pressed={Boolean(locks[r.key])}
              onClick={() => setLocks((l) => ({ ...l, [r.key]: !l[r.key] }))}
              style={{ width: 40, height: 40, display: "grid", placeItems: "center", color: locks[r.key] ? "var(--pc)" : "var(--dim)" }}>
              <IconLock size={18} open={!locks[r.key]} />
            </button>
          </li>
        ))}
      </ul>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 18 }}>
        <button className="btn primary" onClick={roll}>다시 뽑기</button>
        <button className="btn" onClick={() => { setLocks({}); setTimeout(roll, 0); }}>전체 초기화</button>
        <button className="btn" disabled={!isAdmin} title={isAdmin ? "" : "오너 전용"}>아이디어 서랍에 저장</button>
      </div>
      {!isAdmin && <p className="mute" style={{ fontSize: ".8rem", margin: "10px 0 0" }}>아이디어 서랍 저장 · OC로 등록은 오너 전용이에요.</p>}
    </div>
  );
}
