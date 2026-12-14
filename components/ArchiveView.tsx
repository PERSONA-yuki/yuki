"use client";
// 기록 보관소 — 종류 필터 + 깊이 레일 위 FRAGMENT: 변경 이력(월별) · 과거 설정 · 공지
import Link from "next/link";
import { useMemo, useState } from "react";
import { dotDate } from "@/lib/format";
import type { ArchiveData, RevisionEntry } from "@/lib/types";
import { Flower, Snowflake, Star4, Tail } from "./Motifs";
import styles from "./ArchiveView.module.css";

type Kind = "all" | "rev" | "rec" | "notice";
const TYPE_LABEL: Record<RevisionEntry["targetType"], string> = { character: "Character", world: "World", site: "Site" };

function Mark({ n, title, depth }: { n: string; title: string; depth: string }) {
  return <div className="mark"><span className="cap">Fragment {n} · {title}</span><span className="ln" /><span className="m">{depth}</span></div>;
}

export default function ArchiveView({ data }: { data: ArchiveData }) {
  const [kind, setKind] = useState<Kind>("all");
  const months = useMemo(() => {
    const m = new Map<string, RevisionEntry[]>();
    for (const r of data.revisions) {
      const k = r.createdAt.slice(0, 7);
      m.set(k, [...(m.get(k) ?? []), r]);
    }
    return [...m.entries()];
  }, [data.revisions]);

  const tabs: { key: Kind; label: string; n: number }[] = [
    { key: "all", label: "전체", n: data.revisions.length + data.entries.length + data.notices.length },
    { key: "rev", label: "변경 이력", n: data.revisions.length },
    { key: "rec", label: "과거 설정", n: data.entries.length },
    { key: "notice", label: "공지", n: data.notices.length },
  ];
  const show = (k: Kind) => kind === "all" || kind === k;
  let no = 0;
  const next = () => String(++no).padStart(2, "0");

  return (
    <>
      <div className="wrap" style={{ maxWidth: 1180 }}>
        <div className={styles.tabs} role="group" aria-label="기록 종류">
          {tabs.filter((t) => t.key !== "notice" || t.n > 0).map((t) => (
            <button key={t.key} aria-pressed={kind === t.key} onClick={() => setKind(t.key)}>{t.label}<span>{t.n}</span></button>
          ))}
        </div>
      </div>

      <div className={`descent ${styles.descent}`}>
        {show("notice") && data.notices.length > 0 && (
          <section className="frag">
            <span className="nd"><Flower /></span>
            <div className="in">
              <Mark n={next()} title="공지" depth="1,500 m" />
              <ul className={styles.notices}>
                {[...data.notices].sort((x, y) => Number(y.pinned) - Number(x.pinned)).map((n) => (
                  <li key={n.id}>
                    <div className={styles.nh}>
                      <span className={styles.d}>{dotDate(n.publishedAt)}</span>
                      <span className="cap">{n.pinned ? "Pinned" : n.kind === "notice" ? "Notice" : "Update"}</span>
                    </div>
                    <h3>{n.title}</h3>
                    {n.body && <p>{n.body}</p>}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {show("rev") && (
          <section className="frag" id="revisions">
            <span className="nd"><Snowflake /></span>
            <div className="in">
              <Mark n={next()} title="변경 이력" depth="1,560 m" />
              <p className="opening">— 고쳐 쓴 날짜를 한 줄씩.</p>
              {months.length === 0 ? (
                <p className={styles.quiet}>아직 고쳐 쓴 기록이 없어요.</p>
              ) : months.map(([ym, list], mi) => (
                <details key={ym} className={styles.month} open={mi < 3}>
                  <summary>
                    <span className={styles.ym}>{ym.slice(0, 4)}<i>·</i>{ym.slice(5, 7)}</span>
                    <span className={styles.ln} />
                    <span className={styles.mc}>{list.length}건</span>
                    <span className={styles.chev} aria-hidden />
                  </summary>
                  <ol className={`rows data ${styles.revs}`}>
                    {list.map((r) => (
                      <li key={r.id} className="r">
                        <span className={styles.d}>{r.createdAt.slice(5, 10).replace("-", ".")}</span>
                        <span className={`${styles.ty} ${styles[r.targetType]}`}>{TYPE_LABEL[r.targetType]}</span>
                        <span className={styles.what}>
                          {r.target ? <Link href={r.target.href}>{r.target.name}{r.target.code && <small>{r.target.code}</small>}</Link> : <span className="mute">사이트 전체</span>}
                        </span>
                        <span className="lead" />
                        <span className={`v ${styles.sum}`}>{r.summary}</span>
                      </li>
                    ))}
                  </ol>
                </details>
              ))}
            </div>
          </section>
        )}

        {show("rec") && (
          <section className="frag" id="records">
            <span className="nd"><Star4 /></span>
            <div className="in">
              <Mark n={next()} title="과거 설정" depth="1,620 m" />
              <p className="opening">— 리메이크 전의 설정, 지금은 쓰지 않지만 버리지 않은 문장들.</p>
              {data.entries.length === 0 ? (
                <div className={styles.drawer}>
                  <div className={styles.slot} aria-hidden><i /><i /><i /></div>
                  <div>
                    <span className="cap">Empty drawer</span>
                    <p>아직 보관된 옛 설정이 없어요.</p>
                    <small>리메이크 전의 설정이나 접어 둔 초안이 생기면, 이 서랍에 날짜를 붙여 한 장씩 꽂아 둘게요.</small>
                  </div>
                </div>
              ) : (
                <ol className={styles.cards}>
                  {data.entries.map((e) => (
                    <li key={e.id}>
                      <div className={styles.cd}>
                        <span className={styles.cdate}>{e.recordedOn ? dotDate(e.recordedOn) : "날짜 미상"}</span>
                        {e.character && <Link className={styles.who} href={`/characters/${e.character.slug}`}><span className="star" />{e.character.ocNumber} {e.character.name}</Link>}
                      </div>
                      <h3>{e.title}</h3>
                      {e.body && <p>{e.body}</p>}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>
        )}

        <div className={`frag ${styles.end}`}>
          <span className="nd" style={{ color: "var(--lav)" }}><Tail /></span>
          <div className="in"><p className={styles.quiet}>— 여기가 보관소의 끝이에요. 더 깊은 곳은 <Link href="/play">놀이터 →</Link></p></div>
        </div>
      </div>
    </>
  );
}
