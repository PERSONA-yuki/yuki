import Link from "next/link";
import Fortune from "@/components/Fortune";
import { Flower, Snowflake, Star4, Tail, Whale } from "@/components/Motifs";
import TodayPick from "@/components/TodayPick";
import { getCharacters, getFortunePools, getSettings } from "@/lib/data";
import type { CharacterPick, CharacterSummary } from "@/lib/types";
import styles from "./home.module.css";

const pick = (c: CharacterSummary): CharacterPick => ({
  ocNumber: c.ocNumber, slug: c.slug, name: c.name, category: c.category, aliases: c.aliases,
  englishName: c.englishName, oneLine: c.oneLine, accentColor: c.accentColor, thumbnail: c.thumbnail,
  worldName: c.worldName, documented: c.documented,
});

function Mark({ n, title, depth }: { n: string; title: string; depth: string }) {
  return <div className="mark"><span className="cap">Fragment {n} · {title}</span><span className="ln" /><span className="m">{depth}</span></div>;
}

export default async function Home() {
  const [s, chars, fortune] = await Promise.all([getSettings(), getCharacters(), getFortunePools()]);
  const total = chars.length;
  const documented = chars.filter((c) => c.documented).length;
  const oc = chars.filter((c) => c.category === "oc").length;
  const community = chars.filter((c) => c.category === "community").length;
  const owner = chars.filter((c) => c.category === "owner").length;
  const recent = [...chars].filter((c) => c.updatedAt).sort((a, b) => (b.updatedAt! > a.updatedAt! ? 1 : -1)).slice(0, 5);
  const small = chars.map(pick);
  const drift = chars.filter((c) => !c.documented && c.category !== "owner").slice(6, 12).map((c) => c.name);

  return (
    <>
      {/* 대문: 다크는 배너 전면, 라이트는 액자 */}
      <section className={styles.pond}>
        <div className={styles.frame}>
          {s.bannerImage && <img className={styles.art} src={s.bannerImage} alt="밤 연못가에서 마젠타색 고양이가 하얀 토끼에게 기대어 쉬는 오너의 일러스트" />}
        </div>
        <div className={styles.shade} />
        <Whale className={styles.ghost} />
        <div className={styles.ripple} />
        <div className={styles.title}>
          <div className="cap">YUBLORE · {s.subtitle}</div>
          {/* 타이틀 캘리그라피 커미션 이미지 교체 자리 — 투명 PNG/SVG, 권장 비율 4:1 (모바일 5:2), 밝은 색 + 라이트 모드용 짙은 색 */}
          <div className={styles.titleSlot}>
            {s.titleImage ? <img src={s.titleImage} alt={s.siteTitle} /> : <h1 className={styles.calli}>Atelier Nocturne</h1>}
          </div>
          <p className={styles.line}>{s.mainLine}</p>
        </div>
        {s.bannerCredit && <span className={styles.credit}>{s.bannerCredit}</span>}
        <a className={`cap ${styles.cue}`} href="#f1">Sink<i /></a>
      </section>

      <div className="descent">
        {/* FRAGMENT 01 소개 */}
        <section className="frag" id="f1">
          <span className="nd"><Flower /></span>
          <div className="in">
            <Mark n="01" title="소개" depth="200 m" />
            <p className="opening">— {s.intro ?? "흩어진 이름과 문장을 한곳에 모아 둡니다."}</p>
            <div className={styles.two}>
              <div className={styles.letter}>
                {s.noticeBody && <p>{s.noticeBody}</p>}
                <p className="mute">— {s.ownerName}</p>
              </div>
              <ul className="rows">
                <li className="r"><span className="k cap">Notice</span><span className="lead" /><span className="v">공지</span></li>
                <li className="r"><span className="k cap">NG</span><span className="lead" /><span className="v">이건 싫어요</span></li>
                {s.noticeNg && <li className={styles.ng}>{s.noticeNg}</li>}
              </ul>
            </div>
          </div>
        </section>

        {drift.length > 0 && <div className={styles.drift} aria-hidden><span>{drift.join("  ·  ")}</span><small>— 아직 한 줄도 적히지 않은 이름들</small></div>}

        {/* FRAGMENT 02 인명록 현황 */}
        <section className="frag">
          <span className="nd"><Snowflake /></span>
          <div className="in">
            <Mark n="02" title="인명록" depth="300 m" />
            <p className="opening">— 이름은 전부 건져 두었어요. 문서는 한 명씩, 천천히.</p>
            <div className={styles.prog}>
              <div>
                <div className="cap mute" style={{ fontSize: ".7rem" }}>Dex progress · 문서화</div>
                <div className={styles.pnum}><span className="big">{documented}</span><span className={styles.of}>/ {total}</span><small>명의 문서가 쓰였어요</small></div>
                <div className={styles.pbar}><i style={{ width: `${total ? (documented / total) * 100 : 0}%` }} /></div>
                <p className="mute" style={{ margin: 0, fontSize: ".88rem" }}>등록 <b>{total}</b>명 · 문서화 <b>{documented}</b>명 · 문서 준비 중 <b>{total - documented}</b>명</p>
                <div className="links"><Link className="lk cap" href="/characters">Open the dex →</Link><Link className="lk m cap" href="/worlds">Worlds</Link><Link className="lk m cap" href="/relation">Relation</Link></div>
              </div>
              <ul className={`rows ${styles.counts}`}>
                <li className="r"><span className="k cap">OC</span><span className={styles.kr}>인명록</span><span className="lead" /><span className={styles.cnt}>{oc}</span></li>
                <li className="r"><span className="k cap">Community</span><span className={styles.kr}>커뮤</span><span className="lead" /><span className={styles.cnt}>{String(community).padStart(2, "0")}</span></li>
                <li className="r"><span className="k cap">Owner</span><span className={styles.kr}>오너캐</span><span className="lead" /><span className={styles.cnt}>{String(owner).padStart(2, "0")}</span></li>
              </ul>
            </div>
          </div>
        </section>

        {/* FRAGMENT 03 오늘의 캐릭터 */}
        <section className="frag" id="f3">
          <span className="nd"><Flower /></span>
          <div className="in">
            <Mark n="03" title="오늘의 캐릭터" depth="600 m" />
            <p className="opening">— 오늘 물 위로 떠오른 이름.</p>
            <TodayPick characters={small} />
          </div>
        </section>

        {/* FRAGMENT 04 최근 기록 */}
        {recent.length > 0 && (
          <section className="frag">
            <span className="nd"><Snowflake /></span>
            <div className="in">
              <Mark n="04" title="최근 기록" depth="1,400 m" />
              <p className="opening">— 요즘 고쳐 쓴 문장들.</p>
              <ul className={`rows ${styles.log}`}>
                {recent.map((c) => (
                  <li key={c.id} className="r">
                    <span className={styles.d}>{c.updatedAt!.slice(5, 10).replace("-", ".")}</span>
                    <Link className={styles.t} href={`/characters/${c.slug}`}><b>{c.name}</b> — {c.ocNumber}</Link>
                    <span className="lead" /><span className="v cap">Character</span>
                  </li>
                ))}
              </ul>
              <div className="links"><Link className="lk m cap" href="/archive">All records →</Link><Link className="lk m cap" href="/gallery">Gallery</Link></div>
            </div>
          </section>
        )}

        {/* FRAGMENT 05 바닥 — 고래 = 오늘의 운세 */}
        <section className="frag">
          <span className="nd" style={{ color: "var(--fly)" }}><Star4 /></span>
          <div className="in">
            <Mark n={recent.length ? "05" : "04"} title="바닥" depth="2,000 m" />
            <p className="opening">— 여기까지 내려와 줘서 고마워요. 고래가 자고 있으니 조용히.</p>
            <Fortune pools={fortune} characters={small} />
            <div className="orn"><Tail /></div>
            {/* 로고 이미지 교체 자리 (서명) — 투명 PNG/SVG */}
            <div className={styles.sig}>— {s.ownerName}</div>
          </div>
        </section>
      </div>
    </>
  );
}
