"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Pools } from "@/lib/types";
import { IconWhaleTail } from "./Icons";

type Pick = { ocNumber: string; slug: string; name: string; documented: boolean };

// 날짜 문자열로 고정되는 난수 — 같은 날은 누구에게나 같은 운세
function seeded(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; };
}
const localDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export default function Fortune({ pools, characters }: { pools: Pools; characters: Pick[] }) {
  const [open, setOpen] = useState(false);
  const today = useMemo(() => {
    const date = localDate();
    const r = seeded(date);
    const one = <T,>(arr: T[] | undefined) => (arr && arr.length ? arr[Math.floor(r() * arr.length)] : undefined);
    return {
      date,
      oc: one(characters),
      color: one(pools.color),
      motif: one(pools.motif),
      keyword: one(pools.keyword),
      line: one(pools.line),
    };
  }, [pools, characters]);

  return (
    <div style={{ display: "grid", justifyItems: "center", gap: 16, textAlign: "center" }}>
      <button
        onClick={() => setOpen(true)}
        aria-label="고래에게 오늘의 운세 물어보기"
        style={{ width: 120, height: 120, borderRadius: "50%", border: "1px solid var(--line)", display: "grid", placeItems: "center", color: "var(--lav)" }}
      >
        <IconWhaleTail size={56} />
      </button>
      <p className="mute" style={{ margin: 0 }}>고래에게 오늘의 운세를 물어보세요</p>
      {open && (
        <div className="glass" role="dialog" aria-label="오늘의 운세" style={{ width: "min(420px, 100%)", padding: 22, textAlign: "left" }}>
          <div className="num mute" style={{ fontSize: ".8rem" }}>{today.date} · 오늘의 운세</div>
          {today.line && <p className="frag-lead" style={{ marginTop: 8 }}>{today.line.value}</p>}
          <ul className="rows">
            {today.oc && (
              <li><span className="k">오늘의 OC</span><span className="lead" />
                <span className="v"><Link href={`/characters/${today.oc.slug}`} style={{ color: "var(--acc)" }}>{today.oc.ocNumber} {today.oc.name}</Link></span></li>
            )}
            {today.color && (
              <li><span className="k">행운의 색</span><span className="lead" />
                <span className="v"><i style={{ display: "inline-block", width: 12, height: 12, borderRadius: "50%", background: today.color.extra ?? "transparent", marginRight: 6, verticalAlign: "-1px" }} />{today.color.value}</span></li>
            )}
            {today.motif && <li><span className="k">행운의 모티브</span><span className="lead" /><span className="v">{today.motif.value}</span></li>}
            {today.keyword && <li><span className="k">행운의 키워드</span><span className="lead" /><span className="v">{today.keyword.value}</span></li>}
          </ul>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16 }}>
            <button className="btn" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>수면으로 올라가기</button>
            <button className="btn" onClick={() => setOpen(false)}>닫기</button>
          </div>
          <p className="mute" style={{ fontSize: ".8rem", margin: "12px 0 0" }}>내일 새 운세가 열려요.</p>
        </div>
      )}
    </div>
  );
}
