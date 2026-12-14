"use client";
// 바닥의 고래 = 오늘의 운세. 로컬 날짜로 시드를 만들어 그날은 누구에게나 같은 운세.
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import type { CharacterPick, Pools } from "@/lib/types";
import { Crystal, OwnerBadge, Star4, Tail, Whale } from "./Motifs";
import { colorOf } from "./TodayPick";
import styles from "./Fortune.module.css";

// 날짜 문자열로 고정되는 난수 — 같은 날은 누구에게나 같은 운세
function seeded(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; };
}
const localDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const WD = ["일", "월", "화", "수", "목", "금", "토"];

type Puff = { id: number; x: number; y: number; s: number; d: number; dx: number; dy: number; delay: number };

export default function Fortune({ pools, characters }: { pools: Pools; characters: CharacterPick[] }) {
  const [open, setOpen] = useState(false);
  const [blow, setBlow] = useState(0);
  const [puffs, setPuffs] = useState<Puff[]>([]);
  const card = useRef<HTMLDivElement>(null);

  const today = useMemo(() => {
    if (!open) return null;
    const date = localDate();
    const r = seeded(date);
    const one = <T,>(arr: T[] | undefined) => (arr && arr.length ? arr[Math.floor(r() * arr.length)] : undefined);
    const k1 = one(pools.keyword);
    let k2 = one(pools.keyword);
    for (let g = 0; g < 6 && k2 && k1 && k2.value === k1.value; g++) k2 = one(pools.keyword);
    return { date, day: WD[new Date().getDay()], oc: one(characters), color: one(pools.color), motif: one(pools.motif), keywords: [k1, k2].filter(Boolean), line: one(pools.line) };
  }, [open, pools, characters]);

  const ask = () => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) {
      setBlow((b) => b + 1);
      setPuffs(Array.from({ length: 11 }, (_, k) => ({
        id: Date.now() + k, x: 30 + Math.random() * 8, y: 18 + Math.random() * 10, s: 8 + Math.random() * 16,
        d: 1.1 + Math.random() * 0.9, dx: Math.random() * 120 - 60, dy: -90 - Math.random() * 150, delay: k * 0.05,
      })));
      setTimeout(() => setPuffs([]), 2400);
    }
    setOpen(true);
    if (!reduce) setTimeout(() => card.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 250);
  };
  const toTop = () => window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

  const oc = today?.oc;
  const pc = oc ? colorOf(oc) : "var(--acc)";

  return (
    <div>
      <button className={`${styles.whalebtn} ${blow ? (blow % 2 ? styles.blowA : styles.blowB) : ""}`} onClick={ask} aria-label="고래에게 오늘의 운세 묻기" aria-controls="fortune">
        <Whale className={styles.whale} />
        <span className={styles.hint}><Star4 />고래에게 오늘의 운세를 물어보세요<Star4 /></span>
        {puffs.map((p) => (
          <span key={p.id} className={styles.puff} style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.s, height: p.s, animationDuration: `${p.d}s`, animationDelay: `${p.delay}s`, ["--dx" as string]: `${p.dx}px`, ["--dy" as string]: `${p.dy}px` }} />
        ))}
      </button>

      <div id="fortune" ref={card} aria-live="polite">
        {today && oc && (
          <div className={styles.card} style={{ ["--pc" as string]: pc }}>
            <div className={styles.ch}>
              <Tail className={styles.ft} /><span className="cap" style={{ fontSize: ".66rem" }}>오늘의 운세</span><span className={styles.ln} />
              <span className={styles.date}>{today.date.replace(/-/g, ".")} ({today.day})</span>
            </div>
            <div className={styles.cb}>
              <div className={styles.pic}>{oc.thumbnail ? <img src={oc.thumbnail} alt={oc.name} /> : <Crystal color={pc} label={oc.category === "owner" ? "문서 준비 중" : "미기록"} />}</div>
              <div>
                <div className="cap mute" style={{ fontSize: ".6rem" }}>Today&apos;s OC · 오늘의 OC</div>
                <h3 className={styles.name}>{oc.name} {oc.category === "owner" && <OwnerBadge />}</h3>
                <p className={styles.al}>No. {oc.ocNumber}{oc.aliases.length ? ` · ${oc.aliases.join(" · ")}` : ""}</p>
              </div>
            </div>
            <ul className="rows data" style={{ marginTop: 16 }}>
              {today.color && <li className="r"><span className="k">행운의 색</span><span className="lead" /><span className="v"><i className="sw" style={{ background: today.color.extra ?? "transparent" }} />{today.color.value}</span></li>}
              {today.motif && <li className="r"><span className="k">행운의 모티브</span><span className="lead" /><span className="v">{today.motif.value}</span></li>}
              {today.keywords.length > 0 && <li className="r"><span className="k">행운의 키워드</span><span className="lead" /><span className="v">{today.keywords.map((k) => k!.value).join(" · ")}</span></li>}
            </ul>
            {today.line && <p className={styles.fline}>“{today.line.value}”<small>— Ublanc</small></p>}
            <div className={styles.act}>
              <Link className="lk" href={`/characters/${oc.slug}`}>오늘의 OC 보기 →</Link>
              <button className="lk m" onClick={toTop}>수면으로 올라가기 ↑</button>
              <span className={styles.note}>내일 새 운세</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
