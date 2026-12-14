// 도감 타일 (링크판) — 세계관 인물 목록 등에서 인명록과 같은 모양으로
import Link from "next/link";
import type { CharacterSummary } from "@/lib/types";
import { OWNER_COLOR, OwnerBadge, Snowflake, nameHue } from "./Motifs";
import styles from "./CharacterBrowser.module.css";

export const tileColor = (c: Pick<CharacterSummary, "accentColor" | "category" | "name">) =>
  c.accentColor ?? (c.category === "owner" ? OWNER_COLOR : nameHue(c.name));

export default function DexTile({ c, i = 0 }: { c: CharacterSummary; i?: number }) {
  return (
    <Link href={`/characters/${c.slug}`} className={`${styles.tile} ${c.thumbnail ? styles.doc : ""} ${c.category === "owner" ? styles.owner : ""}`}
      style={{ ["--pc" as string]: tileColor(c) }} aria-label={`${c.ocNumber} ${c.name} 문서`}>
      <span className={styles.no}>{c.ocNumber}<i /></span>
      <span className={styles.art}>
        {c.thumbnail ? <img src={c.thumbnail} alt="" loading="lazy" />
          : <>{i % 3 === 1 ? <Snowflake className={styles.oc} /> : <span className={styles.ob} />}<small>미기록</small></>}
      </span>
      <span className={styles.name}>{c.name}{c.category === "owner" && <> <OwnerBadge /></>}</span>
    </Link>
  );
}
