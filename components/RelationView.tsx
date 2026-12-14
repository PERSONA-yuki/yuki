"use client";
// 관계도 — 사람마다 한 줄 별자리(왼쪽 주인공 → 오른쪽 상대들, 괄호형 선), 목록 보기, 누르면 플레이트
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { RelationEdge, RelationNode } from "@/lib/types";
import { Crystal, Star4, Tail, nameHue } from "./Motifs";
import Portal from "./Portal";
import b from "./CharacterBrowser.module.css";
import styles from "./RelationView.module.css";

type View = "chart" | "list";
const colorOf = (n: RelationNode) => n.accentColor ?? nameHue(n.name);

export default function RelationView({ edges, stats }: { edges: RelationEdge[]; stats: { edges: number; people: number; outside: number } }) {
  const [view, setView] = useState<View>("chart");
  const [sel, setSel] = useState<RelationNode | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  const groups = useMemo(() => {
    const map = new Map<string, { node: RelationNode; out: RelationEdge[] }>();
    for (const e of edges) {
      const g = map.get(e.from.key) ?? { node: e.from, out: [] };
      g.out.push(e);
      map.set(e.from.key, g);
    }
    return [...map.values()];
  }, [edges]);
  const reverse = (e: RelationEdge) => edges.find((x) => x.from.key === e.to.key && x.to.key === e.from.key);

  const open = (n: RelationNode, el: HTMLElement) => { opener.current = el; setSel(n); };
  const close = () => { setSel(null); opener.current?.focus(); };
  useEffect(() => {
    if (!sel) return;
    closeBtn.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [sel]);

  const mine = sel ? {
    out: edges.filter((e) => e.from.key === sel.key),
    inc: edges.filter((e) => e.to.key === sel.key),
  } : null;

  const Node = ({ n, big = false }: { n: RelationNode; big?: boolean }) => (
    <button type="button" className={`${big ? styles.subj : styles.tnode} ${n.slug ? "" : styles.hollow} ${sel?.key === n.key ? styles.on : ""}`}
      style={{ ["--pc" as string]: colorOf(n) }} onClick={(e) => open(n, e.currentTarget)}
      aria-label={`${n.name}${n.slug ? "" : " (인명록 밖 인물)"} — 플레이트 열기`} aria-haspopup="dialog">
      <span className={styles.orb} aria-hidden>{n.thumbnail ? <img src={n.thumbnail} alt="" /> : n.slug ? <Star4 /> : null}</span>
      <span className={styles.nm}><b>{n.name}</b><small>{n.ocNumber ?? "인명록 밖"}</small></span>
    </button>
  );

  return (
    <div>
      <div className={styles.tools}>
        <span className={styles.stat}><b>{String(stats.edges).padStart(2, "0")}</b> 실<i />{stats.people}명<i />인명록 밖 {stats.outside}명</span>
        <div className={b.utabs} role="group" aria-label="보기">
          <button aria-pressed={view === "chart"} onClick={() => setView("chart")}>Chart</button>
          <button aria-pressed={view === "list"} onClick={() => setView("list")}>List</button>
        </div>
      </div>
      <div className={styles.legend}>
        <span><i className={styles.lgOc} />인명록 OC — 문서로 이어져요</span>
        <span><i className={styles.lgOut} />인명록 밖 인물 — 이름만 기록</span>
      </div>

      {view === "chart" ? (
        <div className={styles.sky}>
          {groups.map((g, gi) => (
            <section key={g.node.key} className={styles.con} aria-label={`${g.node.name}의 관계`}>
              <div className={styles.conHead}>
                <Star4 /><span className="cap">Constellation {String(gi + 1).padStart(2, "0")}</span><span className={styles.ln} />
                <span className={styles.cnt}>{g.out.length}</span>
              </div>
              <div className={styles.chart}>
                <div className={styles.left}><Node n={g.node} big /></div>
                <ol className={styles.targets}>
                  {g.out.map((e) => {
                    const r = reverse(e);
                    return (
                      <li key={e.id}>
                        <span className={styles.edge}>
                          <span className={styles.lbl} title={e.label}>{e.label || "—"}</span>
                          {(r || e.description) && <span className={styles.desc}>{r ? `⇄ ${r.label}` : e.description}</span>}
                        </span>
                        <Node n={e.to} />
                      </li>
                    );
                  })}
                </ol>
              </div>
            </section>
          ))}
          {edges.length < 3 && <p className={styles.note}><Tail /> 실이 더 걸리면 별자리가 하나씩 늘어나요.</p>}
        </div>
      ) : (
        <ul className={`rows data ${styles.list}`}>
          {edges.map((e) => (
            <li key={e.id} className="r" style={{ ["--pc" as string]: colorOf(e.from) }}>
              <span className="star" style={{ color: "var(--pc)", opacity: 1 }} />
              <span className={styles.lfrom}>{e.from.slug ? <Link href={`/characters/${e.from.slug}`}>{e.from.name}</Link> : e.from.name}</span>
              <span className="lead" />
              <span className={`v ${styles.lto}`}>
                {e.to.slug ? <Link href={`/characters/${e.to.slug}`}>{e.to.name}</Link> : <span className={styles.quiet}>{e.to.name}</span>}
                <span className="mute"> · {e.label || "—"}</span>
              </span>
              {e.description && <span className={styles.ldesc}>{e.description}</span>}
            </li>
          ))}
        </ul>
      )}

      <Portal>
      <div className={`${b.scrim} ${sel ? b.open : ""}`} onClick={close} aria-hidden />
      <aside className={`${b.plate} ${sel ? b.open : ""}`} role="dialog" aria-modal="false" aria-label="관계 플레이트" aria-hidden={!sel}
        style={{ ["--pc" as string]: sel ? colorOf(sel) : "var(--acc)" }}>
        {sel && mine && (
          <>
            <div className={b.ph}>
              <span className="star" style={{ color: "var(--pc)", opacity: 1 }} /><span className="cap" style={{ fontSize: ".66rem" }}>Relation entry</span>
              <span className={b.ln} />
              <button ref={closeBtn} onClick={close} aria-label="닫기">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
              </button>
            </div>
            <div className={b.pa}>
              <div className={b.pic}>{sel.thumbnail ? <img src={sel.thumbnail} alt={sel.name} /> : <Crystal color={colorOf(sel)} label={sel.slug ? "미기록" : "이름만"} />}</div>
              <div><div className={b.pno}>{sel.ocNumber ? `No. ${sel.ocNumber}` : "Outside the dex"}</div><h3>{sel.name}</h3></div>
            </div>
            <p className={`${b.ln1} ${sel.oneLine ? "" : b.wait}`}>
              {sel.oneLine ?? (sel.slug ? "문서 준비 중 — 아직 한 줄도 적히지 않았어요." : "인명록 밖 인물 — 관계 속 이름으로만 기록돼 있어요.")}
            </p>
            <ul className="rows data">
              {mine.out.map((e) => <li key={e.id} className="r"><span className="k">→ {e.to.name}</span><span className="lead" /><span className="v">{e.label || "—"}</span></li>)}
              {mine.inc.map((e) => <li key={e.id} className="r"><span className="k">← {e.from.name}</span><span className="lead" /><span className="v">{e.label || "—"}</span></li>)}
            </ul>
            <div className={b.act}>
              {sel.slug ? <Link className="lk cap" href={`/characters/${sel.slug}`}>문서 열기 →</Link> : <span className="mute" style={{ fontSize: ".84rem" }}>연결된 문서가 없어요.</span>}
            </div>
          </>
        )}
      </aside>
      </Portal>
    </div>
  );
}
