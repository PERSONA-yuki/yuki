"use client";
// main(z-index 2)의 쌓임 맥락을 벗어나 머리글·비눗방울·동반자 위에 겹쳐야 하는 창(플레이트·라이트박스)용
import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const noop = () => () => {};
export default function Portal({ children }: { children: React.ReactNode }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  return mounted ? createPortal(children, document.body) : null;
}
