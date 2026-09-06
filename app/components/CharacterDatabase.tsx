"use client";

import { useMemo, useState } from "react";
import type { Character, CharacterPrompt, PromptCategory } from "../data/characters";

type Tab = "PROFILE" | "DETAIL" | "ABILITY" | "PROMPT" | "STORY" | "RELATIONSHIP" | "GALLERY" | "LOG";
type Props = { character: Character; characters: Character[]; openCharacter: (id: string) => void; setLightbox: (url: string) => void };
const tabs: Tab[] = ["PROFILE", "DETAIL", "ABILITY", "PROMPT", "STORY", "RELATIONSHIP", "GALLERY", "LOG"];
const promptFilters: ("ALL" | PromptCategory)[] = ["ALL", "BASE", "FULL BODY", "PORTRAIT", "CHIBI", "OUTFIT", "ETC"];
const relationFilters = ["ALL", "PAIR", "FAMILY", "FRIEND", "ENEMY", "ETC"] as const;
const galleryFilters = ["ALL", "Portrait", "Full Body", "Couple", "SD", "Log", "Reference"] as const;
const aliases: Record<string, string[]> = {
  본명: ["본명", "이름", "성명"], 영문명: ["영문명", "영문 이름"], 코드네임: ["코드네임", "코드 네임"],
  나이: ["나이"], 성별: ["성별"], 키: ["키", "신장"], 생일: ["생일", "생년월일"], 종족: ["종족"],
  혈액형: ["혈액형"], 소속: ["소속"], 등급: ["등급"], 직업: ["직업"],
};

const entries = (record?: Record<string, string>, excluded: string[] = []) =>
  Object.entries(record || {}).filter(([key, value]) => value?.trim() && !excluded.some(term => key.includes(term)));
function exact(record: Record<string, string> | undefined, label: string) {
  return Object.entries(record || {}).find(([key]) => aliases[label]?.some(alias => key.toLowerCase() === alias.toLowerCase()))?.[1]?.trim() || "";
}
function loose(record: Record<string, string> | undefined, terms: string[]) {
  return Object.entries(record || {}).find(([key]) => terms.some(term => key.toLowerCase().includes(term.toLowerCase())))?.[1]?.trim() || "";
}
function Heading({ eyebrow, title, copy }: { eyebrow: string; title: string; copy?: string }) {
  return <header className="db-section-heading"><small>{eyebrow}</small><h2>{title}</h2>{copy && <p>{copy}</p>}</header>;
}
function Grid({ data, columns = 2 }: { data: [string, string][]; columns?: 2 | 3 }) {
  if (!data.length) return null;
  return <div className={`db-grid cols-${columns}`}>{data.map(([label, value]) => <div key={label}><small>{label}</small><p>{value}</p></div>)}</div>;
}
function Copy({ label, children }: { label: string; children?: string }) {
  return children?.trim() ? <article className="db-long-copy"><small>{label}</small><p>{children}</p></article> : null;
}
function Filters<T extends string>({ items, value, onChange }: { items: readonly T[]; value: T; onChange: (value: T) => void }) {
  return <div className="db-filter" role="group">{items.map(item => <button className={value === item ? "active" : ""} onClick={() => onChange(item)} key={item}>{item}</button>)}</div>;
}

