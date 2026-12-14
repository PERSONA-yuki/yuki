"use client";
// 오늘의 캐릭터 — 도감 플레이트 + 무작위로 한 명
import Link from "next/link";
import { useState } from "react";
import type { CharacterPick } from "@/lib/types";
import { Crystal, OWNER_COLOR, OwnerBadge, nameHue } from "./Motifs";
import styles from "./TodayPick.module.css";

export const colorOf = (c: CharacterPick) => c.accentColor ?? (c.category === "owner" ? OWNER_COLOR : nameHue(c.name));

export default function TodayPick({ characters }: { characters: CharacterPick[] }) {
  const first = Math.max(0, characters.findIndex((c) => c.documented && c.category !== "owner"));
  const [i, setI] = useState(first);
  const c = characters[i];
  if (!c) return null;
  const pc = colorOf(c);
  const cat = c.category === "owner" ? "Owner" : c.category === "community" ? "Community" : "OC";
  const reroll = () => setI(Math.floor(Math.random() * characters.length));

  return (
    <div className={styles.today} style={{ ["--pc" as string]: pc }}>
      <div className={styles.spec}>
        {c.thumbnail ? <img src={c.thumbnail} alt={c.name} /> : <Crystal color={pc} label={c.category === "owner" ? "문서 준비 중" : "미기록"} />}
        <span className={`cap ${styles.tag}`}>Dex entry</span>
      </div>
      <div>
        <div className={styles.no}>No. {c.ocNumber} <span className="cap">{cat}{c.worldName ? ` · ${c.worldName}` : ""}</span></div>
        <h3 className={`${styles.tname} ${c.documented && c.englishName ? "" : styles.kr}`}>
          {c.documented && c.englishName ? c.englishName : c.name}
        </h3>
        <div className={styles.tkr}>{c.documented && c.englishName ? c.name : c.aliases.join(" · ")} {c.category === "owner" && <OwnerBadge />}</div>
        <p className={`${styles.q} ${c.oneLine ? "" : styles.wait}`}>{c.oneLine ?? "문서 준비 중 — 아직 한 줄도 적히지 않았어요."}</p>
        <ul className="rows data">
          <li className="r"><span className="k">상태</span><span className="lead" /><span className="v">{c.documented ? "문서화" : "미기록"}</span></li>
        </ul>
        <div className="links">
          <Link className="lk cap" href={`/characters/${c.slug}`}>{c.documented ? "Read the record →" : "도감에서 보기 →"}</Link>
          <button className="lk m" onClick={reroll}>무작위로 한 명</button>
        </div>
      </div>
    </div>
  );
}
