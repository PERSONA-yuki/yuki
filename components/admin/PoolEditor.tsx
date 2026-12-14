"use client";
import { useState } from "react";
import { db } from "@/lib/admin/client";
import styles from "./admin.module.css";

type Item = { id: string; group: string; value: string; extra: string | null; active: boolean };

const GEN_GROUPS = [
  { key: "concept", title: "한 줄 콘셉트" }, { key: "personality", title: "성격 키워드" },
  { key: "appearance", title: "외형 포인트" }, { key: "role", title: "역할 · 직업" },
  { key: "color", title: "퍼스널 컬러", color: true }, { key: "motif", title: "모티브" },
];
const FORTUNE_GROUPS = [
  { key: "line", title: "오늘의 한마디" }, { key: "keyword", title: "행운의 키워드" },
  { key: "color", title: "행운의 색", color: true }, { key: "motif", title: "행운의 모티브" },
];

function Group({ table, groupCol, group, title, color, items, setItems }: {
  table: "generator_pools" | "fortune_lines"; groupCol: "pool" | "kind"; group: string; title: string; color?: boolean;
  items: Item[]; setItems: (fn: (all: Item[]) => Item[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const [hex, setHex] = useState("#c7c3f5");
  const [err, setErr] = useState("");
  const mine = items.filter((i) => i.group === group);

  const add = async () => {
    const values = draft.split("\n").map((s) => s.trim()).filter(Boolean);
    if (!values.length) return;
    const rows = values.map((value) => ({ [groupCol]: group, value, extra: color ? hex : null }));
    const { data, error } = await db().from(table).insert(rows).select("id,value,extra,is_active");
    if (error) return setErr(error.message);
    setItems((all) => [...all, ...(data ?? []).map((r) => ({ id: r.id, group, value: r.value, extra: r.extra, active: r.is_active }))]);
    setDraft("");
    setErr("");
  };
  const toggle = async (it: Item) => {
    const { error } = await db().from(table).update({ is_active: !it.active }).eq("id", it.id);
    if (error) return setErr(error.message);
    setItems((all) => all.map((x) => (x.id === it.id ? { ...x, active: !x.active } : x)));
  };
  const remove = async (it: Item) => {
    const { error } = await db().from(table).delete().eq("id", it.id);
    if (error) return setErr(error.message);
    setItems((all) => all.filter((x) => x.id !== it.id));
  };

  return (
    <details className={styles.sec} open={mine.length < 8}>
      <summary style={{ cursor: "pointer", minHeight: 44, display: "flex", alignItems: "center", gap: 10 }}>
        <b style={{ font: "500 1.2rem var(--serif)" }}>{title}</b><span className={styles.tag}>{mine.filter((m) => m.active).length} / {mine.length}</span>
      </summary>
      <ul className={styles.list}>
        {mine.map((it) => (
          <li key={it.id} style={{ opacity: it.active ? 1 : 0.45 }}>
            {color && <i style={{ width: 16, height: 16, borderRadius: "50%", background: it.extra ?? "transparent", border: "1px solid var(--line)", flex: "none" }} />}
            <span className={styles.grow}>{it.value}</span>
            <button className={styles.btn} style={{ minHeight: 36, padding: "0 12px" }} onClick={() => toggle(it)}>{it.active ? "쉬게 하기" : "다시 쓰기"}</button>
            <button className={styles.icon} aria-label="지우기" onClick={() => remove(it)}>✕</button>
          </li>
        ))}
      </ul>
      <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap", alignItems: "flex-start" }}>
        <textarea className={styles.ta} style={{ flex: "1 1 240px", minHeight: 44 }} rows={1} placeholder="새로 넣을 말 (여러 줄이면 한 번에 여러 개)" value={draft} onChange={(e) => setDraft(e.target.value)} />
        {color && <input type="color" className={styles.swatch} value={hex} onChange={(e) => setHex(e.target.value)} aria-label="색" />}
        <button className={`${styles.btn} ${styles.primary}`} onClick={add}>추가</button>
      </div>
      {err && <p className={styles.err}>{err}</p>}
    </details>
  );
}

export default function PoolEditor({ generator, fortune }: { generator: Item[]; fortune: Item[] }) {
  const [gen, setGen] = useState(generator);
  const [fort, setFort] = useState(fortune);
  return (
    <>
      <section className={styles.sec}>
        <h2>오늘의 운세</h2>
        <p className={styles.hint}>바닥 고래가 날짜마다 이 목록에서 하나씩 골라요. “쉬게 하기”를 누르면 지우지 않고 잠시 빼둘 수 있어요.</p>
      </section>
      {FORTUNE_GROUPS.map((g) => <Group key={g.key} table="fortune_lines" groupCol="kind" group={g.key} title={g.title} color={g.color} items={fort} setItems={setFort} />)}
      <section className={styles.sec}>
        <h2>OC 생성기</h2>
        <p className={styles.hint}>놀이터의 생성기가 이 단어들을 섞어서 새 파편을 만들어요.</p>
      </section>
      {GEN_GROUPS.map((g) => <Group key={g.key} table="generator_pools" groupCol="pool" group={g.key} title={g.title} color={g.color} items={gen} setItems={setGen} />)}
    </>
  );
}
