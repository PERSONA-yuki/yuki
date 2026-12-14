import Link from "next/link";
import { notFound } from "next/navigation";
import DepthToc from "@/components/DepthToc";
import { Crystal, OWNER_COLOR, OwnerBadge, nameHue } from "@/components/Motifs";
import { getCharacter, getCharacters } from "@/lib/data";
import styles from "./detail.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const c = await getCharacter((await params).slug);
  return { title: c ? `${c.ocNumber} ${c.name}` : "문서 없음" };
}

const d10 = (s: string | null) => (s ? s.slice(0, 10).replace(/-/g, ".") : null);

export default async function CharacterPage({ params }: Props) {
  const { slug } = await params;
  const [c, all] = await Promise.all([getCharacter(slug), getCharacters()]);
  if (!c) notFound();
  const i = all.findIndex((x) => x.slug === slug);
  const prev = all[i - 1];
  const next = all[i + 1];
  const cat = c.category === "owner" ? "오너캐" : c.category === "community" ? "커뮤" : "OC";
  const pc = c.accentColor ?? (c.category === "owner" ? OWNER_COLOR : nameHue(c.name));
  const big = c.englishName ? c.englishName : c.name;
  const head = c.sections[0]?.rows.slice(0, 5) ?? [];

  // 내용이 있는 항목만 목차에
  const secs: { id: string; title: string; body: React.ReactNode }[] = [];
  if (c.oneLine) secs.push({ id: "line", title: "한 줄", body: <p className={styles.flat}>{c.oneLine}</p> });
  for (const s of c.sections) secs.push({
    id: s.key, title: s.title,
    body: <ul className="rows data">{s.rows.map((r) => <li key={r.label} className="r"><span className="k">{r.label}</span><span className="lead" /><span className="v">{r.value}</span></li>)}</ul>,
  });
  if (c.variants.length) secs.push({
    id: "au", title: "AU",
    body: <ul className="rows data">{c.variants.map((v) => <li key={v.name} className="r"><span className="k">{v.name}</span><span className="lead" /><span className="v">{v.summary}</span></li>)}</ul>,
  });
  if (c.relations.length) secs.push({
    id: "relation", title: "관계",
    body: (
      <ul className="rows data">
        {c.relations.map((r) => (
          <li key={r.name} className="r">
            <span className="star" style={{ color: "var(--pc)" }} />
            <span className={styles.rn}>{r.slug ? <Link href={`/characters/${r.slug}`}>{r.name}</Link> : r.name}</span>
            <span className="lead" /><span className="v mute">{[r.label, r.description].filter(Boolean).join(" · ")}</span>
          </li>
        ))}
      </ul>
    ),
  });
  if (c.worldName) secs.push({ id: "world", title: "세계관", body: <p className={styles.world}><span className="cap mute" style={{ fontSize: ".66rem" }}>World</span>{c.worldSlug ? <Link className={styles.wl} href={`/worlds/${c.worldSlug}`}><b>{c.worldName}</b><span aria-hidden>→</span></Link> : <b>{c.worldName}</b>}</p> });
  if (c.gallery.length) secs.push({
    id: "gallery", title: "갤러리",
    body: <div className={styles.gal}>{c.gallery.map((g) => <a key={g.src} href={g.src} target="_blank" rel="noreferrer"><img src={g.src} alt={g.caption ?? `${c.name} 갤러리`} loading="lazy" /></a>)}</div>,
  });
  secs.push({
    id: "record", title: "기록 이력",
    body: (
      <>
        <ul className="rows data">
          <li className="r"><span className="k">고유번호</span><span className="lead" /><span className="v">{c.ocNumber}</span></li>
          <li className="r"><span className="k">분류</span><span className="lead" /><span className="v">{cat}{c.worldName ? ` · ${c.worldName}` : ""}</span></li>
          {c.createdAt && <li className="r"><span className="k">등록일</span><span className="lead" /><span className="v">{d10(c.createdAt)}</span></li>}
          {c.updatedAt && <li className="r"><span className="k">최종 수정일</span><span className="lead" /><span className="v">{d10(c.updatedAt)}</span></li>}
        </ul>
        {c.revisions.length > 0 && (
          <ul className={`rows data ${styles.hist}`}>
            {c.revisions.map((r) => <li key={r.date + r.summary} className="r"><span className={styles.hd}>{r.date.replace(/-/g, ".")}</span><span className="k">{r.summary}</span><span className="lead" /></li>)}
          </ul>
        )}
      </>
    ),
  });
  const depth = (k: number) => `${(k + 1) * 300} m`;

  return (
    <article className={styles.det} style={{ ["--pc" as string]: pc }}>
      <div className={styles.stage}>
        <div className={styles.strip}>
          <div className={styles.meta}>
            <span>No.<b>{c.ocNumber}</b></span><span>분류<b>{cat}</b></span>
            {c.worldName && <span>세계관<b>{c.worldName}</b></span>}
            {c.createdAt && <span>등록<b>{d10(c.createdAt)}</b></span>}
            {c.updatedAt && <span>수정<b>{d10(c.updatedAt)}</b></span>}
          </div>
          <div className={styles.pv}>
            {prev ? <Link href={`/characters/${prev.slug}`} aria-label={`이전 항목: ${prev.ocNumber} ${prev.name}`}>◀ {prev.ocNumber} <span className={styles.nmx}>{prev.name}</span></Link> : <span aria-hidden>◀ —</span>}
            <i />
            {next ? <Link href={`/characters/${next.slug}`} aria-label={`다음 항목: ${next.ocNumber} ${next.name}`}>{next.ocNumber} <span className={styles.nmx}>{next.name}</span> ▶</Link> : <span aria-hidden>— ▶</span>}
          </div>
        </div>
        <div className={styles.art}>
          {c.profileImage ? <img src={c.profileImage} alt={`${c.name} 대표 일러스트`} /> : <div className={styles.cry}><Crystal color={pc} label={c.category === "owner" ? "문서 준비 중" : "미기록"} /></div>}
          <div className={styles.tint} />
        </div>
        <div className={styles.panel}>
          <div className="cap mute" style={{ fontSize: ".64rem" }}>Dex entry · No. {c.ocNumber}</div>
          <h1>{big}</h1>
          <div className={styles.kr}>{c.name}{c.category === "owner" && <> <OwnerBadge /></>}<span>{[c.codename, c.tagline ?? c.type].filter(Boolean).join(" · ")}</span></div>
          <p className={styles.oneline}>{c.oneLine ?? <span className="mute">문서 준비 중 — 아직 한 줄도 적히지 않았어요.</span>}</p>
          {head.length > 0 && (
            <ul className="rows data">{head.map((r) => <li key={r.label} className="r"><span className="k">{r.label}</span><span className="lead" /><span className="v">{r.value}</span></li>)}</ul>
          )}
        </div>
      </div>

      {c.quote && (
        <div className={styles.first}>
          <span className="cap">Fragment 01</span>
          <p>{c.quote}</p>
          {c.relations[0] && <small>— {c.name} → {c.relations[0].name}</small>}
        </div>
      )}

      <div className={styles.body}>
        <DepthToc items={secs.map((s, k) => ({ id: s.id, title: s.title, depth: depth(k) }))} />
        <div>
          {secs.map((s, k) => (
            <section key={s.id} id={s.id} className={styles.sec}>
              <h2><small>{String(k + 1).padStart(2, "0")}</small>{s.title}<em>{depth(k)}</em></h2>
              {s.body}
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
