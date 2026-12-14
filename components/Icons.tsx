// 사이트 전용 선 아이콘 (1.5px, 둥근 끝) — 비눗방울·물결 모티브
type P = { size?: number };
const base = (size = 22) => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true,
});

export const IconSearch = ({ size }: P) => (
  <svg {...base(size)}><circle cx="10.5" cy="10.5" r="6.2" /><path d="M7.6 8.6a3.4 3.4 0 0 1 2.3-1.7" /><path d="M15.2 15.2l4.6 4.6" /></svg>
);
export const IconMenu = ({ size }: P) => (
  <svg {...base(size)}><path d="M3.5 7.5c2.2-1.6 4.3-1.6 6.5 0s4.3 1.6 6.5 0 3.3-1.2 4-.8" /><path d="M3.5 12.5c2-1.5 4-1.5 6 0s4 1.5 6 0" /><path d="M3.5 17.5c1.7-1.3 3.3-1.3 5 0" /></svg>
);
export const IconMoon = ({ size }: P) => (
  <svg {...base(size)}><path d="M19 14.6A7.4 7.4 0 0 1 9.4 5a7.4 7.4 0 1 0 9.6 9.6z" /><circle cx="17.2" cy="5.8" r=".6" /></svg>
);
export const IconSun = ({ size }: P) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="3.8" /><path d="M12 3.6v1.6M12 18.8v1.6M3.6 12h1.6M18.8 12h1.6M6.1 6.1l1.1 1.1M16.8 16.8l1.1 1.1M6.1 17.9l1.1-1.1M16.8 7.2l1.1-1.1" /></svg>
);
export const IconBgm = ({ size }: P) => (
  <svg {...base(size)}><circle cx="11" cy="12.5" r="7.5" /><path d="M8.3 9.2a3.2 3.2 0 0 1 2-1.5" /><path d="M12.6 15.6V9.4l3-1" /><circle cx="11.3" cy="15.7" r="1.3" /><circle cx="19.3" cy="4.6" r="1.3" /></svg>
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
