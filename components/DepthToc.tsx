"use client";
// 상세 문서 목차 — 수심 레일 (PC: 옆에 고정 / 휴대폰: 위쪽 가로 줄)
import { useEffect, useState } from "react";
import styles from "@/app/characters/[slug]/detail.module.css";

export default function DepthToc({ items }: { items: { id: string; title: string; depth: string }[] }) {
  const [on, setOn] = useState(items[0]?.id);
  useEffect(() => {
    const io = new IntersectionObserver((es) => {
      const v = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (v) setOn(v.target.id);
    }, { rootMargin: "-120px 0px -55% 0px" });
    items.forEach((it) => { const el = document.getElementById(it.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [items]);
  return (
    <nav className={styles.toc} aria-label="목차">
      <span className="cap">Depth · 목차</span>
      <ol>
        {items.map((it) => (
          <li key={it.id}><a href={`#${it.id}`} className={on === it.id ? styles.tocOn : ""} aria-current={on === it.id ? "true" : undefined}>{it.title}<span>{it.depth}</span></a></li>
        ))}
      </ol>
    </nav>
  );
}
