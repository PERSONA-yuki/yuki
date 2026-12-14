import Link from "next/link";
import { Snowflake, Star4, Tail } from "@/components/Motifs";
import { getWorlds } from "@/lib/data";
import { dotDate, pad2, splitName } from "@/lib/format";
import styles from "./worlds.module.css";

export const metadata = { title: "World · 세계관" };

export default async function WorldsPage() {
  const worlds = await getWorlds();
  return (
    <div className="lhead page-top">
      <div className="cap">500m · 세계관 · Setting books</div>
      <h1>World</h1>
      <p>파편들이 살아가는 세계를 한 권씩 묶어 두었어요. 책등을 눌러 펼쳐 보세요.</p>

      <div className={styles.shelfHead}>
        <span className="cap">The shelf · 서가</span><span className={styles.ln} />
        <span className={styles.vols}><b>{pad2(worlds.length)}</b> vol.</span>
      </div>

      {worlds.length === 0 ? (
        <div className={styles.emptyShelf}>
          <Tail />
          <p>서가가 아직 비어 있어요.</p>
          <small>첫 번째 세계가 묶이면 이 자리에 책 한 권이 꽂혀요.</small>
        </div>
      ) : (
        <ol className={styles.shelf}>
          {worlds.map((w, i) => {
            const n = splitName(w.name);
            return (
              <li key={w.id} className={styles.vol}>
                <Link href={`/worlds/${w.slug}`} aria-label={`${w.name} 설정집 펼치기`}>
                  <span className={styles.spine} aria-hidden>
                    <span className={styles.vno}>Vol.{pad2(i + 1)}</span>
                    <span className={styles.vt}>{n.en}</span>
                    <Snowflake className={styles.sf} />
                  </span>
                  <span className={styles.cover}>
                    {w.cover ? <img src={w.cover} alt="" loading={i > 1 ? "lazy" : undefined} /> : <span className={styles.blank}><Star4 /></span>}
                    <span className={styles.sheen} />
                  </span>
                  <span className={styles.txt}>
                    <span className="cap">Volume {pad2(i + 1)} · Setting book</span>
                    <span className={styles.title}>{n.en}</span>
                    {n.ko && <span className={styles.ko}>{n.ko}</span>}
                    {w.summary && <span className={styles.sum}>{w.summary}</span>}
                    <span className={`rows data ${styles.meta}`}>
                      <span className="r"><span className="k">수록 장</span><span className="lead" /><span className="v num">{pad2(w.chapterCount)}</span></span>
                      <span className="r"><span className="k">이 세계의 인물</span><span className="lead" /><span className="v num">{pad2(w.characterCount)}</span></span>
                      {w.updatedAt && <span className="r"><span className="k">최종 수정</span><span className="lead" /><span className="v num">{dotDate(w.updatedAt)}</span></span>}
                    </span>
                    <span className={`lk cap ${styles.open}`}>Open the book →</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}

      <p className={styles.foot}><span className="star" /> 다음 권은 아직 물속에서 쓰이는 중이에요.</p>
    </div>
  );
}