export default function CharacterDatabase({ character: c, characters, openCharacter, setLightbox }: Props) {
  const [tab, setTab] = useState<Tab>("PROFILE");
  const [promptFilter, setPromptFilter] = useState<(typeof promptFilters)[number]>("ALL");
  const [relationFilter, setRelationFilter] = useState<(typeof relationFilters)[number]>("ALL");
  const [galleryFilter, setGalleryFilter] = useState<(typeof galleryFilters)[number]>("ALL");
  const [openPrompt, setOpenPrompt] = useState<string | null>(null);
  const [selectedLog, setSelectedLog] = useState<number | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const changeTab = (next: Tab) => { setTab(next); setSelectedLog(null); document.querySelector(".profile-tabs")?.scrollIntoView({ block: "start", behavior: "smooth" }); };
  const openLog = (index: number) => { setTab("LOG"); setSelectedLog(index); };

  return <div className="profile-page character-database" style={{ "--accent": c.accentColor } as React.CSSProperties}>
    <section className="profile-hero">
      <div className="profile-visual"><img src={c.profileImage} alt={c.name}/><span className="vertical-name">{c.englishName}</span></div>
      <div className="profile-heading reveal"><small>CHARACTER FILE · {c.codename}</small><h1>{c.name}</h1><h2>{c.englishName}</h2><p>{c.tagline}</p>
        <div className="profile-chips"><span>{c.world}</span>{c.keywords.filter(Boolean).map(k => <span key={k}>#{k.replace(/^#/, "")}</span>)}</div>
        {c.quote && <blockquote>“{c.quote}”</blockquote>}
      </div>
    </section>
    <nav className="profile-tabs" aria-label="캐릭터 상세 정보">{tabs.map(item => <button className={tab === item ? "active" : ""} onClick={() => changeTab(item)} key={item}>{item}</button>)}</nav>
    <section className="tab-content database-content" key={`${c.id}-${tab}`}>
      {tab === "PROFILE" && <Profile character={c}/>}
      {tab === "DETAIL" && <Detail character={c}/>}
      {tab === "ABILITY" && <Ability character={c}/>}
      {tab === "PROMPT" && <Prompts prompts={c.prompts || []} filter={promptFilter} setFilter={setPromptFilter} open={openPrompt} setOpen={setOpenPrompt} copied={copied} copy={async item => {
        await navigator.clipboard.writeText(item.prompt); setCopied(item.id); setTimeout(() => setCopied(null), 1400);
      }}/>}
      {tab === "STORY" && <Story character={c} openLog={openLog}/>}
      {tab === "RELATIONSHIP" && <Relationships character={c} characters={characters} filter={relationFilter} setFilter={setRelationFilter} openCharacter={openCharacter} openLog={openLog}/>}
      {tab === "GALLERY" && <Gallery character={c} filter={galleryFilter} setFilter={setGalleryFilter} setLightbox={setLightbox} openPrompt={id => { setOpenPrompt(id); setPromptFilter("ALL"); setTab("PROMPT"); }}/>}
      {tab === "LOG" && <Logs character={c} characters={characters} selected={selectedLog} setSelected={setSelectedLog}/>}
    </section>
  </div>;
}

function Profile({ character: c }: { character: Character }) {
  const data = [
    ["본명", exact(c.basicProfile, "본명") || c.name], ["영문명", c.englishName], ["코드네임", c.codename],
    ...["나이", "성별", "키", "생일", "종족", "혈액형", "소속", "등급", "직업"].map(label => [label, exact(c.profile?.fields || c.basicProfile, label)]),
  ].filter((item): item is [string, string] => !!item[1]?.trim());
  return <div className="db-tab"><Heading eyebrow="IDENTITY RECORD" title="Profile" copy="캐릭터의 핵심 정보를 한눈에 확인합니다."/><Grid data={data} columns={3}/>
    <Copy label="한 줄 소개">{c.profile?.intro || c.tagline}</Copy><Copy label="기본 프로필">{c.profile?.biography || loose(c.basicProfile, ["기본 프로필", "소개", "설명"])}</Copy>
  </div>;
}

function Detail({ character: c }: { character: Character }) {
  const detail = c.detail;
  const appearance = detail?.appearance || Object.fromEntries(entries(c.appearance, ["외형 설명"]));
  const personality = detail?.personality || Object.fromEntries(entries(c.personality, ["성격 설명", "성격 키워드"]));
  const keywords = detail?.personalityKeywords || loose(c.personality, ["성격 키워드"]).split(/[,/#·]/).map(v => v.trim()).filter(Boolean);
  return <div className="db-tab detail-tab">
    <section className="db-subsection"><Heading eyebrow="01 · VISUAL RECORD" title="Appearance"/><Copy label="외형 설명">{detail?.appearanceDescription || loose(c.appearance, ["외형 설명", "외형"])}</Copy><Grid data={entries(appearance)} columns={2}/></section>
    <section className="db-subsection"><Heading eyebrow="02 · INNER RECORD" title="Personality"/><Copy label="성격 설명">{detail?.personalityDescription || loose(c.personality, ["성격 설명", "성격"])}</Copy>
      {!!keywords.length && <div className="db-chip-block"><small>성격 키워드</small><div>{keywords.map(k => <span key={k}>#{k.replace(/^#/, "")}</span>)}</div></div>}<Grid data={entries(personality)} columns={2}/>
    </section>
    <section className="db-subsection"><Heading eyebrow="03 · DAILY RECORD" title="Life Style"/><Grid data={entries(detail?.lifestyle)} columns={2}/>{!entries(detail?.lifestyle).length && <p className="db-empty">아직 등록된 생활 설정이 없습니다.</p>}</section>
  </div>;
}

function Ability({ character: c }: { character: Character }) {
  const name = loose(c.ability, ["능력명"]), grade = loose(c.ability, ["등급"]), attribute = loose(c.ability, ["속성"]);
  const summary = loose(c.ability, ["요약"]), description = loose(c.ability, ["능력 설명", "설명"]);
  const data = entries(c.ability, ["능력명", "등급", "속성", "요약", "능력 설명"]);
  if (!(name || summary || description || data.length) || name === "없음") return <div className="db-tab db-empty-state"><small>ABILITY RECORD</small><h2>No Ability</h2><p>등록된 능력 정보가 없습니다.</p></div>;
  return <div className="db-tab"><Heading eyebrow="SPECIAL CAPABILITY" title={name || "Ability"}/><div className="ability-meta">{grade && <span><small>등급</small>{grade}</span>}{attribute && <span><small>속성</small>{attribute}</span>}</div>
    <Copy label="능력 요약">{summary}</Copy><Copy label="능력 설명">{description}</Copy><Grid data={data} columns={2}/>
  </div>;
}

function Prompts({ prompts, filter, setFilter, open, setOpen, copy, copied }: {
  prompts: CharacterPrompt[]; filter: (typeof promptFilters)[number]; setFilter: (v: (typeof promptFilters)[number]) => void;
  open: string | null; setOpen: (id: string | null) => void; copy: (item: CharacterPrompt) => void; copied: string | null;
}) {
  const filtered = prompts.filter(item => filter === "ALL" || item.category === filter);
  return <div className="db-tab"><Heading eyebrow="IMAGE GENERATION DATABASE" title="Prompt Library" copy="이미지 제작에 사용한 프롬프트와 설정을 보관합니다."/><Filters items={promptFilters} value={filter} onChange={setFilter}/>
    <div className="prompt-list">{filtered.map(item => <article className={`prompt-card ${open === item.id ? "open" : ""}`} key={item.id}>
      <button className="prompt-summary" onClick={() => setOpen(open === item.id ? null : item.id)}><span>{item.category}</span><div><h3>{item.title || item.category}</h3><p>{item.platform || "Platform"} · Updated {item.updatedAt || "—"}</p></div><b>{open === item.id ? "CLOSE" : "OPEN"}</b></button>
      {open === item.id && <div className="prompt-detail"><div className="prompt-copy"><small>PROMPT</small><p>{item.prompt}</p><button onClick={() => copy(item)}>{copied === item.id ? "COPIED" : "COPY"}</button></div>
        <Copy label="NEGATIVE PROMPT">{item.negativePrompt}</Copy><Grid columns={3} data={[["Platform", item.platform || ""], ["Model", item.model || ""], ["Sampler", item.sampler || ""], ["Steps", item.steps || ""], ["CFG", item.cfg || ""], ["Seed", item.seed || ""]].filter(([, v]) => v) as [string, string][]}/><Copy label="MEMO">{item.memo}</Copy>
        {item.resultImage && <div className="prompt-result"><small>RESULT IMAGE</small><img src={item.resultImage} alt={`${item.title} 결과 이미지`}/></div>}
      </div>}
    </article>)}</div>{!filtered.length && <p className="db-empty">이 카테고리에 등록된 프롬프트가 없습니다.</p>}
  </div>;
}

function Story({ character: c, openLog }: { character: Character; openLog: (index: number) => void }) {
  const data = ["과거", "현재", "목표", "대표 사건", "주요 사건"].map(label => [label, loose(c.story, [label])] as [string, string]).filter(([, value]) => value);
  return <div className="db-tab"><Heading eyebrow="NARRATIVE DATABASE" title="Story & Timeline"/><Grid data={data} columns={2}/>
    <div className="story-timeline"><h3>Timeline</h3>{c.timeline.filter(item => item.year || item.text).map((item, index) => <article key={`${item.year}-${index}`}><div className="timeline-marker"/><time>{item.year}</time><div><p>{item.text}</p>{item.logId && <button onClick={() => openLog(Number(item.logId))}>관련 로그 보기 →</button>}</div></article>)}</div>
  </div>;
}

function Relationships({ character: c, characters, filter, setFilter, openCharacter, openLog }: {
  character: Character; characters: Character[]; filter: (typeof relationFilters)[number]; setFilter: (v: (typeof relationFilters)[number]) => void; openCharacter: (id: string) => void; openLog: (index: number) => void;
}) {
  const filtered = c.relationships.filter(item => filter === "ALL" || (item.category || "ETC") === filter);
  return <div className="db-tab"><Heading eyebrow="CONNECTION DATABASE" title="Relationships"/><Filters items={relationFilters} value={filter} onChange={setFilter}/>
    <div className="db-relationship-grid">{filtered.map((relation, index) => { const target = characters.find(item => item.id === relation.characterId); return target && <article key={`${relation.characterId}-${index}`}><img src={target.thumbnail} alt={target.name}/><div><small>{relation.category || "ETC"} · {relation.label}</small><h3>{target.name}</h3><p>{relation.description}</p><footer><button onClick={() => openCharacter(target.id)}>프로필 보기</button>{relation.logId && <button onClick={() => openLog(Number(relation.logId))}>관련 로그</button>}</footer></div></article>; })}</div>
    {!filtered.length && <p className="db-empty">등록된 관계가 없습니다.</p>}
  </div>;
}

function Gallery({ character: c, filter, setFilter, setLightbox, openPrompt }: {
  character: Character; filter: (typeof galleryFilters)[number]; setFilter: (v: (typeof galleryFilters)[number]) => void; setLightbox: (url: string) => void; openPrompt: (id: string) => void;
}) {
  const filtered = useMemo(() => c.gallery.filter(item => filter === "ALL" || item.type.toLowerCase() === filter.toLowerCase()), [c.gallery, filter]);
  return <div className="db-tab"><Heading eyebrow="VISUAL DATABASE" title="Gallery"/><Filters items={galleryFilters} value={filter} onChange={setFilter}/>
    <div className="db-masonry">{filtered.map((image, index) => <article key={`${image.url}-${index}`}><button className="gallery-image-button" onClick={() => setLightbox(image.url)}><img src={image.url} alt={image.title || `${c.name} ${image.type}`}/></button><div><small>{image.type} · {image.date}</small><h3>{image.title || image.type}</h3>{image.description && <p>{image.description}</p>}{image.promptId && <button onClick={() => openPrompt(image.promptId!)}>VIEW PROMPT</button>}</div></article>)}</div>
    {!filtered.length && <p className="db-empty">이 카테고리에 등록된 이미지가 없습니다.</p>}
  </div>;
}

function Logs({ character: c, characters, selected, setSelected }: { character: Character; characters: Character[]; selected: number | null; setSelected: (index: number | null) => void }) {
  const logs = c.logs || [];
  if (selected !== null && logs[selected]) { const log = logs[selected]; return <div className="db-tab log-detail"><button className="back-button" onClick={() => setSelected(null)}>← LOG LIST</button><small>{log.type || "LOG"} · {log.date}</small><h2>{log.title}</h2>
    {!!log.characters?.length && <div className="db-chip-block"><small>등장 인물</small><div>{log.characters.map(id => <span key={id}>{characters.find(item => item.id === id)?.name || id}</span>)}</div></div>}<p>{log.content}</p></div>; }
  return <div className="db-tab"><Heading eyebrow="APPEARANCE RECORD" title="Character Log" copy="이 캐릭터가 등장하는 모든 기록입니다."/><div className="db-log-list">{logs.map((log, index) => <button onClick={() => setSelected(index)} key={log.id || `${log.date}-${index}`}><time>{log.date}</time><span>{log.type || "LOG"}</span><div><h3>{log.title}</h3><p>{log.preview || log.content.slice(0, 140)}</p></div><b>READ →</b></button>)}</div>{!logs.length && <p className="db-empty">아직 작성된 로그가 없습니다.</p>}</div>;
}
