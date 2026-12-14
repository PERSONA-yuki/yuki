"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { db, logRevision, uploadImage } from "@/lib/admin/client";
import { mediaUrl } from "@/lib/supabase/env";
import styles from "./admin.module.css";

type Row = { label: string; value: string; is_private?: boolean };
type Field = Row & { section: string };
type Variant = { name: string; summary: string; is_private?: boolean };
type Relation = { to_character_id: string | null; to_name: string | null; label: string; description: string; is_private?: boolean };
type Gallery = { id?: string; image_path: string; caption: string | null; kind?: string | null; credit?: string | null; drawn_on?: string | null };

export type EditorData = {
  character: Record<string, unknown> & { id: string; name: string; oc_number: string; slug: string };
  fields: Field[];
  variants: Variant[];
  relations: Relation[];
  gallery: Gallery[];
  worlds: { id: string; name: string }[];
  others: { id: string; name: string; oc_number: string }[];
};

const SECTIONS = [
  { key: "basic", title: "프로필", hint: "본명, 나이, 키, 생일, 소속…" },
  { key: "appearance", title: "외형", hint: "머리, 눈, 복장, 체향…" },
  { key: "personality", title: "성격", hint: "성격 키워드, 말투, 좋아하는 것…" },
  { key: "ability", title: "능력", hint: "능력명, 제약, 장비…" },
  { key: "story", title: "이야기", hint: "과거, 현재, 목표…" },
];

const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));

