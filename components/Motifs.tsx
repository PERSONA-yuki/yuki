// 사이트 모티브 SVG — 구름, 눈 결정, 네모별, 고래 꼬리, 파란 꽃, 고래, 미기록 방울
import type { CSSProperties } from "react";

type G = { className?: string; style?: CSSProperties };

export const Cloud = ({ className, style }: G) => (
  <svg className={className} style={style} viewBox="0 0 300 100" aria-hidden>
    <g fill="currentColor"><ellipse cx="70" cy="68" rx="62" ry="26" /><ellipse cx="128" cy="46" rx="54" ry="38" /><ellipse cx="196" cy="58" rx="60" ry="32" /><ellipse cx="242" cy="72" rx="50" ry="22" /><rect x="30" y="64" width="240" height="32" rx="16" /></g>
    <ellipse cx="150" cy="90" rx="112" ry="8" fill="#c7c3f5" opacity=".4" />
  </svg>
);

export const Snowflake = ({ className, style }: G) => (
  <svg className={className} style={style} viewBox="0 0 20 20" aria-hidden>
    <g fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
      <path d="M10 1.5v17M2.6 5.75l14.8 8.5M2.6 14.25l14.8-8.5" />
      <path d="M10 4.6l-1.7-1.5M10 4.6l1.7-1.5M10 15.4l-1.7 1.5M10 15.4l1.7 1.5M5.3 7.3l-2.2-.4M5.3 7.3l-.7-2.1M14.7 12.7l2.2.4M14.7 12.7l.7 2.1M5.3 12.7l-2.2.4M5.3 12.7l-.7 2.1M14.7 7.3l2.2-.4M14.7 7.3l.7-2.1" />
    </g>
  </svg>
);

export const Star4 = ({ className, style }: G) => (
  <svg className={className} style={style} viewBox="0 0 20 20" aria-hidden><path fill="currentColor" d="M10 1l1.6 7.4L19 10l-7.4 1.6L10 19l-1.6-7.4L1 10l7.4-1.6z" /></svg>
);

export const Tail = ({ className, style }: G) => (
  <svg className={className} style={style} viewBox="0 0 26 20" aria-hidden>
    <path fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round" d="M13 19c.4-4 .3-6.5 0-9C10.5 6.5 6 6.4 1.5 2c5-.6 9.3 1.6 11.5 6 2.2-4.4 6.5-6.6 11.5-6-4.5 4.4-9 4.5-11.5 8" />
  </svg>
);

export const Flower = ({ className, style }: G) => (
  <svg className={className} style={style} viewBox="0 0 20 20" aria-hidden>
    <g fill="currentColor"><circle cx="10" cy="4.6" r="3" /><circle cx="15.2" cy="8.4" r="3" /><circle cx="13.2" cy="14.6" r="3" /><circle cx="6.8" cy="14.6" r="3" /><circle cx="4.8" cy="8.4" r="3" /></g>
    <circle cx="10" cy="10" r="2.2" fill="#f5d27a" />
  </svg>
);

/** 고래 — 바닥(다크) / 하늘 고래(라이트) */
export const Whale = ({ className, style }: G) => (
  <svg className={className} style={style} viewBox="0 0 660 230" aria-hidden>
    <path fill="currentColor" d="M34 124C70 76 190 48 330 60c92 8 150 34 200 40 22 2 42-10 66-34 6 26 0 50-18 64 24 6 42 20 52 42-30-2-58-14-78-32-48 16-120 34-222 40-118 7-232-8-296-56z" />
    <path fill="var(--bg)" opacity=".2" d="M40 130c70 44 186 56 290 50 78-5 138-17 184-30-92 4-300 6-474-20z" />
    <g fill="none" stroke="var(--bg)" strokeWidth="1" opacity=".34" strokeLinecap="round"><path d="M56 140c60 20 130 30 210 30" /><path d="M78 152c52 16 110 24 176 24" /><path d="M108 164c40 10 82 15 128 15" /><path d="M44 122c30 8 64 6 98-4" /></g>
    <path fill="currentColor" opacity=".78" d="M262 168c14 36 56 54 98 46-26-10-48-28-56-50z" />
    <circle cx="128" cy="112" r="3.2" fill="var(--bg)" opacity=".8" />
    <g fill="none" stroke="var(--bg)" strokeWidth=".9" opacity=".22"><path d="M250 74c30-6 70-6 104 0" /><path d="M300 66c20-3 44-3 62 1" /></g>
  </svg>
);

/** 미기록 캐릭터의 방울 속 눈 결정 (이름 색) */
export const Crystal = ({ color, label = "미기록" }: { color: string; label?: string }) => (
  <svg viewBox="0 0 300 420" preserveAspectRatio="xMidYMid meet" aria-hidden style={{ width: "100%", height: "100%" }}>
    <circle cx="150" cy="190" r="104" fill={color} opacity=".07" />
    <circle cx="150" cy="190" r="104" fill="none" stroke={color} strokeWidth="1.2" opacity=".85" />
    <path d="M84 150a76 76 0 0 1 44-40" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".55" />
    <circle cx="196" cy="252" r="5" fill="#fff" opacity=".25" />
    <g transform="translate(150 190) scale(5.2) translate(-10 -10)" fill="none" stroke={color} strokeWidth=".45" strokeLinecap="round" opacity=".9">
      <path d="M10 1.5v17M2.6 5.75l14.8 8.5M2.6 14.25l14.8-8.5" />
      <path d="M10 4.6l-1.7-1.5M10 4.6l1.7-1.5M10 15.4l-1.7 1.5M10 15.4l1.7 1.5M5.3 7.3l-2.2-.4M5.3 7.3l-.7-2.1M14.7 12.7l2.2.4M14.7 12.7l.7 2.1M5.3 12.7l-2.2.4M5.3 12.7l-.7 2.1M14.7 7.3l2.2-.4M14.7 7.3l.7-2.1" />
    </g>
    <circle cx="238" cy="92" r="12" fill="none" stroke={color} opacity=".5" />
    <circle cx="70" cy="300" r="7" fill="none" stroke={color} opacity=".4" />
    <text x="150" y="398" textAnchor="middle" fontSize="13" letterSpacing="5" fill={color} opacity=".8">{label}</text>
  </svg>
);

/** 이름에서 뽑은 옅은 색 (accent_color가 없을 때) */
export function nameHue(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + (ch.codePointAt(0) ?? 0)) % 360;
  return `hsl(${h} 30% 64%)`;
}
export const OWNER_COLOR = "#9fc6ee";

export const OwnerBadge = () => (
  <span className="obadge"><Tail />오너캐</span>
);
