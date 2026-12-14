"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { INDEX_EN, INDEX_KO, compareKo, indexKey, matches } from "@/lib/hangul";
import type { CharacterSummary } from "@/lib/types";
import styles from "./CharacterBrowser.module.css";

type Tab = "all" | "oc" | "community";
type Sort = "number" | "name";
type View = "tile" | "index";

const TABS: { key: Tab; label: string }[] = [
  { key: "all", label: "전체" }, { key: "oc", label: "OC" }, { key: "community", label: "커뮤" },
];

// 이름이 없는 미기록 캐릭터의 은은한 색 (이름 해시)
function hue(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `hsl(${h} 45% 70%)`;
}

export default function CharacterBrowser({ characters }: { characters: CharacterSummary[] }) {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [sort, setSort] = useState<Sort>("number");
  const [view, setView] = useState<View>("tile");
  const [letter, setLetter] = useState<string | null>(null);
  const [onlyDoc, setOnlyDoc] = useState(false);
  const [plate, setPlate] = useState<CharacterSummary | null>(null);
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("focus")) search.current?.focus();
  }, []);

  const list = useMemo(() => {
    const owner = characters.filter((c) => c.category === "owner");
    let rest = characters.filter((c) => c.category !== "owner");
    if (tab !== "all") rest = rest.filter((c) => c.category === tab);
    if (onlyDoc) rest = rest.filter((c) => c.documented);
    rest = rest.filter((c) => matches(q, [c.name, c.ocNumber, ...(c.aliases ?? []), c.englishName ?? ""]));
    if (letter && view === "tile") rest = rest.filter((c) => indexKey(c.name) === letter);
    const rank = (c: CharacterSummary) => (c.category === "community" ? 1 : 0);
    rest.sort(sort === "name" ? (a, b) => compareKo(a.name, b.name) : (a, b) => rank(a) - rank(b) || a.ocNumber.localeCompare(b.ocNumber));
    // 오너캐는 검색어와 맞을 때만 숨김 — 그 외엔 항상 맨 앞
    const ownerShown = owner.filter((c) => matches(q, [c.name, c.ocNumber, ...c.aliases]) && !letter);
    return { owner: ownerShown, rest };
  }, [characters, q, tab, sort, letter, onlyDoc, view]);

  const groups = useMemo(() => {
    const map = new Map<string, CharacterSummary[]>();
    for (const c of [...list.rest].sort((a, b) => compareKo(a.name, b.name))) {
      const k = indexKey(c.name);
      map.set(k, [...(map.get(k) ?? []), c]);
    }
    return [...INDEX_KO, ...INDEX_EN, "#"].filter((k) => map.has(k)).map((k) => ({ key: k, items: map.get(k)! }));
  }, [list.rest]);

  const available = useMemo(() => new Set(characters.map((c) => indexKey(c.name))), [characters]);
  const total = list.owner.length + list.rest.length;

  const jump = (k: string) => {
    if (view === "index") document.getElementById(`idx-${k}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    else setLetter((cur) => (cur === k ? null : k));
  };

  const Tile = ({ c }: { c: CharacterSummary }) => (
    <button className={`${styles.tile} ${c.category === "owner" ? styles.owner : ""}`} onClick={() => setPlate(c)}
      style={{ ["--pc" as string]: c.accentColor ?? hue(c.name) }}>
      <span className={`${styles.no} num`}>{c.ocNumber}</span>
      <span className={styles.art}>
        {c.thumbnail ? <img src={c.thumbnail} alt="" loading="lazy" /> : <i aria-hidden />}
      </span>
      <span className={styles.name}>{c.name}</span>
      {c.category === "owner" && <span className={styles.badge}>오너캐</span>}
      {!c.documented && c.category !== "owner" && <span className={styles.pending}>미기록</span>}
    </button>
  );

  const Row = ({ c }: { c: CharacterSummary }) => (
    <li>
      <button onClick={() => setPlate(c)} className={styles.row}>
        <span className="num mute">{c.ocNumber}</span>
        <span className={styles.rowName}>{c.name}{c.category === "owner" && <em> · 오너캐</em>}</span>
        <span className="lead" style={{ flex: 1, borderBottom: "1px dotted var(--line)" }} />
        <span className="mute">{c.aliases.slice(0, 1).join("")}{c.aliases.length ? " · " : ""}{c.category === "community" ? "커뮤" : c.category === "owner" ? "오너캐" : "OC"}</span>
      </button>
    </li>
  );

  return (
    <div>
      <div className={styles.controls}>
        <input ref={search} className="input" placeholder="이름, 별칭, 번호, 초성(ㅎㅋㅁ)으로 찾기" value={q}
          onChange={(e) => setQ(e.target.value)} aria-label="캐릭터 검색" />
        <div className={styles.line}>
          <div role="tablist" className={styles.tabs}>
            {TABS.map((t) => (
              <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}>{t.label}</button>
            ))}
          </div>
          <span className="mute num" style={{ fontSize: ".8rem" }}>{total} / {characters.length}</span>
        </div>
        <div className={styles.line}>
          <div className={styles.tabs}>
            <button aria-pressed={view === "tile"} onClick={() => setView("tile")}>Tile</button>
            <button aria-pressed={view === "index"} onClick={() => { setView("index"); setLetter(null); }}>Index</button>
          </div>
          <div className={styles.tabs}>
            <button aria-pressed={sort === "number"} onClick={() => setSort("number")}>번호순</button>
            <button aria-pressed={sort === "name"} onClick={() => setSort("name")}>가나다순</button>
            <button aria-pressed={onlyDoc} onClick={() => setOnlyDoc((v) => !v)}>문서화만</button>
          </div>
        </div>
        <nav className={styles.cho} aria-label="초성 색인">
          {[...INDEX_KO, ...INDEX_EN].map((k) => (
            <button key={k} disabled={!available.has(k)} aria-pressed={letter === k} onClick={() => jump(k)}>{k}</button>
          ))}
        </nav>
      </div>

      {view === "tile" ? (
        <div className={styles.grid}>
          {list.owner.map((c) => <Tile key={c.id} c={c} />)}
          {list.rest.map((c) => <Tile key={c.id} c={c} />)}
        </div>
      ) : (
        <div>
          {list.owner.length > 0 && (
            <section className={styles.group}>
              <h3 className={styles.gh}>OWNER · 오너캐</h3>
              <ul className={styles.rows}>{list.owner.map((c) => <Row key={c.id} c={c} />)}</ul>
            </section>
          )}
          {groups.map((g) => (
            <section key={g.key} id={`idx-${g.key}`} className={styles.group}>
              <h3 className={styles.gh}>{g.key} <small className="mute num">{g.items.length}</small></h3>
              <ul className={styles.rows}>{g.items.map((c) => <Row key={c.id} c={c} />)}</ul>
            </section>
          ))}
        </div>
      )}
      {total === 0 && <p className="mute" style={{ padding: "40px 0" }}>찾는 이름이 없어요.</p>}

      {plate && (
        <div className={styles.sheet} role="dialog" aria-label={`${plate.name} 도감`} onClick={() => setPlate(null)}>
          <div className="glass" onClick={(e) => e.stopPropagation()}>
            <div className="num mute" style={{ fontSize: ".8rem" }}>No. {plate.ocNumber} · {plate.category === "owner" ? "오너캐" : plate.category === "community" ? "커뮤" : "OC"}</div>
            <div className="serif" style={{ fontSize: "2rem", lineHeight: 1.1, margin: "4px 0" }}>{plate.name}</div>
            {plate.aliases.length > 0 && <div className="mute">{plate.aliases.join(" · ")}</div>}
            <p style={{ margin: "12px 0 16px" }}>{plate.oneLine ?? <span className="mute">문서 준비 중</span>}</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Link className="btn primary" href={`/characters/${plate.slug}`}>문서 열기</Link>
              <button className="btn" onClick={() => setPlate(null)}>닫기</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
