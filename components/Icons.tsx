// 사이트 전용 선 아이콘 (1.5px, 둥근 끝) — 비눗방울·물결 모티브
type P = { size?: number };
const base = (size = 22) => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true,
});

export const IconSearch = ({ size }: P) => (
  <svg {...base(size)}><circle cx="10.5" cy="10.5" r="6.5" /><path d="M7.8 8.2a3 3 0 0 1 2.4-1.6" /><path d="m15.4 15.4 4.6 4.6" /></svg>
);
export const IconMenu = ({ size }: P) => (
  <svg {...base(size)}><path d="M3 7c2-1.3 4-1.3 6 0s4 1.3 6 0 4-1.3 6 0" /><path d="M3 12c2-1.3 4-1.3 6 0s4 1.3 6 0" /><path d="M3 17c2-1.3 4-1.3 6 0" /></svg>
);
export const IconMoon = ({ size }: P) => (
  <svg {...base(size)}><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" /></svg>
);
export const IconSun = ({ size }: P) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></svg>
);
export const IconBgm = ({ size }: P) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="9" /><path d="M7.5 8.8a5 5 0 0 1 3-2.6" /><path d="M13.5 15.5V8.5l3 1" /><circle cx="11.6" cy="15.6" r="1.9" /></svg>
);
export const IconClose = ({ size }: P) => (
  <svg {...base(size)}><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const IconLock = ({ size, open }: P & { open?: boolean }) => (
  <svg {...base(size)}><rect x="5" y="11" width="14" height="9" rx="2" /><path d={open ? "M8 11V8a4 4 0 0 1 7.5-2" : "M8 11V8a4 4 0 0 1 8 0v3"} /></svg>
);
export const IconWhaleTail = ({ size }: P) => (
  <svg {...base(size)}><path d="M12 20v-6" /><path d="M12 14c-1.5-3-5-4-8-3 1 2.5 4 4 8 3Z" /><path d="M12 14c1.5-3 5-4 8-3-1 2.5-4 4-8 3Z" /></svg>
);
