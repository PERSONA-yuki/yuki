"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { db, logRevision, uploadFile, uploadImage } from "@/lib/admin/client";
import { mediaUrl } from "@/lib/supabase/env";
import styles from "./admin.module.css";

type Sns = { label: string; url: string };
const TEXT = [
  { k: "site_title", label: "사이트 이름" }, { k: "subtitle", label: "서브 타이틀" },
  { k: "main_line", label: "메인 문구" }, { k: "owner_name", label: "오너 이름 (서명)" },
  { k: "banner_credit", label: "배너 그림 크레딧" },
  { k: "bgm_title", label: "BGM 제목" }, { k: "bgm_artist", label: "BGM 만든 분" },
] as const;
const LONG = [
  { k: "intro", label: "소개 (FRAGMENT 01 첫 문장)" }, { k: "notice_body", label: "공지" }, { k: "notice_ng", label: "NG" },
] as const;
const IMAGES = [
  { k: "logo_image_path", label: "로고", hint: "투명 PNG/SVG, 가로로 긴 모양 (높이 40px 기준)" },
  { k: "title_image_path", label: "대문 타이틀 (캘리그라피)", hint: "투명 배경, 가로:세로 약 4:1" },
  { k: "banner_image_path", label: "대문 배너", hint: "첫 화면 그림" },
] as const;

export default function SettingsEditor({ initial }: { initial: Record<string, unknown> }) {
  const router = useRouter();
  const [s, setS] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, typeof v === "string" ? v : ""])));
  const [sns, setSns] = useState<Sns[]>(() => (Array.isArray(initial.sns_links) ? (initial.sns_links as Sns[]) : []));
  const [state, setState] = useState<{ text: string; ok: boolean } | null>(null);

  const up = async (k: string, file?: File) => {
    if (!file) return;
    setState({ text: "올리는 중…", ok: true });
    try {
      const path = k === "bgm_path" ? await uploadFile(file, "site") : await uploadImage(file, "site", k === "banner_image_path" ? 2400 : 1600);
      setS((x) => ({ ...x, [k]: path }));
      setState({ text: "올렸어요. 저장을 눌러야 사이트에 반영돼요.", ok: true });
    } catch (e) {
      setState({ text: `올리기 실패: ${(e as Error).message}`, ok: false });
    }
  };

  const save = async () => {
    const patch: Record<string, unknown> = {};
    for (const f of [...TEXT, ...LONG, ...IMAGES]) patch[f.k] = s[f.k]?.trim() || null;
    patch.bgm_path = s.bgm_path || null;
    patch.site_title = patch.site_title ?? "ATELIER NOCTURNE";
    patch.subtitle = patch.subtitle ?? "Original Character Encyclopedia";
    patch.main_line = patch.main_line ?? "문장과 문장 사이 피어난 파편";
    patch.owner_name = patch.owner_name ?? "Ublanc";
    patch.sns_links = sns.filter((x) => x.label.trim() && x.url.trim());
    const { error } = await db().from("site_settings").update(patch).eq("id", 1);
    if (error) return setState({ text: `저장 실패: ${error.message}`, ok: false });
    await logRevision("site", null, "사이트 설정 수정");
    setState({ text: "저장했어요.", ok: true });
    router.refresh();
  };

  return (
    <div>
      <section className={styles.sec}>
        <h2>문구</h2>
        <div className={styles.grid}>
          {TEXT.map((f) => (
            <label key={f.k} className={styles.field}><span>{f.label}</span>
              <input className={styles.in} value={s[f.k] ?? ""} onChange={(e) => setS((x) => ({ ...x, [f.k]: e.target.value }))} /></label>
          ))}
        </div>
        {LONG.map((f) => (
          <label key={f.k} className={styles.field} style={{ marginTop: 14 }}><span>{f.label}</span>
            <textarea className={styles.ta} value={s[f.k] ?? ""} onChange={(e) => setS((x) => ({ ...x, [f.k]: e.target.value }))} /></label>
        ))}
      </section>

      <section className={styles.sec}>
        <h2>이미지 · 로고 · 타이틀</h2>
        <div className={styles.grid}>
          {IMAGES.map((f) => (
            <div key={f.k} className={styles.field}>
              <span>{f.label}</span>
              <small className={styles.hint} style={{ margin: 0 }}>{f.hint}</small>
              {s[f.k] ? <img src={mediaUrl(s[f.k])!} alt="" style={{ maxHeight: 120, width: "auto", maxWidth: "100%", border: "1px solid var(--line)", borderRadius: 8 }} /> : <span className={styles.status}>없음 (임시 글씨 사용)</span>}
              <span style={{ display: "flex", gap: 6 }}>
                <label className={styles.btn}>올리기<input type="file" accept="image/*" hidden onChange={(e) => up(f.k, e.target.files?.[0])} /></label>
                {s[f.k] && <button className={styles.btn} onClick={() => setS((x) => ({ ...x, [f.k]: "" }))}>빼기</button>}
              </span>
            </div>
          ))}
          <div className={styles.field}>
            <span>BGM 파일</span>
            <span className={styles.status}>{s.bgm_path ? s.bgm_path.split("/").pop() : "없음"}</span>
            <label className={styles.btn}>올리기<input type="file" accept="audio/*" hidden onChange={(e) => up("bgm_path", e.target.files?.[0])} /></label>
          </div>
        </div>
      </section>

      <section className={styles.sec}>
        <h2>SNS 링크</h2>
        {sns.map((x, i) => (
          <div key={i} className={styles.row}>
            <input className={styles.in} placeholder="이름 (예: Twitter)" value={x.label} onChange={(e) => setSns((a) => a.map((y, j) => (j === i ? { ...y, label: e.target.value } : y)))} />
            <input className={styles.in} placeholder="https://" value={x.url} onChange={(e) => setSns((a) => a.map((y, j) => (j === i ? { ...y, url: e.target.value } : y)))} />
            <button className={styles.icon} aria-label="지우기" onClick={() => setSns((a) => a.filter((_, j) => j !== i))}>✕</button>
          </div>
        ))}
        <button className={styles.btn} style={{ marginTop: 8 }} onClick={() => setSns((a) => [...a, { label: "", url: "" }])}>+ 링크 추가</button>
      </section>

      <div className={styles.bar}>
        <button className={`${styles.btn} ${styles.primary}`} onClick={save}>저장</button>
        {state && <span role="status" className={`${styles.status} ${state.ok ? styles.ok : styles.err}`}>{state.text}</span>}
      </div>
    </div>
  );
}
