"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconBgm, IconClose, IconMenu, IconMoon, IconSearch, IconSun } from "./Icons";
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
  const audio = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    // 저장된 설정 반영 (첫 렌더 이후)
    /* eslint-disable react-hooks/set-state-in-effect */
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
    const s = Number(read("an-fs")); if (s) setSize(s);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  useEffect(() => { setOpen(false); }, [path]); // eslint-disable-line react-hooks/set-state-in-effect
  useEffect(() => {
    document.documentElement.style.setProperty("--fs", `${size}px`);
    write("an-fs", String(size));
  }, [size]);

  const applyTheme = (t: "dark" | "light") => {
    setTheme(t);
    document.documentElement.dataset.theme = t;
    write("an-theme", t);
  };
  const toggleBgm = async () => {
    const a = audio.current; if (!a) return;
    if (a.paused) { try { await a.play(); setPlaying(true); } catch { setPlaying(false); } }
    else { a.pause(); setPlaying(false); }
  };

  return (
    <>
      <header className={styles.bar}>
        <Link href="/" className={styles.logo} aria-label={`${title} 대문`}>
          {/* 로고 이미지 교체 자리 — site_settings.logo_image_path */}
          {logo ? <img src={logo} alt={title} /> : <span>Atelier Nocturne</span>}
        </Link>
        <nav className={styles.icons} aria-label="도구">
          <button aria-label="검색" onClick={() => router.push("/characters?focus=1")}><IconSearch /></button>
          <button aria-label={theme === "dark" ? "라이트 모드로" : "다크 모드로"} onClick={() => applyTheme(theme === "dark" ? "light" : "dark")}>
            {theme === "dark" ? <IconMoon /> : <IconSun />}
          </button>
          <button aria-label="BGM" aria-expanded={bgmOpen} onClick={() => setBgmOpen((v) => !v)} className={playing ? styles.on : ""}><IconBgm /></button>
          <button aria-label="메뉴 열기" onClick={() => setOpen(true)}><IconMenu /></button>
        </nav>
        {bgmOpen && (
          <div className={`${styles.bgm} glass`} role="dialog" aria-label="BGM">
            <button className="btn" onClick={toggleBgm}>{playing ? "일시정지" : "재생"}</button>
            <span>♪ {bgm.title ?? "BGM"} <span className="mute">— {bgm.artist}</span></span>
          </div>
        )}
        {bgm.src && <audio ref={audio} src={bgm.src} loop preload="none" onEnded={() => setPlaying(false)} />}
      </header>

      {open && (
        <div className={styles.menu} role="dialog" aria-modal="true" aria-label="메뉴">
          <div className={styles.menuTop}>
            <span className="serif">Dive log</span>
            <button aria-label="메뉴 닫기" onClick={() => setOpen(false)}><IconClose /></button>
          </div>
          <ol className={styles.rail}>
            {MENU.map((m) => {
              const on = m.href === "/" ? path === "/" : path.startsWith(m.href);
              return (
                <li key={m.href} className={on ? styles.cur : ""}>
                  <span className={styles.depth}>{m.depth}</span>
                  <Link href={m.href}>
                    <b>{m.en}</b>
                    <small>{m.ko}</small>
                  </Link>
                </li>
              );
            })}
          </ol>
          <div className={styles.settings}>
            <div role="group" aria-label="글자 크기">
              <span className="mute">글자 크기</span>
              {SIZES.map((s) => (
                <button key={s.px} aria-pressed={size === s.px} onClick={() => setSize(s.px)}>{s.label}</button>
              ))}
            </div>
            <div role="group" aria-label="화면">
              <span className="mute">화면</span>
              <button aria-pressed={theme === "light"} onClick={() => applyTheme("light")}>라이트</button>
              <button aria-pressed={theme === "dark"} onClick={() => applyTheme("dark")}>다크</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
