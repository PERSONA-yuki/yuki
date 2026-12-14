"use client";
// 갤러리 — 캐릭터 칩 · 검색 · 정돈된 격자 · 라이트박스(이전/다음, 스와이프, 키보드)
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { dotDate } from "@/lib/format";
import { matches } from "@/lib/hangul";
import type { GalleryEntry } from "@/lib/types";
import { IconClose } from "./Icons";
import { Snowflake, Tail, nameHue } from "./Motifs";
import Portal from "./Portal";
import b from "./CharacterBrowser.module.css";
import styles from "./GalleryView.module.css";

const colorOf = (c: GalleryEntry["character"]) => c.accentColor ?? nameHue(c.name);

export default function GalleryView({ items }: { items: GalleryEntry[] }) {
  const [who, setWho] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [at, setAt] = useState<number | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const chars = useMemo(() => {
    const m = new Map<string, { c: GalleryEntry["character"]; n: number }>();
    for (const it of items) {
      const v = m.get(it.character.slug) ?? { c: it.character, n: 0 };
      v.n++;
      m.set(it.character.slug, v);
    }
    return [...m.values()].sort((x, y) => x.c.ocNumber.localeCompare(y.c.ocNumber));
  }, [items]);

  const shown = useMemo(() => items.filter((it) => (!who || it.character.slug === who)
    && matches(q, [it.caption ?? "", it.kind ?? "", it.character.name, it.character.ocNumber, it.drawnOn ?? "", it.credit ?? ""])), [items, who, q]);

  const cur = at !== null ? shown[at] : null;
  const go = useCallback((d: number) => setAt((i) => (i === null || !shown.length ? i : (i + d + shown.length) % shown.length)), [shown.length]);
  const close = useCallback(() => { setAt(null); opener.current?.focus(); }, []);

  useEffect(() => {
    if (at === null) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    box.current?.querySelector<HTMLElement>("[data-close]")?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "Tab" && box.current) { // 포커스 가두기
        const f = [...box.current.querySelectorAll<HTMLElement>("button, a[href]")];
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    addEventListener("keydown", k);
    return () => { removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [at, go, close]);

  // 이웃 그림 미리 읽기
  useEffect(() => {
    if (at === null || shown.length < 2) return;
    for (const d of [-1, 1]) { const img = new Image(); img.src = shown[(at + d + shown.length) % shown.length].src; }
  }, [at, shown]);

  if (items.length === 0) return (
    <div className={styles.empty}>
      <Snowflake />
      <p>전시실이 아직 비어 있어요.</p>
      <small>캐릭터 문서에 그림이 걸리면 이곳에 한 장씩 모여요.</small>
    </div>
  );

  return (
    <div>
      <div className={b.tools}>
        <div className={b.trow}>
          <label className={b.search}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden><circle cx="10.5" cy="10.5" r="6.2" /><path d="M7.6 8.6a3.4 3.4 0 0 1 2.3-1.7" /><path d="M15.2 15.2l4.6 4.6" /></svg>
            <input placeholder="제목, 이름, 날짜, 초성" value={q} onChange={(e) => setQ(e.target.value)} aria-label="그림 검색" autoComplete="off" />
          </label>
          <span className={b.cnt}>{shown.length} / {items.length}</span>
        </div>
        <div className={b.trow}>
          <div className={styles.chips} role="group" aria-label="캐릭터별 보기">
            <button aria-pressed={!who} onClick={() => setWho(null)}>전체<span>{items.length}</span></button>
            {chars.map(({ c, n }) => (
              <button key={c.slug} aria-pressed={who === c.slug} onClick={() => setWho(who === c.slug ? null : c.slug)} style={{ ["--pc" as string]: colorOf(c) }}>
                <i />{c.name}<span>{n}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className={styles.none}>이 물결에는 걸린 그림이 없어요. <button onClick={() => { setQ(""); setWho(null); }}>모두 보기</button></p>
      ) : (
        <ul className={styles.grid}>
          {shown.map((it, i) => (
            <li key={it.id} style={{ ["--pc" as string]: colorOf(it.character) }}>
              <button className={styles.fig} onClick={(e) => { opener.current = e.currentTarget; setAt(i); }}
                aria-label={`${it.caption ?? "제목 없는 그림"} — ${it.character.name}, 크게 보기`} aria-haspopup="dialog">
                <span className={styles.frame}><img src={it.src} alt="" loading={i > 5 ? "lazy" : undefined} /></span>
                <span className={styles.cap}>
                  <span className={styles.t}>{it.caption ?? <span className="mute">무제</span>}</span>
                  {it.drawnOn && <span className={styles.d}>{dotDate(it.drawnOn)}</span>}
                </span>
                <span className={styles.who}><i />{it.character.ocNumber} · {it.character.name}{it.kind ? ` · ${it.kind}` : ""}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {items.length < 6 && shown.length > 0 && <p className={styles.note}><Tail /> 그림은 캐릭터 문서마다 한 장씩 더 걸려요.</p>}

      {cur && at !== null && (
        <Portal>
        <div ref={box} className={styles.lb} role="dialog" aria-modal="true" aria-label={`그림 크게 보기: ${cur.caption ?? "무제"}`} style={{ ["--pc" as string]: colorOf(cur.character) }}
          onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
          onTouchEnd={(e) => {
            const s = touch.current; touch.current = null;
            if (!s) return;
            const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
            else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.4) close();
          }}>
          <div className={styles.lbScrim} onClick={close} aria-hidden />
          <div className={styles.lbTop}>
            <span className={styles.lbNo}>{String(at + 1).padStart(2, "0")} <i /> {String(shown.length).padStart(2, "0")}</span>
            <button data-close onClick={close} aria-label="닫기 (Esc)"><IconClose /></button>
          </div>
          <figure className={styles.lbFig} key={cur.id}>
            <img src={cur.src} alt={cur.caption ? `${cur.character.name} — ${cur.caption}` : `${cur.character.name} 그림`} />
          </figure>
          {shown.length > 1 && <>
            <button className={`${styles.nav} ${styles.prev}`} onClick={() => go(-1)} aria-label="이전 그림">◀</button>
            <button className={`${styles.nav} ${styles.next}`} onClick={() => go(1)} aria-label="다음 그림">▶</button>
          </>}
          <div className={styles.lbCap}>
            <div className={styles.lbT}>{cur.caption ?? "무제"}{cur.kind && <small>{cur.kind}</small>}</div>
            <ul className="rows data">
              {cur.drawnOn && <li className="r"><span className="k">날짜</span><span className="lead" /><span className="v num">{dotDate(cur.drawnOn)}</span></li>}
              {cur.credit && <li className="r"><span className="k">그림</span><span className="lead" /><span className="v">{cur.credit}</span></li>}
              <li className="r"><span className="k">인물</span><span className="lead" /><span className="v"><Link href={`/characters/${cur.character.slug}`} className={styles.lbLink}>{cur.character.ocNumber} {cur.character.name} 문서 →</Link></span></li>
            </ul>
          </div>
        </div>
        </Portal>
      )}
    </div>
  );
}
