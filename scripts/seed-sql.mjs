// 네트워크로 Supabase 프로젝트 주소에 직접 닿지 않을 때 쓰는 대안:
// 인명록·기존 데이터·놀이터 단어를 SQL 한 덩어리로 만들어 출력합니다 (SQL Editor 또는 관리 API로 실행).
// 이미지는 public/media 에 정적 파일로 둡니다.
import fs from "node:fs";
import { parseNames, slugOf } from "../lib/names.mjs";

const q = (v) => (v === null || v === undefined || v === "" ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const arr = (a) => `array[${a.map(q).join(",")}]::text[]`;
const clean = (v) => (typeof v === "string" && v.trim() && !["-", "."].includes(v.trim()) ? v.trim() : null);
const legacy = JSON.parse(fs.readFileSync("data/legacy/archive-data.json", "utf8"));
const pools = JSON.parse(fs.readFileSync("data/seed/pools.json", "utf8"));
const names = parseNames(fs.readFileSync("data/seed/names.txt", "utf8"));
const out = ["begin;"];

// 사이트 설정
const h = legacy.home;
out.push(`update site_settings set intro=${q(clean(h.intro) ? "존재하지 않는 이들의 인명록. 흩어진 이름과 문장을 한곳에 모아 둡니다." : null)},
 notice_body=${q("우리 좋아하는 것만 하기 바쁘잖아요? 트위터는 종합 계정입니다. 탐둬 마리모로 두셔도 물지는 않습니다. 가끔 괴도 할 뿐.")},
 notice_ng=${q("남들이 싫어하는 건 저도 싫어합니다. 특히 강요는 더더욱.")},
 banner_image_path='/media/site/banner.jpg', banner_credit='illust. Ublanc',
 bgm_title=${q(clean(h.bgmTitle))}, bgm_artist=${q(clean(h.bgmArtist))}, bgm_path='/audio/jjunbbo-theme.mp3',
 sns_links=${q(JSON.stringify([1, 2, 3, 4].map((i) => ({ label: clean(h[`sns${i}Label`]), url: clean(h[`sns${i}Url`]) })).filter((s) => s.label && s.url)))}::jsonb
 where id=1;`);

// 세계관
const w = legacy.worlds[0];
out.push(`insert into worlds (slug,name,summary,description,cover_image_path,status) values ('limen',${q(w.name)},${q(clean(w.summary))},${q(clean(w.description))},'/media/worlds/limen.jpg','published') on conflict (slug) do nothing;`);
Object.entries(w.details ?? {}).filter(([, v]) => clean(v)).forEach(([t, b], n) =>
  out.push(`insert into world_sections (world_id,title,body,sort_order) select id,${q(t)},${q(b.trim())},${n} from worlds where slug='limen' and not exists (select 1 from world_sections s join worlds w2 on w2.id=s.world_id where w2.slug='limen' and s.title=${q(t)});`));

// 인명록
for (const c of names) {
  out.push(`insert into characters (oc_number,slug,category,name,aliases,english_name,status) values (${q(c.ocNumber)},${q(slugOf(c.ocNumber))},${q(c.category)},${q(c.name)},${arr(c.aliases)},${q(c.category === "owner" ? "YUKI" : null)},'published') on conflict (oc_number) do nothing;`);
}

// 임보나 (기존 사이트 캐릭터)
const c = legacy.characters[0];
out.push(`update characters set english_name=${q(clean(c.englishName))}, codename=${q(clean(c.codename))}, type=${q(clean(c.type))},
 tagline=${q(clean(c.tagline))}, quote=${q(clean(c.quote))}, keywords=${arr(c.keywords ?? [])}, one_line=${q("까칠 고양이. B급 가이드.")},
 accent_color=${q(clean(c.accentColor))}, birthday_month=3, birthday_day=8,
 thumbnail_path='/media/characters/oc-001/thumb.jpg', profile_image_path='/media/characters/oc-001/profile.jpg',
 world_id=(select id from worlds where slug='limen') where oc_number='OC-001';`);
out.push(`delete from character_fields where character_id=(select id from characters where oc_number='OC-001');`);
const SECTIONS = { basicProfile: "basic", appearance: "appearance", personality: "personality", ability: "ability", story: "story" };
for (const [src, section] of Object.entries(SECTIONS)) {
  Object.entries(c[src] ?? {}).filter(([, v]) => clean(v)).forEach(([label, value], n) =>
    out.push(`insert into character_fields (character_id,section,label,value,sort_order) select id,'${section}',${q(label)},${q(value.trim())},${n} from characters where oc_number='OC-001';`));
}
out.push(`delete from gallery_items where character_id=(select id from characters where oc_number='OC-001');`);
(c.gallery ?? []).forEach((g, n) =>
  out.push(`insert into gallery_items (character_id,image_path,caption,drawn_on,sort_order) select id,'/media/characters/oc-001/gallery-${n + 1}.jpg',${q(clean(g.type))},${q(clean(g.date)?.replaceAll(".", "-"))},${n} from characters where oc_number='OC-001';`));
out.push(`delete from character_relations where from_character_id=(select id from characters where oc_number='OC-001');`);
out.push(`insert into character_relations (from_character_id,to_name,label) select id,'우준희','바보 토끼' from characters where oc_number='OC-001';`);
out.push(`insert into revisions (target_type,target_id,summary) select 'character',id,'기존 사이트에서 이전' from characters where oc_number='OC-001' and not exists (select 1 from revisions r where r.target_id=characters.id);`);

// 놀이터 단어
out.push(`delete from generator_pools; delete from fortune_lines;`);
for (const [pool, list] of Object.entries(pools.generator)) for (const v of list)
  out.push(`insert into generator_pools (pool,value,extra) values (${q(pool)},${q(v.value)},${q(v.extra)});`);
for (const v of pools.fortune.line) out.push(`insert into fortune_lines (kind,value) values ('line',${q(v.value)});`);
for (const v of pools.fortune.keyword) out.push(`insert into fortune_lines (kind,value) values ('keyword',${q(v.value)});`);
for (const v of pools.generator.color) out.push(`insert into fortune_lines (kind,value,extra) values ('color',${q(v.value)},${q(v.extra)});`);
for (const v of pools.generator.motif) out.push(`insert into fortune_lines (kind,value) values ('motif',${q(v.value)});`);
out.push("commit;");
process.stdout.write(out.join("\n"));
