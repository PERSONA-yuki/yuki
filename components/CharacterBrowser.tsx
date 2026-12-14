"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { INDEX_EN, INDEX_KO, compareKo, indexKey, matches } from "@/lib/hangul";
import type { CharacterSummary } from "@/lib/types";
import { Crystal, OWNER_COLOR, OwnerBadge, Snowflake, Star4, Tail, nameHue } from "./Motifs";
import Portal from "./Portal";
import styles from "./CharacterBrowser.module.css";

type Tab = "all" | "oc" | "community";
type Sort = "number" | "name";
type View = "tile" | "index";

const TABS: { key: Tab; label: string }[] = [
  { key: "all", label: "전체" }, { key: "oc", label: "OC" }, { key: "community", label: "커뮤" },
];
const OWNER_KEY = "OWNER";
const colorOf = (c: CharacterSummary) => c.accentColor ?? (c.category === "owner" ? OWNER_COLOR : nameHue(c.name));
const catLabel = (c: CharacterSummary) => (c.category === "owner" ? "오너캐" : c.category === "community" ? "커뮤" : "OC");

function Hl({ text, q }: { text: string; q: string }) {
  const k = q ? text.toLowerCase().indexOf(q.trim().toLowerCase()) : -1;
  if (k < 0 || !q.trim()) return <>{text}</>;
  const n = q.trim().length;
  return <>{text.slice(0, k)}<mark>{text.slice(k, k + n)}</mark>{text.slice(k + n)}</>;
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
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setPlate(null); };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);

  const list = useMemo(() => {
    const owner = characters.filter((c) => c.category === "owner");
    let rest = characters.filter((c) => c.category !== "owner");
    if (tab !== "all") rest = rest.filter((c) => c.category === tab);
    if (onlyDoc) rest = rest.filter((c) => c.documented);
    rest = rest.filter((c) => matches(q, [c.name, c.ocNumber, ...(c.aliases ?? []), c.englishName ?? ""]));
    if (letter && letter !== OWNER_KEY && view === "tile") rest = rest.filter((c) => indexKey(c.name) === letter);
    if (letter === OWNER_KEY && view === "tile") rest = [];
    const rank = (c: CharacterSummary) => (c.category === "community" ? 1 : 0);
    rest.sort(sort === "name" ? (a, b) => compareKo(a.name, b.name) : (a, b) => rank(a) - rank(b) || a.ocNumber.localeCompare(b.ocNumber));
    // 오너캐는 항상 맨 앞 (검색어·글자 필터와 맞지 않을 때만 숨김)
    const ownerShown = owner.filter((c) => (tab !== "community") && matches(q, [c.name, c.ocNumber, ...c.aliases, "오너캐"]) && (!letter || letter === OWNER_KEY || view === "index"));
    return { owner: ownerShown, rest };
  }, [characters, q, tab, sort, letter, onlyDoc, view]);

  const groups = useMemo(() => {
    const map = new Map<string, CharacterSummary[]>();
    for (const c of [...list.rest].sort(sort === "name" ? (a, b) => compareKo(a.name, b.name) : () => 0)) {
      const k = indexKey(c.name);
      map.set(k, [...(map.get(k) ?? []), c]);
    }
    return [...INDEX_KO, ...INDEX_EN, "#"].filter((k) => map.has(k)).map((k) => ({ key: k, items: map.get(k)! }));
  }, [list.rest, sort]);

  const available = useMemo(() => {
    const set = new Set(list.rest.map((c) => indexKey(c.name)));
    if (list.owner.length) set.add(OWNER_KEY);
    return set;
  }, [list]);
  const ordered = useMemo(() => [...list.owner, ...(view === "index" ? groups.flatMap((g) => g.items) : list.rest)], [list, groups, view]);
  const total = list.owner.length + list.rest.length;

  const jump = (k: string | null) => {
    if (view === "index") {
      setLetter(k);
      const el = document.getElementById(k ? `idx-${k}` : "dex-out");
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - (k ? 112 : 160), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    } else setLetter(k);
  };

  const pos = plate ? ordered.findIndex((c) => c.id === plate.id) : -1;

  const art = (c: CharacterSummary, i: number) => {
    if (c.thumbnail) return <img src={c.thumbnail} alt="" loading="lazy" />;
    if (c.category === "owner") return <><span className={styles.yk}><Snowflake /></span><small>문서 준비 중</small></>;
    return <>{i % 3 === 1 ? <Snowflake className={styles.oc} /> : <span className={styles.ob} />}{i % 5 === 0 && <Star4 className={styles.tw} />}<small>미기록</small></>;
  };

  const Tile = ({ c, i }: { c: CharacterSummary; i: number }) => (
    <button className={`${styles.tile} ${c.thumbnail ? styles.doc : ""} ${c.category === "owner" ? styles.owner : ""} ${plate?.id === c.id ? styles.sel : ""}`}
      onClick={() => setPlate(c)} style={{ ["--pc" as string]: colorOf(c) }} aria-label={`${c.ocNumber} ${c.name}`}>
      <span className={styles.no}>{c.ocNumber}<i /></span>
      <span className={styles.art}>{art(c, i)}</span>
      <span className={styles.name}><Hl text={c.name} q={q} />{c.category === "owner" && <> <OwnerBadge /></>}</span>
    </button>
  );

  const Row = ({ c }: { c: CharacterSummary }) => (
    <li>
      <button onClick={() => setPlate(c)} className={`r ${styles.row} ${c.documented ? "" : styles.un}`} style={{ ["--pc" as string]: colorOf(c) }}>
        <span className={styles.rno}><Hl text={c.ocNumber} q={q} /></span>
        <span className="star" style={{ color: "var(--pc)", opacity: c.documented ? 1 : 0.5 }} />
        <span className={styles.rname}><Hl text={c.name} q={q} /></span>
        <span className="lead" />
        <span className={`v ${styles.rv}`}>
          {c.aliases.length > 0 && <><Hl text={c.aliases[0]} q={q} /> · </>}
          {c.category === "owner" ? <OwnerBadge /> : catLabel(c)}{c.documented && c.category !== "owner" && <b> · 문서화</b>}
        </span>
      </button>
    </li>
  );

  return (
    <div>
      <div className={styles.tools}>
        <div className={styles.trow}>
          <label className={styles.search}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden><circle cx="10.5" cy="10.5" r="6.2" /><path d="M7.6 8.6a3.4 3.4 0 0 1 2.3-1.7" /><path d="M15.2 15.2l4.6 4.6" /></svg>
            <input id="dex-search" ref={search} placeholder="이름, 별칭, 번호, 초성(ㅎㅋㅁ)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="캐릭터 검색" autoComplete="off" />
          </label>
          <select className={styles.sel} value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="정렬">
            <option value="number">번호순</option><option value="name">가나다순</option>
          </select>
        </div>
        <div className={styles.trow}>
          <div className={styles.utabs} role="tablist" aria-label="분류">
            {TABS.map((t) => <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}>{t.label}</button>)}
          </div>
          <button className={styles.chk} aria-pressed={onlyDoc} onClick={() => setOnlyDoc((v) => !v)}><b />문서화된 것만</button>
          <span className={styles.cnt}>{total} / {characters.length}</span>
          <div className={styles.utabs} aria-label="보기">
            <button aria-pressed={view === "tile"} onClick={() => setView("tile")}>Tile</button>
            <button aria-pressed={view === "index"} onClick={() => { setView("index"); setLetter(null); }}>Index</button>
          </div>
        </div>
      </div>

      <div className={styles.field} id="dex-out">
        <nav className={styles.jump} aria-label="초성 · 알파벳 색인">
          <div className={styles.cho}>
            <button aria-pressed={!letter} onClick={() => jump(null)}>전체</button>
            <button className={styles.own} aria-pressed={letter === OWNER_KEY} disabled={!available.has(OWNER_KEY)} onClick={() => jump(OWNER_KEY)}>오너캐</button>
            <span className={styles.gap} />
            {INDEX_KO.map((k) => <button key={k} disabled={!available.has(k)} aria-pressed={letter === k} onClick={() => jump(k)}>{k}</button>)}
            <span className={styles.gap} />
            {INDEX_EN.map((k) => <button key={k} className={styles.lt} disabled={!available.has(k)} aria-pressed={letter === k} onClick={() => jump(k)}>{k}</button>)}
          </div>
        </nav>
        <div className={styles.legend}><span><i className={styles.f} />문서화</span><span><i />미기록 · 문서 준비 중</span></div>

        {view === "tile" ? (
          <div className={styles.dex}>
            {[...list.owner, ...list.rest].map((c, i) => <Tile key={c.id} c={c} i={i} />)}
          </div>
        ) : (
          <div className={styles.ix}>
            {list.owner.length > 0 && (
              <section className={`${styles.grp} ${styles.ownGrp}`} id={`idx-${OWNER_KEY}`}>
                <div className={styles.gh}><Tail /><b>OWNER · 오너캐</b><span className={styles.ln} /><small>{String(list.owner.length).padStart(3, "0")}</small></div>
                <ul className={`rows data ${styles.lrows}`}>{list.owner.map((c) => <Row key={c.id} c={c} />)}</ul>
              </section>
            )}
            {groups.map((g) => (
              <section key={g.key} id={`idx-${g.key}`} className={styles.grp}>
                <div className={styles.gh}><Star4 /><b>{g.key}</b><span className={styles.ln} /><small>{String(g.items.length).padStart(3, "0")}</small></div>
                <ul className={`rows data ${styles.lrows}`}>{g.items.map((c) => <Row key={c.id} c={c} />)}</ul>
              </section>
            ))}
          </div>
        )}
        {total === 0 && <p className={styles.empty}>이 깊이에서는 아무것도 건져지지 않았어요.</p>}
      </div>

      <Portal>
      <div className={`${styles.scrim} ${plate ? styles.open : ""}`} onClick={() => setPlate(null)} aria-hidden />
      <aside className={`${styles.plate} ${plate ? styles.open : ""}`} aria-label="도감 플레이트" aria-hidden={!plate}
        style={{ ["--pc" as string]: plate ? colorOf(plate) : "var(--acc)" }}>
        {plate && (
          <>
            <div className={styles.ph}>
              <span className="star" style={{ color: "var(--pc)", opacity: 1 }} /><span className="cap" style={{ fontSize: ".66rem" }}>Dex entry</span>
              {plate.category === "owner" && <OwnerBadge />}
              <span className={styles.ln} />
              <button onClick={() => setPlate(null)} aria-label="닫기">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
              </button>
            </div>
            <div className={styles.pa}>
              <div className={styles.pic}>{plate.thumbnail ? <img src={plate.thumbnail} alt={plate.name} /> : <Crystal color={colorOf(plate)} label={plate.category === "owner" ? "문서 준비 중" : "미기록"} />}</div>
              <div><div className={styles.pno}>No. {plate.ocNumber}</div><h3>{plate.name}</h3><p className={styles.al}>{plate.aliases.join(" · ") || plate.englishName || " "}</p></div>
            </div>
            <p className={`${styles.ln1} ${plate.oneLine ? "" : styles.wait}`}>{plate.oneLine ?? "문서 준비 중 — 아직 한 줄도 적히지 않았어요."}</p>
            <ul className="rows data">
              <li className="r"><span className="k">분류</span><span className="lead" /><span className="v">{plate.category === "oc" ? "OC · 인명록" : catLabel(plate)}</span></li>
              {plate.aliases.length > 0 && <li className="r"><span className="k">다른 이름</span><span className="lead" /><span className="v">{plate.aliases.join(" · ")}</span></li>}
              {plate.worldName && <li className="r"><span className="k">세계관</span><span className="lead" /><span className="v">{plate.worldName}</span></li>}
              <li className="r"><span className="k">상태</span><span className="lead" /><span className="v">{plate.documented ? `문서화${plate.updatedAt ? ` · ${plate.updatedAt.slice(0, 10).replace(/-/g, ".")} 수정` : ""}` : "미기록"}</span></li>
            </ul>
            <div className={styles.act}>
              <Link className="lk cap" href={`/characters/${plate.slug}`}>문서 열기 →</Link>
              <span className={styles.pn}>
                <button aria-label="이전 항목" disabled={pos <= 0} onClick={() => setPlate(ordered[pos - 1])}>◀</button>
                <button aria-label="다음 항목" disabled={pos < 0 || pos >= ordered.length - 1} onClick={() => setPlate(ordered[pos + 1])}>▶</button>
              </span>
            </div>
          </>
        )}
      </aside>
      </Portal>
    </div>
  );
}
