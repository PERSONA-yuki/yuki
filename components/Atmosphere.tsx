"use client";
// 배경 장식 레이어 — 레이아웃에 한 번만 마운트
// 다크: 오로라 · 반딧불 · 심해 입자 / 라이트: 흰 구름 · 눈 · 구름 바다 / 공통: 비눗방울(누르면 톡)
import { useEffect, useRef, useState } from "react";
import { Cloud, Snowflake, Star4 } from "./Motifs";
import styles from "./Atmosphere.module.css";

type Bubble = { id: number; size: number; left: number; top: number; dur: number; delay: number; rise: number; inner: "snow" | "star" | null; popped: boolean };

const rand = (a: number, b: number) => a + Math.random() * (b - a);
function makeBubble(id: number, n: number): Bubble {
  const big = id < 2;
  const size = big ? rand(46, 76) : rand(14, 38);
  return {
    id, size,
    // 본문을 가리지 않게 화면 양쪽 가장자리 위주로
    left: id % 2 ? rand(1, 13) : rand(86, 96),
    top: ((id + 1) / (n + 1)) * 100 + rand(-4, 4),
    dur: rand(16, 30), delay: -rand(0, 30), rise: rand(260, 560),
    inner: size > 30 && Math.random() < 0.45 ? (Math.random() < 0.5 ? "snow" : "star") : null,
    popped: false,
  };
}
const N_BUBBLES = 14;

export default function Atmosphere() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [clouds, setClouds] = useState<{ w: number; top: number; left: number; o: number; d: number }[]>([]);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    /* eslint-disable react-hooks/set-state-in-effect -- 무작위 배치는 클라이언트에서만 */
    if (!reduce) setBubbles(Array.from({ length: N_BUBBLES }, (_, i) => makeBubble(i, N_BUBBLES)));
    setClouds(Array.from({ length: 7 }, (_, k) => ({ w: k % 3 === 0 ? rand(34, 52) : rand(16, 30), top: (k + 0.3) / 7 * 100, left: k % 2 ? rand(-10, 25) : rand(50, 85), o: rand(0.5, 0.9), d: rand(50, 100) })));
    /* eslint-enable react-hooks/set-state-in-effect */

    const cv = canvas.current!;
    const cx = cv.getContext("2d")!;
    let W = 0, H = 0, raf = 0;
    type P = { x: number; y: number; r: number; v: number; t: number };
    let flies: P[] = [], snow: P[] = [];
    const size = () => {
      W = innerWidth; H = innerHeight;
      cv.width = W * devicePixelRatio; cv.height = H * devicePixelRatio;
      cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      const mk = (n: number, rmin: number, rmax: number, vmin: number, vmax: number) =>
        Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: rand(rmin, rmax), v: rand(vmin, vmax), t: Math.random() * 6 }));
      flies = mk(Math.round(Math.min(40, W / 24)), 0.7, 2, 0.05, 0.25);
      snow = mk(Math.round(Math.min(80, W / 11)), 0.6, 2.2, 0.25, 0.65);
    };
    size();
    addEventListener("resize", size);
    const draw = (t: number) => {
      cx.clearRect(0, 0, W, H);
      const light = document.documentElement.dataset.theme === "light";
      const depth = Math.max(0, Math.min(1, (scrollY - H * 0.8) / (H * 1.5)));
      if (light) {
        for (const p of snow) {
          cx.fillStyle = "rgba(150,176,212,.75)"; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill();
          if (!reduce) { p.y += p.v; p.x += Math.sin(t / 1800 + p.t) * 0.3; if (p.y > H + 4) p.y = -4; }
        }
      } else {
        // 수면 가까이 가는 눈, 깊어질수록 가라앉는 심해 입자
        const surf = Math.max(0, 1 - scrollY / (H * 0.9));
        for (let k = 0; k < snow.length; k++) {
          const p = snow[k];
          const a = k < 30 ? 0.5 * surf : (0.1 + 0.28 * (p.r / 2.2)) * depth;
          if (a > 0.01) { cx.fillStyle = `rgba(214,230,255,${a})`; cx.beginPath(); cx.arc(p.x, p.y, p.r * 0.75, 0, 7); cx.fill(); }
          if (!reduce) { p.y += p.v * (k < 30 ? 0.6 : 0.22); p.x += Math.sin(t / 2400 + p.t) * 0.15; if (p.y > H + 4) p.y = -4; }
        }
        for (const p of flies) {
          const a = (0.18 + 0.6 * Math.max(0, Math.sin(t / 1400 + p.t * 3))) * (1 - 0.8 * depth);
          const g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
          g.addColorStop(0, `rgba(245,210,122,${a})`); g.addColorStop(0.3, `rgba(245,210,122,${a * 0.35})`); g.addColorStop(1, "rgba(245,210,122,0)");
          cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, p.r * 5, 0, 7); cx.fill();
          if (!reduce) { p.y -= p.v * 0.5; p.x += Math.sin(t / 2200 + p.t) * 0.18; if (p.y < -8) p.y = H + 8; }
        }
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", size); };
  }, []);

  const pop = (id: number) => {
    setBubbles((bs) => bs.map((b) => (b.id === id ? { ...b, popped: true } : b)));
    setTimeout(() => setBubbles((bs) => bs.map((b) => (b.id === id ? makeBubble(id, N_BUBBLES) : b))), 2600);
  };

  return (
    <>
      <div className={styles.aurora} aria-hidden />
      <div className={styles.clouds} aria-hidden>
        {clouds.map((c, i) => (
          <Cloud key={i} className={styles.cl} style={{ width: `max(${c.w}vw, ${c.w * 5}px)`, top: `${c.top}%`, left: `${c.left}%`, opacity: c.o, animationDuration: `${c.d}s` }} />
        ))}
      </div>
      <canvas ref={canvas} className={styles.sky} aria-hidden />
      <div className={styles.bubbles} aria-hidden>
        {bubbles.map((b) => (
          <span key={`${b.id}-${b.top.toFixed(3)}`} className={`${styles.bb} ${b.popped ? styles.pop : ""}`} onClick={() => pop(b.id)}
            style={{ width: b.size, height: b.size, left: `${b.left}%`, top: `${b.top}%`, animationDuration: `${b.dur}s`, animationDelay: `${b.delay}s`, ["--h" as string]: `${b.rise}px` }}>
            <i />
            {b.inner === "snow" && <Snowflake className={styles.inner} />}
            {b.inner === "star" && <Star4 className={styles.inner} />}
          </span>
        ))}
      </div>
      <div className={styles.cloudsea} aria-hidden>
        <Cloud style={{ left: "-12%", width: "70%", opacity: 0.9 }} />
        <Cloud style={{ right: "-16%", width: "70%", bottom: -40, opacity: 0.95 }} />
        <Cloud style={{ left: "22%", width: "46%", bottom: 30, opacity: 0.7 }} />
      </div>
    </>
  );
}