export default function CharacterEditor({ data }: { data: EditorData }) {
  const router = useRouter();
  const c = data.character;
  const [info, setInfo] = useState({
    name: str(c.name), oc_number: str(c.oc_number), category: str(c.category), status: str(c.status),
    aliases: ((c.aliases as string[]) ?? []).join(", "), english_name: str(c.english_name), codename: str(c.codename),
    type: str(c.type), one_line: str(c.one_line), tagline: str(c.tagline), quote: str(c.quote),
    keywords: ((c.keywords as string[]) ?? []).join(", "), accent_color: str(c.accent_color) || "#8a9fd6",
    birthday_month: str(c.birthday_month), birthday_day: str(c.birthday_day), world_id: str(c.world_id),
    thumbnail_path: str(c.thumbnail_path), profile_image_path: str(c.profile_image_path),
  });
  const [fields, setFields] = useState<Field[]>(data.fields);
  const [variants, setVariants] = useState<Variant[]>(data.variants);
  const [relations, setRelations] = useState<Relation[]>(data.relations);
  const [gallery, setGallery] = useState<Gallery[]>(data.gallery);
  const [state, setState] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const set = (k: keyof typeof info) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setInfo((s) => ({ ...s, [k]: e.target.value }));

  const upload = async (file: File | undefined, kind: "thumbnail_path" | "profile_image_path" | "gallery") => {
    if (!file) return;
    setState({ text: "이미지 올리는 중…", ok: true });
    try {
      const path = await uploadImage(file, `characters/${info.oc_number.toLowerCase()}`, kind === "thumbnail_path" ? 1200 : 2000);
      if (kind === "gallery") setGallery((g) => [...g, { image_path: path, caption: "" }]);
      else setInfo((s) => ({ ...s, [kind]: path }));
      setState({ text: "이미지를 올렸어요. 저장을 눌러야 문서에 반영돼요.", ok: true });
    } catch (e) {
      setState({ text: `이미지 올리기 실패: ${(e as Error).message}`, ok: false });
    }
  };

  const save = async () => {
    setBusy(true);
    setState({ text: "저장 중…", ok: true });
    const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
    const num = (s: string) => (s.trim() ? Number(s) : null);
    const id = c.id;
    const update = {
      name: info.name.trim(), oc_number: info.oc_number.trim(), category: info.category, status: info.status,
      aliases: list(info.aliases), english_name: info.english_name || null, codename: info.codename || null,
      type: info.type || null, one_line: info.one_line || null, tagline: info.tagline || null, quote: info.quote || null,
      keywords: list(info.keywords), accent_color: info.accent_color || null,
      birthday_month: num(info.birthday_month), birthday_day: num(info.birthday_day), world_id: info.world_id || null,
      thumbnail_path: info.thumbnail_path || null, profile_image_path: info.profile_image_path || null,
    };
    const s = db();
    const steps: PromiseLike<{ error: { message: string } | null }>[] = [];
    const r1 = await s.from("characters").update(update).eq("id", id);
    if (r1.error) { setBusy(false); return setState({ text: `저장 실패: ${r1.error.message}`, ok: false }); }
    // 하위 목록은 통째로 다시 씁니다 (순서 = 화면 순서)
    await Promise.all([
      s.from("character_fields").delete().eq("character_id", id),
      s.from("character_variants").delete().eq("character_id", id),
      s.from("character_relations").delete().eq("from_character_id", id),
      s.from("gallery_items").delete().eq("character_id", id),
    ]);
    const f = fields.filter((x) => x.label.trim() && x.value.trim()).map((x, i) => ({ character_id: id, section: x.section, label: x.label.trim(), value: x.value.trim(), is_private: Boolean(x.is_private), sort_order: i }));
    const v = variants.filter((x) => x.name.trim()).map((x, i) => ({ character_id: id, name: x.name.trim(), summary: x.summary.trim(), is_private: Boolean(x.is_private), sort_order: i }));
    const r = relations.filter((x) => x.to_character_id || x.to_name?.trim()).map((x, i) => ({
      from_character_id: id, to_character_id: x.to_character_id || null, to_name: x.to_character_id ? null : x.to_name?.trim(),
      label: x.label.trim(), description: x.description.trim(), is_private: Boolean(x.is_private), sort_order: i,
    }));
    const g = gallery.map((x, i) => ({ character_id: id, image_path: x.image_path, caption: x.caption?.trim() || null, kind: x.kind ?? null, credit: x.credit ?? null, drawn_on: x.drawn_on || null, sort_order: i }));
    if (f.length) steps.push(s.from("character_fields").insert(f));
    if (v.length) steps.push(s.from("character_variants").insert(v));
    if (r.length) steps.push(s.from("character_relations").insert(r));
    if (g.length) steps.push(s.from("gallery_items").insert(g));
    const results = await Promise.all(steps);
    const failed = results.find((x) => x.error);
    if (failed?.error) { setBusy(false); return setState({ text: `일부 저장 실패: ${failed.error.message}`, ok: false }); }
    await logRevision("character", id, "문서 수정");
    setBusy(false);
    setState({ text: "저장했어요.", ok: true });
    router.refresh();
  };

  const remove = async () => {
    const { error } = await db().from("characters").delete().eq("id", c.id);
    if (error) return setState({ text: `삭제 실패: ${error.message}`, ok: false });
    router.push("/admin");
    router.refresh();
  };

  // 오너 양식: 빠진 칸만 추가
  const addTemplate = () => {
    const want: Field[] = [
      { section: "basic", label: "나이", value: "" }, { section: "basic", label: "성별", value: "" },
      { section: "basic", label: "키", value: "" }, { section: "appearance", label: "외관적 특징", value: "" },
      { section: "personality", label: "캐치프레이즈", value: "" }, { section: "basic", label: "기반", value: "" },
    ];
    setFields((all) => [...all, ...want.filter((w) => !all.some((f) => f.section === w.section && f.label === w.label))]);
    setState({ text: "양식 칸을 넣었어요. 빈 칸은 공개 문서에서 숨겨져요.", ok: true });
  };

  const move = <T,>(arr: T[], i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= arr.length) return arr;
    const next = [...arr];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  };

  return (
    <div>
      <p className={styles.hint}>
        <Link href="/admin">← 인명록</Link> · <Link href={`/characters/${c.slug}`} target="_blank">공개 문서 보기 ↗</Link>
      </p>

      <section className={styles.sec}>
        <h2>기본 정보</h2>
        <p className={styles.hint} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          자주 쓰는 양식: 나이 · 성별 · 키 · 외관적 특징 · 캐치프레이즈(특성) · 기반 · 한마디(캐입)
          <button className={styles.btn} style={{ minHeight: 36 }} onClick={addTemplate}>양식 칸 넣기</button>
        </p>
        <div className={styles.grid}>
          <label className={styles.field}><span>이름</span><input className={styles.in} value={info.name} onChange={set("name")} /></label>
          <label className={styles.field}><span>번호</span><input className={styles.in} value={info.oc_number} onChange={set("oc_number")} /></label>
          <label className={styles.field}><span>분류</span>
            <select className={styles.sel} value={info.category} onChange={set("category")}>
              <option value="owner">오너캐</option><option value="oc">OC</option><option value="community">커뮤</option>
            </select></label>
          <label className={styles.field}><span>공개 상태</span>
            <select className={styles.sel} value={info.status} onChange={set("status")}>
              <option value="published">공개</option><option value="draft">비공개(초안)</option>
            </select></label>
          <label className={styles.field}><span>별칭 (쉼표로 구분)</span><input className={styles.in} value={info.aliases} onChange={set("aliases")} /></label>
          <label className={styles.field}><span>영문 이름</span><input className={styles.in} value={info.english_name} onChange={set("english_name")} /></label>
          <label className={styles.field}><span>코드네임</span><input className={styles.in} value={info.codename} onChange={set("codename")} /></label>
          <label className={styles.field}><span>분류·직함 (예: B급 가이드)</span><input className={styles.in} value={info.type} onChange={set("type")} /></label>
          <label className={styles.field}><span>세계관</span>
            <select className={styles.sel} value={info.world_id} onChange={set("world_id")}>
              <option value="">없음</option>
              {data.worlds.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select></label>
          <label className={styles.field}><span>생일 (월 / 일)</span>
            <span style={{ display: "flex", gap: 8 }}>
              <input className={styles.in} inputMode="numeric" placeholder="월" value={info.birthday_month} onChange={set("birthday_month")} />
              <input className={styles.in} inputMode="numeric" placeholder="일" value={info.birthday_day} onChange={set("birthday_day")} />
            </span></label>
          <label className={styles.field}><span>퍼스널 컬러</span>
            <span style={{ display: "flex", gap: 8 }}>
              <input type="color" className={styles.swatch} value={info.accent_color} onChange={set("accent_color")} aria-label="색 고르기" />
              <input className={styles.in} value={info.accent_color} onChange={set("accent_color")} />
            </span></label>
          <label className={styles.field}><span>키워드 (쉼표로 구분)</span><input className={styles.in} value={info.keywords} onChange={set("keywords")} /></label>
        </div>
        <div className={styles.grid} style={{ marginTop: 14 }}>
          <label className={styles.field}><span>한 줄 설명</span><input className={styles.in} value={info.one_line} onChange={set("one_line")} /></label>
          <label className={styles.field}><span>태그라인</span><input className={styles.in} value={info.tagline} onChange={set("tagline")} /></label>
          <label className={styles.field} style={{ gridColumn: "1 / -1" }}><span>한마디 (캐입 대사)</span><input className={styles.in} value={info.quote} onChange={set("quote")} /></label>
        </div>
      </section>

      <section className={styles.sec}>
        <h2>그림</h2>
        <p className={styles.hint}>휴대폰 사진첩에서 골라도 돼요. 자동으로 줄여서 올려요.</p>
        <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
          {(["thumbnail_path", "profile_image_path"] as const).map((k) => (
            <div key={k} className={styles.field}>
              <span>{k === "thumbnail_path" ? "썸네일 (도감 타일)" : "대표 그림 (문서)"}</span>
              {info[k] ? <img className={styles.preview} src={mediaUrl(info[k])!} alt="" /> : <div className={styles.preview} style={{ display: "grid", placeItems: "center", color: "var(--mute)", fontSize: ".8rem" }}>없음</div>}
              <span style={{ display: "flex", gap: 6 }}>
                <label className={styles.btn}>올리기<input type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0], k)} /></label>
                {info[k] && <button className={styles.btn} onClick={() => setInfo((s) => ({ ...s, [k]: "" }))}>빼기</button>}
              </span>
            </div>
          ))}
        </div>
      </section>

      {SECTIONS.map((sec) => {
        const rows = fields.map((f, i) => ({ f, i })).filter((x) => x.f.section === sec.key);
        return (
          <section key={sec.key} className={styles.sec}>
            <h2>{sec.title}</h2>
            <p className={styles.hint}>{sec.hint} · 빈 칸은 공개 문서에서 숨겨져요.</p>
            {rows.map(({ f, i }) => (
              <div key={i} className={styles.row}>
                <input className={styles.in} placeholder="항목" value={f.label} onChange={(e) => setFields((all) => all.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                <textarea className={styles.ta} style={{ minHeight: 44 }} rows={1} placeholder="내용" value={f.value} onChange={(e) => setFields((all) => all.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
                <span style={{ display: "flex" }}>
                  <button className={styles.icon} aria-label="위로" onClick={() => setFields((all) => move(all, i, -1))}>↑</button>
                  <button className={styles.icon} aria-label={f.is_private ? "공개로" : "비공개로"} title="비공개 항목" onClick={() => setFields((all) => all.map((x, j) => (j === i ? { ...x, is_private: !x.is_private } : x)))} style={{ color: f.is_private ? "var(--fly)" : undefined }}>{f.is_private ? "🔒" : "◌"}</button>
                  <button className={styles.icon} aria-label="지우기" onClick={() => setFields((all) => all.filter((_, j) => j !== i))}>✕</button>
                </span>
              </div>
            ))}
            <button className={styles.btn} style={{ marginTop: 8 }} onClick={() => setFields((all) => [...all, { section: sec.key, label: "", value: "" }])}>+ 항목 추가</button>
          </section>
        );
      })}

      <section className={styles.sec}>
        <h2>AU · 파생 설정</h2>
        <p className={styles.hint}>AU마다 한 줄씩. 예: 학원 AU — 고양이 같은 전학생.</p>
        {variants.map((v, i) => (
          <div key={i} className={styles.row}>
            <input className={styles.in} placeholder="AU 이름" value={v.name} onChange={(e) => setVariants((all) => all.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
            <input className={styles.in} placeholder="한 줄 설명" value={v.summary} onChange={(e) => setVariants((all) => all.map((x, j) => (j === i ? { ...x, summary: e.target.value } : x)))} />
            <button className={styles.icon} aria-label="지우기" onClick={() => setVariants((all) => all.filter((_, j) => j !== i))}>✕</button>
          </div>
        ))}
        <button className={styles.btn} style={{ marginTop: 8 }} onClick={() => setVariants((all) => [...all, { name: "", summary: "" }])}>+ AU 추가</button>
      </section>

      <section className={styles.sec}>
        <h2>관계</h2>
        <p className={styles.hint}>인명록에 있는 OC는 목록에서 고르고, 없는 인물(예: 우준희)은 이름만 적어요.</p>
        {relations.map((r, i) => (
          <div key={i} className={styles.row} style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr) auto" }}>
            <span style={{ display: "grid", gap: 6 }}>
              <select className={styles.sel} value={r.to_character_id ?? ""} onChange={(e) => setRelations((all) => all.map((x, j) => (j === i ? { ...x, to_character_id: e.target.value || null } : x)))}>
                <option value="">인명록 밖 인물</option>
                {data.others.map((o) => <option key={o.id} value={o.id}>{o.oc_number} {o.name}</option>)}
              </select>
              {!r.to_character_id && <input className={styles.in} placeholder="이름" value={r.to_name ?? ""} onChange={(e) => setRelations((all) => all.map((x, j) => (j === i ? { ...x, to_name: e.target.value } : x)))} />}
            </span>
            <span style={{ display: "grid", gap: 6 }}>
              <input className={styles.in} placeholder="관계 (예: 바보 토끼)" value={r.label} onChange={(e) => setRelations((all) => all.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
              <input className={styles.in} placeholder="한 줄 설명 (선택)" value={r.description} onChange={(e) => setRelations((all) => all.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} />
            </span>
            <button className={styles.icon} aria-label="지우기" onClick={() => setRelations((all) => all.filter((_, j) => j !== i))}>✕</button>
          </div>
        ))}
        <button className={styles.btn} style={{ marginTop: 8 }} onClick={() => setRelations((all) => [...all, { to_character_id: null, to_name: "", label: "", description: "" }])}>+ 관계 추가</button>
      </section>

      <section className={styles.sec}>
        <h2>갤러리</h2>
        <div className={styles.thumbs}>
          {gallery.map((g, i) => (
            <div key={g.image_path} className={styles.thumb}>
              <img src={mediaUrl(g.image_path)!} alt="" />
              <button aria-label="빼기" onClick={() => setGallery((all) => all.filter((_, j) => j !== i))}>✕</button>
              <input className={styles.in} placeholder="설명" value={g.caption ?? ""} onChange={(e) => setGallery((all) => all.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)))} />
              <input className={styles.in} type="date" aria-label="그린 날짜" value={g.drawn_on ?? ""} onChange={(e) => setGallery((all) => all.map((x, j) => (j === i ? { ...x, drawn_on: e.target.value || null } : x)))} />
            </div>
          ))}
          <label className={styles.drop}>+ 그림 올리기<input type="file" accept="image/*" onChange={(e) => upload(e.target.files?.[0], "gallery")} /></label>
        </div>
      </section>

      <section className={styles.sec}>
        <h2>삭제</h2>
        {!confirmDelete
          ? <button className={`${styles.btn} ${styles.danger}`} onClick={() => setConfirmDelete(true)}>이 캐릭터 지우기…</button>
          : <span style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <span className={styles.err}>{info.name} 문서와 프로필·관계·갤러리가 모두 지워져요.</span>
              <button className={`${styles.btn} ${styles.danger}`} onClick={remove}>정말 지우기</button>
              <button className={styles.btn} onClick={() => setConfirmDelete(false)}>취소</button>
            </span>}
      </section>

      <div className={styles.bar}>
        <button className={`${styles.btn} ${styles.primary}`} onClick={save} disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
        {state && <span role="status" className={`${styles.status} ${state.ok ? styles.ok : styles.err}`}>{state.text}</span>}
      </div>
    </div>
  );
}
