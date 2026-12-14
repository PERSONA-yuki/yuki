import Link from "next/link";
import { notFound } from "next/navigation";
import { getCharacter, getCharacters } from "@/lib/data";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const c = await getCharacter((await params).slug);
  return { title: c ? `${c.ocNumber} ${c.name}` : "문서 없음" };
}

export default async function CharacterPage({ params }: Props) {
  const { slug } = await params;
  const [c, all] = await Promise.all([getCharacter(slug), getCharacters()]);
  if (!c) notFound();
  const i = all.findIndex((x) => x.slug === slug);
  const prev = all[i - 1];
  const next = all[i + 1];
  const cat = c.category === "owner" ? "오너캐" : c.category === "community" ? "커뮤" : "OC";
  const toc = [
    ...c.sections.map((s) => ({ id: s.key, title: s.title })),
    ...(c.variants.length ? [{ id: "au", title: "AU" }] : []),
    ...(c.relations.length ? [{ id: "relation", title: "관계" }] : []),
    ...(c.gallery.length ? [{ id: "gallery", title: "갤러리" }] : []),
    { id: "record", title: "문서 정보" },
  ];

  return (
    <article style={{ ["--pc" as string]: c.accentColor ?? "var(--acc)" }}>
      {/* 도감 띠 */}
      <div className="wrap" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, paddingBlock: 10, borderBottom: "1px solid var(--hair)", fontSize: ".85rem" }}>
        <span className="num">No. {c.ocNumber} <span className="mute">· {cat}{c.worldName ? ` · ${c.worldName}` : ""}</span></span>
        <span style={{ display: "flex", gap: 14 }}>
          {prev && <Link href={`/characters/${prev.slug}`} className="mute">◀ {prev.ocNumber}</Link>}
          {next && <Link href={`/characters/${next.slug}`} className="mute">{next.ocNumber} ▶</Link>}
        </span>
      </div>

      <div className="wrap" style={{ display: "grid", gap: 28, paddingTop: 24, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))", alignItems: "start" }}>
        {c.profileImage
          ? <img src={c.profileImage} alt={c.name} style={{ width: "100%", borderRadius: 14, border: "1px solid var(--hair)" }} />
          : <div className="glass" style={{ aspectRatio: "3/4", display: "grid", placeItems: "center", color: "var(--mute)" }}>그림 준비 중</div>}

        <div>
          <div className="num mute" style={{ fontSize: ".78rem", letterSpacing: ".18em" }}>{(c.englishName ?? "").toUpperCase()}</div>
          <h1 className="serif" style={{ margin: "4px 0", fontSize: "clamp(2.4rem, 6vw, 3.4rem)", lineHeight: 1.05, fontWeight: 500, color: "var(--pc)" }}>{c.name}</h1>
          <div className="mute">{[c.codename, c.type, c.tagline].filter(Boolean).join(" · ")}</div>
          {c.quote && <p className="frag-lead" style={{ marginTop: 16 }}>“{c.quote}”</p>}
          <p>{c.oneLine ?? <span className="mute">문서 준비 중</span>}</p>

          <nav aria-label="목차" style={{ display: "flex", gap: 4, flexWrap: "wrap", margin: "18px 0", borderTop: "1px solid var(--hair)", paddingTop: 8 }}>
            {toc.map((t) => <a key={t.id} href={`#${t.id}`} className="btn" style={{ minHeight: 36, padding: "0 12px", border: 0 }}>{t.title}</a>)}
          </nav>

          {c.sections.map((s) => (
            <section key={s.key} id={s.key} style={{ marginTop: 24, scrollMarginTop: 90 }}>
              <h2 className="serif" style={{ fontWeight: 500, margin: "0 0 4px" }}>{s.title}</h2>
              <ul className="rows">
                {s.rows.map((r) => <li key={r.label}><span className="k">{r.label}</span><span className="lead" /><span className="v">{r.value}</span></li>)}
              </ul>
            </section>
          ))}

          {c.variants.length > 0 && (
            <section id="au" style={{ marginTop: 24, scrollMarginTop: 90 }}>
              <h2 className="serif" style={{ fontWeight: 500, margin: "0 0 4px" }}>AU</h2>
              <ul className="rows">
                {c.variants.map((v) => <li key={v.name}><span className="k">{v.name}</span><span className="lead" /><span className="v">{v.summary}</span></li>)}
              </ul>
            </section>
          )}

          {c.relations.length > 0 && (
            <section id="relation" style={{ marginTop: 24, scrollMarginTop: 90 }}>
              <h2 className="serif" style={{ fontWeight: 500, margin: "0 0 4px" }}>관계</h2>
              <ul className="rows">
                {c.relations.map((r) => (
                  <li key={r.name}>
                    <span className="k">{r.slug ? <Link href={`/characters/${r.slug}`} style={{ color: "var(--acc)" }}>{r.name}</Link> : r.name}</span>
                    <span className="lead" /><span className="v">{[r.label, r.description].filter(Boolean).join(" · ")}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      {c.gallery.length > 0 && (
        <section id="gallery" className="wrap" style={{ marginTop: 32, scrollMarginTop: 90 }}>
          <h2 className="serif" style={{ fontWeight: 500 }}>갤러리</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 10 }}>
            {c.gallery.map((g) => <a key={g.src} href={g.src} target="_blank" rel="noreferrer"><img src={g.src} alt={g.caption ?? ""} loading="lazy" style={{ width: "100%", aspectRatio: "1", objectFit: "cover", borderRadius: 8 }} /></a>)}
          </div>
        </section>
      )}

      <section id="record" className="wrap" style={{ marginTop: 32, scrollMarginTop: 90 }}>
        <h2 className="serif" style={{ fontWeight: 500 }}>문서 정보</h2>
        <ul className="rows" style={{ maxWidth: 560 }}>
          <li><span className="k">번호</span><span className="lead" /><span className="v num">{c.ocNumber}</span></li>
          {c.createdAt && <li><span className="k">등록일</span><span className="lead" /><span className="v num">{c.createdAt.slice(0, 10)}</span></li>}
          {c.updatedAt && <li><span className="k">최종 수정</span><span className="lead" /><span className="v num">{c.updatedAt.slice(0, 10)}</span></li>}
          {c.revisions.map((r) => <li key={r.date + r.summary}><span className="k num">{r.date}</span><span className="lead" /><span className="v">{r.summary}</span></li>)}
        </ul>
      </section>
    </article>
  );
}
