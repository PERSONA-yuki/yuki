"use client";
// 오른쪽 아래 고양이·토끼 — 누르면 오너 말투 한마디 + BGM (헤더 오디오와 상태 공유)
import { useEffect, useRef, useState } from "react";
import { BGM_STATE, BGM_TOGGLE } from "./Header";
import styles from "./Companion.module.css";

// 샘플 대사 — 관리자 화면에서 편집 예정
const LINES = [
  "우리 좋아하는 것만 하기 바쁘잖아요?",
  "물지는 않아요. 가끔 괴도 할 뿐.",
  "바보 토끼는 조용히 해.",
  "오늘도 기록 하나.",
  "강요는 싫어요. 천천히 구경해요.",
  "바닥까지 가면 고래가 자고 있어요.",
  "비눗방울은 눌러도 돼요. 금방 또 올라와요.",
  "바닥의 고래한테 운세 물어봤어요?",
  "이름은 다 건져 놨어요. 문서는 천천히.",
];

export default function Companion({ image, bgm }: { image: string; bgm: { title: string | null; artist: string | null } }) {
  const [open, setOpen] = useState(false);
  const [line, setLine] = useState(LINES[0]);
  const [playing, setPlaying] = useState(false);
  const idx = useRef(0);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const st = (e: Event) => setPlaying(Boolean((e as CustomEvent<{ playing: boolean }>).detail?.playing));
    const out = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    addEventListener(BGM_STATE, st); addEventListener("click", out);
    return () => { removeEventListener(BGM_STATE, st); removeEventListener("click", out); };
  }, []);

  const speak = () => {
    idx.current = (idx.current + 1 + Math.floor(Math.random() * (LINES.length - 1))) % LINES.length;
    setLine(LINES[idx.current]);
    setOpen(true);
  };

  return (
    <div ref={box}>
      <div className={`${styles.bub} ${open ? styles.open : ""} ${playing ? styles.playing : ""}`} role="status" aria-hidden={!open}>
        <p className={styles.say}>“{line}”</p>
        <div className={styles.bg}>
          <button className={styles.pb} onClick={() => dispatchEvent(new Event(BGM_TOGGLE))} aria-label={playing ? "BGM 일시정지" : "BGM 재생"} tabIndex={open ? 0 : -1}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {playing ? <path d="M9 5v14M15 5v14" /> : <path d="M8 5l11 7-11 7z" />}
            </svg>
          </button>
          <span>♪ <b>{bgm.title ?? "BGM"}</b> — {bgm.artist}</span>
          <span className={styles.tr}><i /></span>
        </div>
      </div>
      <button className={`${styles.pal} ${playing ? styles.on : ""}`} onClick={speak} aria-label="고양이와 토끼에게 말 걸기">
        <img src={image} alt="" />
        <span className={styles.pl} aria-hidden />
      </button>
    </div>
  );
}
