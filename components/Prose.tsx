// 설정집 본문 — 문단 · 소제목 · 용어 목록(네모별 구분)
import { toBlocks } from "@/lib/format";
import styles from "./Prose.module.css";

export default function Prose({ text, lead = false }: { text: string | null; lead?: boolean }) {
  const blocks = toBlocks(text);
  return (
    <div className={`${styles.prose} ${lead ? styles.lead : ""}`}>
      {blocks.map((b, i) => {
        if (b.kind === "terms") return (
          <ul key={i} className={styles.terms}>
            {b.items.map((t) => <li key={t}>{t}</li>)}
          </ul>
        );
        if (b.kind === "sub") return (
          <div key={i} className={styles.sub}>
            <h3>{b.title}</h3>
            {b.lines.map((l, k) => <p key={k}>{l}</p>)}
          </div>
        );
        return <p key={i}>{b.lines.map((l, k) => <span key={k}>{k > 0 && <br />}{l}</span>)}</p>;
      })}
    </div>
  );
}
