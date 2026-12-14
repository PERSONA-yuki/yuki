import Link from "next/link";
import { notFound } from "next/navigation";
import d from "@/app/characters/[slug]/detail.module.css";
import DepthToc from "@/components/DepthToc";
import DexTile from "@/components/DexTile";
import Prose from "@/components/Prose";
import { getWorld, getWorlds } from "@/lib/data";
import { dotDate, pad2, splitName } from "@/lib/format";
import styles from "../worlds.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const w = await getWorld((await params).slug);
  return { title: w ? `${w.name} · 세계관` : "문서 없음", description: w?.summary ?? undefined };
}

const WORLD_COLOR = "#8a9fe8";

export default async function WorldPage({ params }: Props) {
  const { slug } = await params;
  const [w, all] = await Promise.all([getWorld(slug), getWorlds()]);
  if (!w) notFound();
  const vol = Math.max(0, all.findIndex((x) => x.slug === w.slug)) + 1;
  const n = splitName(w.name);
  const withLine = w.characters.filter((c) => c.oneLine);

  // 수심: 세계관 메뉴(500 m)에서 장마다 조금씩 더 내려갑니다
  const depth = (k: number) => `${(500 + (k + 1) * 40).toLocaleString()} m`;
  const secs: { id: string; title: string; tag: string; body: React.ReactNode }[] = [];
  if (w.description) secs.push({ id: "prologue", title: "서문", tag: "Prologue", body: <Prose text={w.description} lead /> });
  w.sections.forEach((s, k) => secs.push({ id: `ch-${k + 1}`, title: s.title, tag: `Ch. ${pad2(k + 1)}`, body: <Prose text={s.body} /> }));
  secs.push({
    id: "people", title: "이 세계의 인물", tag: "Index",
    body: w.characters.length === 0 ? (
      <p className={styles.quiet}>아직 이 세계에 발을 들인 인물이 없어요. <Link href="/characters">인명록에서 찾아보기 →</Link></p>
    ) : (
      <>
        <div className={styles.people}>{w.characters.map((c, i) => <DexTile key={c.id} c={c} i={i} />)}</div>
        {withLine.length > 0 && (
          <ul className={`rows data ${styles.plist}`}>
            {withLine.map((c) => (
              <li key={c.id} className="r">
                <span className={styles.pno}>{c.ocNumber}</span>
                <Link className={styles.pname} href={`/characters/${c.slug}`}>{c.name}</Link>
                <span className="lead" /><span className="v mute">{c.oneLine}</span>
              </li>
            ))}
          </ul>
        )}
      </>
    ),
  });
  secs.push({
    id: "colophon", title: "판권", tag: "Colophon",
    body: (
      <>
        <ul className="rows data">
          <li className="r"><span className="k">권</span><span className="lead" /><span className="v num">Vol. {pad2(vol)}</span></li>
          <li className="r"><span className="k">수록</span><span className="lead" /><span className="v">{w.sections.length}장 · 인물 {w.characters.length}명</span></li>
          {w.updatedAt && <li className="r"><span className="k">최종 수정일</span><span className="lead" /><span className="v num">{dotDate(w.updatedAt)}</span></li>}
        </ul>
        <div className="links"><Link className="lk cap" href="/worlds">← Back to the shelf</Link><Link className="lk m cap" href="/archive">Archive</Link></div>
      </>
    ),
  });

  return (
    <article style={{ ["--pc" as string]: WORLD_COLOR }}>
      <header className={styles.hero}>
        <div className={styles.heroArt}>{w.cover && <img src={w.cover} alt={`${w.name} 표지`} />}</div>
        <div className={styles.heroShade} />
        <div className={styles.strip}>
          <Link href="/worlds" aria-label="세계관 서가로">◀ 서가</Link>
          <div className={styles.smeta}>
            <span>Vol.<b>{pad2(vol)}</b></span>
            <span>장<b>{pad2(w.sections.length)}</b></span>
            <span>인물<b>{pad2(w.characters.length)}</b></span>
            {w.updatedAt && <span>수정<b>{dotDate(w.updatedAt)}</b></span>}
          </div>
        </div>
        <div className={styles.heroTxt}>
          <div className="cap">Setting book · Volume {pad2(vol)}</div>
          <h1>{n.en}</h1>
          {n.ko && <div className={styles.heroKo}>{n.ko}</div>}
          {w.summary && <p className={styles.heroSum}>{w.summary}</p>}
        </div>
      </header>

      <div className={d.body}>
        <DepthToc items={secs.map((s, k) => ({ id: s.id, title: s.title, depth: depth(k) }))} />
        <div>
          {secs.map((s, k) => (
            <section key={s.id} id={s.id} className={d.sec}>
              <h2><small>{s.tag}</small>{s.title}<em>{depth(k)}</em></h2>
              {s.body}
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
