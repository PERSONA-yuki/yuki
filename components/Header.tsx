"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconBgm, IconClose, IconMenu, IconMoon, IconSearch, IconSun } from "./Icons";
import { Tail } from "./Motifs";
import styles from "./Header.module.css";

const MENU = [
  { depth: "0m", href: "/", en: "Home", ko: "대문" },
  { depth: "200m", href: "/characters", en: "Character", ko: "캐릭터 · 인명록" },
  { depth: "500m", href: "/worlds", en: "World", ko: "세계관" },
  { depth: "800m", href: "/relation", en: "Relation", ko: "관계" },
  { depth: "1,000m", href: "/gallery", en: "Gallery", ko: "갤러리" },
  { depth: "1,500m", href: "/archive", en: "Archive", ko: "기록" },
  { depth: "2,000m", href: "/play", en: "Play", ko: "놀이터" },
];
const SIZES = [{ label: "작게", px: 15 }, { label: "보통", px: 16 }, { label: "크게", px: 18 }];

function read(key: string) { try { return localStorage.getItem(key); } catch { return null; } }
function write(key: string, v: string) { try { localStorage.setItem(key, v); } catch { /* 저장 불가 환경 */ } }

/** BGM 상태 공유: 고양이·토끼 동반자가 "an:bgm" 이벤트로 재생을 요청, 헤더가 "an:bgm-state"로 알림 */
export const BGM_TOGGLE = "an:bgm";
export const BGM_STATE = "an:bgm-state";

