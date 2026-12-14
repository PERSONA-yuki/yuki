import Link from "next/link";
import Fortune from "@/components/Fortune";
import { getCharacters, getFortunePools, getSettings } from "@/lib/data";

export default async function Home() {
  const [s, chars, fortune] = await Promise.all([getSettings(), getCharacters(), getFortunePools()]);
  const total = chars.length;
  const documented = chars.filter((c) => c.documented).length;
  const counts = {
    oc: chars.filter((c) => c.category !== "community").length,
    community: chars.filter((c) => c.category === "community").length,
  };
  const featured = chars.find((c) => c.documented && c.category !== "owner") ?? chars[0];
  const recent = [...chars].filter((c) => c.updatedAt).sort((a, b) => (b.updatedAt! > a.updatedAt! ? 1 : -1)).slice(0, 5);

  return (
    <>
      {/* 대문: 배너 + 타이틀 */}
      <section style={{ position: "relative", minHeight: "min(92svh, 860px)", display: "grid", alignItems: "end", marginTop: "calc(-64px - env(safe-area-inset-top, 0px))", overflow: "hidden" }}>
        {s.bannerImage && (
          <img src={s.bannerImage} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        )}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, color-mix(in srgb, var(--bg) 55%, transparent) 0%, transparent 35%, transparent 60%, var(--bg) 100%)" }} />
        <div className="wrap" style={{ position: "relative", width: "100%", paddingBottom: 48, textAlign: "center", alignSelf: "start", paddingTop: "calc(120px + env(safe-area-inset-top, 0px))" }}>
          <div className="num" style={{ fontSize: ".72rem", letterSpacing: ".22em", color: "var(--mute)" }}>YUBLORE · {s.subtitle.toUpperCase()}</div>
          {/* 타이틀 캘리그라피 커미션 이미지 교체 자리 — 투명 PNG/SVG, 약 4:1 */}
          <h1 style={{ margin: "10px auto 6px", maxWidth: 720, aspectRatio: "4 / 1", display: "grid", placeItems: "center" }}>
            {s.titleImage
              ? <img src={s.titleImage} alt={s.siteTitle} style={{ maxHeight: "100%", width: "auto" }} />
              : <span style={{ font: "400 clamp(3rem, 11vw, 6.2rem)/1 var(--script)" }}>Atelier Nocturne</span>}
          </h1>
          <p style={{ margin: 0, fontSize: "1.05rem" }}>{s.mainLine}</p>
        </div>
        {s.bannerCredit && <small className="mute" style={{ position: "absolute", right: "var(--gutter)", bottom: 16 }}>{s.bannerCredit}</small>}
      </section>

      <div className="wrap">
        {/* FRAGMENT 01 소개·공지 */}
        <section className="frag">
          <div className="frag-head"><small>FRAGMENT 01</small><h2>소개</h2></div>
          {s.intro && <p className="frag-lead">{s.intro}</p>}
          {s.noticeBody && <p style={{ maxWidth: "62ch" }}>{s.noticeBody}</p>}
          {s.noticeNg && <p className="mute" style={{ maxWidth: "62ch" }}><b style={{ color: "var(--ink)" }}>NG</b> · {s.noticeNg}</p>}
        </section>

        {/* FRAGMENT 02 도감 현황 */}
        <section className="frag" style={{ paddingTop: 0 }}>
          <div className="frag-head"><small>FRAGMENT 02</small><h2>인명록 현황</h2></div>
          <ul className="rows" style={{ maxWidth: 560 }}>
            <li><span className="k">등록</span><span className="lead" /><span className="v num">{total}</span></li>
            <li><span className="k">문서화</span><span className="lead" /><span className="v num">{documented} / {total}</span></li>
            <li><span className="k">OC</span><span className="lead" /><span className="v num">{counts.oc}</span></li>
            <li><span className="k">커뮤</span><span className="lead" /><span className="v num">{counts.community}</span></li>
          </ul>
          <div style={{ height: 2, background: "var(--hair)", maxWidth: 560, marginTop: 14 }}>
            <div style={{ height: "100%", width: `${total ? (documented / total) * 100 : 0}%`, background: "var(--acc)" }} />
          </div>
          <p style={{ marginTop: 20 }}><Link className="btn" href="/characters">인명록 열기</Link></p>
        </section>

        {/* FRAGMENT 03 오늘의 캐릭터 */}
        {featured && (
          <section className="frag" style={{ paddingTop: 0 }}>
            <div className="frag-head"><small>FRAGMENT 03</small><h2>오늘의 캐릭터</h2></div>
            <Link href={`/characters/${featured.slug}`} style={{ display: "grid", gridTemplateColumns: "minmax(0,160px) 1fr", gap: 18, alignItems: "end", maxWidth: 560 }}>
              {featured.thumbnail
                ? <img src={featured.thumbnail} alt="" style={{ aspectRatio: "3/4", objectFit: "cover", borderRadius: 10 }} />
                : <div className="glass" style={{ aspectRatio: "3/4" }} />}
              <div>
                <div className="num mute" style={{ fontSize: ".8rem" }}>{featured.ocNumber}</div>
                <div className="serif" style={{ fontSize: "1.8rem", lineHeight: 1.1 }}>{featured.name}</div>
                {featured.oneLine && <p className="mute" style={{ margin: "6px 0 0" }}>{featured.oneLine}</p>}
              </div>
            </Link>
          </section>
        )}

        {/* FRAGMENT 04 최근 기록 */}
        {recent.length > 0 && (
          <section className="frag" style={{ paddingTop: 0 }}>
            <div className="frag-head"><small>FRAGMENT 04</small><h2>최근 기록</h2></div>
            <ul className="rows" style={{ maxWidth: 560 }}>
              {recent.map((c) => (
                <li key={c.id}>
                  <span className="k num">{c.updatedAt!.slice(0, 10)}</span><span className="lead" />
                  <Link className="v" href={`/characters/${c.slug}`}>{c.ocNumber} {c.name}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* 바닥: 고래 = 오늘의 운세 */}
        <section className="frag" aria-label="바닥">
          <Fortune
            pools={fortune}
            characters={chars.map((c) => ({ ocNumber: c.ocNumber, slug: c.slug, name: c.name, documented: c.documented }))}
          />
        </section>
      </div>
    </>
  );
}