export default function Header({ title, logo, bgm }: {
  title: string; logo: string | null; bgm: { title: string | null; artist: string | null; src: string | null };
}) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [size, setSize] = useState(16);
  const [bgmOpen, setBgmOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [solid, setSolid] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const pop = useRef<HTMLDivElement>(null);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- 저장된 설정 반영 (첫 렌더 이후) */
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
    const s = Number(read("an-fs")); if (s) setSize(s);
    /* eslint-enable react-hooks/set-state-in-effect */
    const onScroll = () => setSolid(scrollY > 40);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => { setOpen(false); setBgmOpen(false); }, [path]); // eslint-disable-line react-hooks/set-state-in-effect
  useEffect(() => {
    document.documentElement.style.setProperty("--fs", `${size}px`);
    write("an-fs", String(size));
  }, [size]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); setBgmOpen(false); } };
    const out = (e: MouseEvent) => { if (pop.current && !pop.current.contains(e.target as Node) && !(e.target as HTMLElement).closest("[data-bgm-btn]")) setBgmOpen(false); };
    addEventListener("keydown", k); addEventListener("click", out);
    return () => { removeEventListener("keydown", k); removeEventListener("click", out); };
  }, []);

  const applyTheme = (t: "dark" | "light") => {
    setTheme(t);
    document.documentElement.dataset.theme = t;
    write("an-theme", t);
  };

  // 실제 오디오 (src가 없으면 재생 표시만)
  const toggleBgm = async () => {
    const a = audio.current;
    let next = !playing;
    if (a) {
      if (a.paused) { try { await a.play(); next = true; } catch { next = false; } }
      else { a.pause(); next = false; }
    }
    setPlaying(next);
  };
  const toggleRef = useRef(toggleBgm);
  useEffect(() => { toggleRef.current = toggleBgm; });
  useEffect(() => {
    const h = () => { void toggleRef.current(); };
    addEventListener(BGM_TOGGLE, h);
    return () => removeEventListener(BGM_TOGGLE, h);
  }, []);
  useEffect(() => { dispatchEvent(new CustomEvent(BGM_STATE, { detail: { playing } })); }, [playing]);

  const goSearch = () => {
    if (path === "/characters") document.getElementById("dex-search")?.focus();
    else router.push("/characters?focus=1");
  };

  return (
    <>
      <header className={`${styles.bar} ${solid ? styles.solid : ""} ${path === "/" && !solid ? styles.onHero : ""}`}>
        <Link href="/" className={styles.logo} aria-label={`${title} 대문`}>
          {/* 로고 이미지 교체 자리 — site_settings.logo_image_path (투명 PNG/SVG, 높이 40px 기준) */}
          {logo ? <img src={logo} alt={title} /> : <span>Atelier Nocturne</span>}
        </Link>
        <nav className={styles.icons} aria-label="도구">
          <button aria-label="캐릭터 검색" onClick={goSearch}><IconSearch /></button>
          <button aria-label={theme === "dark" ? "라이트 모드로 전환" : "다크 모드로 전환"} title={theme === "dark" ? "다크 모드" : "라이트 모드"}
            onClick={() => applyTheme(theme === "dark" ? "light" : "dark")}>
            {theme === "dark" ? <IconMoon /> : <IconSun />}
          </button>
          <button data-bgm-btn aria-label="BGM" aria-expanded={bgmOpen} aria-controls="bgm-pop" onClick={() => setBgmOpen((v) => !v)} className={playing ? styles.on : ""}><IconBgm /></button>
          <button aria-label="메뉴 열기" onClick={() => setOpen(true)}><IconMenu /></button>
        </nav>
        {bgm.src && <audio ref={audio} src={bgm.src} loop preload="none" onEnded={() => setPlaying(false)} />}
      </header>

      <div ref={pop} id="bgm-pop" className={`${styles.bgm} ${bgmOpen ? styles.bgmOpen : ""} ${playing ? styles.playing : ""}`} role="dialog" aria-label="BGM" aria-hidden={!bgmOpen}>
        <button className={styles.pb} onClick={toggleBgm} aria-label={playing ? "BGM 일시정지" : "BGM 재생"} tabIndex={bgmOpen ? 0 : -1}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            {playing ? <path d="M9 5v14M15 5v14" /> : <path d="M8 5l11 7-11 7z" />}
          </svg>
        </button>
        <span className={styles.t}>♪ <b>{bgm.title ?? "BGM"}</b> — {bgm.artist}</span>
        <span className={styles.tr}><i /></span>
      </div>

      {open && (
        <div className={styles.menu} role="dialog" aria-modal="true" aria-label="메뉴">
          <button className={styles.x} aria-label="메뉴 닫기" onClick={() => setOpen(false)}><IconClose /></button>
          <div className={styles.in}>
            <div className={styles.dlog}><Tail /><span>Dive log</span><small>어디까지 내려가 볼까요</small></div>
            <ol className={styles.rail}>
              {MENU.map((m) => {
                const on = m.href === "/" ? path === "/" : path.startsWith(m.href);
                return (
                  <li key={m.href} className={on ? styles.cur : ""}>
                    <Link href={m.href} aria-current={on ? "page" : undefined}>
                      <span className={styles.depth}>{m.depth}</span>
                      <span className={styles.nd} aria-hidden />
                      <span className={styles.nm}><b>{m.en}</b><small>{m.ko}</small></span>
                    </Link>
                  </li>
                );
              })}
            </ol>
            <div className={styles.settings}>
              <div className={styles.set}>
                <span className={styles.lb}>글자 크기</span>
                <div className={styles.seg} role="group" aria-label="글자 크기">
                  {SIZES.map((s) => (
                    <button key={s.px} aria-pressed={size === s.px} onClick={() => setSize(s.px)}>{s.label}</button>
                  ))}
                </div>
              </div>
              <div className={styles.set}>
                <span className={styles.lb}>화면</span>
                <div className={styles.seg} role="group" aria-label="화면">
                  <button aria-pressed={theme === "light"} onClick={() => applyTheme("light")}>라이트</button>
                  <button aria-pressed={theme === "dark"} onClick={() => applyTheme("dark")}>다크</button>
                </div>
              </div>
              <div className={styles.set}>
                <span className={styles.lb}>오너</span>
                <Link href="/admin" className="lk m">관리자 로그인 · 관리 →</Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
