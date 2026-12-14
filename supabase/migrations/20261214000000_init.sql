-- ATELIER NOCTURNE — 초기 스키마
-- 원칙: 공개/비공개 테이블 분리, 권한은 RLS로 강제, 콘텐츠는 draft/published 상태를 가짐.
-- Supabase SQL Editor에 그대로 붙여 넣어 실행하거나 `supabase db push`로 적용합니다.

-- ─────────────────────────────────────────────
-- 공통
-- ─────────────────────────────────────────────
create type content_status as enum ('draft', 'published');
create type field_section as enum ('basic', 'appearance', 'personality', 'ability', 'story');
create type character_category as enum ('owner', 'oc', 'community');
create type notice_kind as enum ('notice', 'update');

create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 관리자 목록 (비공개)
create table admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

-- ─────────────────────────────────────────────
-- 사이트 설정 (1행)
-- ─────────────────────────────────────────────
create table site_settings (
  id int primary key default 1 check (id = 1),
  site_title text not null default 'ATELIER NOCTURNE',
  subtitle text not null default 'Original Character Encyclopedia',
  main_line text not null default '문장과 문장 사이 피어난 파편',
  owner_name text not null default 'Ublanc',
  logo_image_path text,            -- 로고 이미지 (교체 자리)
  title_image_path text,           -- 캘리그라피 타이틀 커미션 이미지 (투명 배경, 약 4:1)
  banner_image_path text,
  banner_credit text,
  intro text,
  notice_body text,
  notice_ng text,
  bgm_title text,
  bgm_artist text,
  bgm_path text,
  sns_links jsonb not null default '[]'::jsonb,   -- [{label, url}]
  updated_at timestamptz not null default now()
);
insert into site_settings (id) values (1);
create trigger site_settings_updated before update on site_settings
  for each row execute function set_updated_at();

-- ─────────────────────────────────────────────
-- 세계관
-- ─────────────────────────────────────────────
create table worlds (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  summary text,
  description text,
  cover_image_path text,
  status content_status not null default 'draft',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger worlds_updated before update on worlds
  for each row execute function set_updated_at();

create table world_sections (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references worlds (id) on delete cascade,
  title text not null,
  body text not null default '',
  sort_order int not null default 0,
  is_private boolean not null default false
);

-- ─────────────────────────────────────────────
-- 캐릭터
-- ─────────────────────────────────────────────
create table characters (
  id uuid primary key default gen_random_uuid(),
  oc_number text not null unique,            -- OC-000(오너캐), OC-001…, CM-001…
  slug text not null unique,
  category character_category not null default 'oc',
  name text not null,
  aliases text[] not null default '{}',      -- 별칭·다른 이름·AU 이름
  english_name text,
  codename text,
  world_id uuid references worlds (id) on delete set null,
  type text,                                 -- 예: B급 가이드
  one_line text,                             -- 한 줄 설명 (콘텐츠의 기본 단위)
  tagline text,
  quote text,
  keywords text[] not null default '{}',
  accent_color text,
  birthday_month smallint check (birthday_month between 1 and 12),
  birthday_day smallint check (birthday_day between 1 and 31),
  thumbnail_path text,
  profile_image_path text,
  status content_status not null default 'published',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index characters_category_idx on characters (category, oc_number);
create trigger characters_updated before update on characters
  for each row execute function set_updated_at();

create table character_fields (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references characters (id) on delete cascade,
  section field_section not null,
  label text not null,
  value text not null default '',
  sort_order int not null default 0,
  is_private boolean not null default false
);
create index character_fields_char_idx on character_fields (character_id, section, sort_order);

-- AU·파생 설정: 별도 페이지 없이 상세 안의 한 줄/간단 프로필로만 표시
create table character_variants (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references characters (id) on delete cascade,
  name text not null,                 -- 예: 학원 AU
  summary text not null default '',   -- 한 줄
  profile jsonb not null default '[]'::jsonb,  -- [{label, value}] 간단 프로필(선택)
  sort_order int not null default 0,
  is_private boolean not null default false
);

create table character_timeline (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references characters (id) on delete cascade,
  date_label text,
  title text not null,
  body text not null default '',
  sort_order int not null default 0,
  is_private boolean not null default false
);

-- 관계: 상대가 오너 OC가 아니면 to_character_id 없이 to_name + 한 줄로만 기록
create table character_relations (
  id uuid primary key default gen_random_uuid(),
  from_character_id uuid not null references characters (id) on delete cascade,
  to_character_id uuid references characters (id) on delete cascade,
  to_name text,
  label text not null default '',
  description text not null default '',
  sort_order int not null default 0,
  is_private boolean not null default false,
  check (to_character_id is not null or to_name is not null),
  check (from_character_id <> to_character_id)
);

create table gallery_items (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references characters (id) on delete cascade,
  image_path text not null,
  kind text,
  caption text,
  credit text,
  drawn_on date,
  sort_order int not null default 0,
  status content_status not null default 'published'
);

-- ─────────────────────────────────────────────
-- 공지·업데이트 / 변경 이력 / 아카이브
-- ─────────────────────────────────────────────
create table notices (
  id uuid primary key default gen_random_uuid(),
  kind notice_kind not null default 'update',
  title text not null,
  body text not null default '',
  is_pinned boolean not null default false,
  published_at timestamptz not null default now(),
  status content_status not null default 'published'
);

create table revisions (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('character', 'world', 'site')),
  target_id uuid,
  summary text not null,
  created_at timestamptz not null default now()
);

create table archive_entries (
  id uuid primary key default gen_random_uuid(),
  character_id uuid references characters (id) on delete set null,
  title text not null,
  body text not null default '',
  recorded_on date,
  status content_status not null default 'draft'
);

-- ─────────────────────────────────────────────
-- 놀이터: 오늘의 운세 / OC 생성기
-- ─────────────────────────────────────────────
create table fortune_lines (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('line', 'color', 'motif', 'keyword')),
  value text not null,
  extra text,              -- color일 때 HEX
  is_active boolean not null default true
);

create table generator_pools (
  id uuid primary key default gen_random_uuid(),
  pool text not null,      -- concept / personality / appearance / role / color / motif
  value text not null,
  extra text,
  is_active boolean not null default true
);

-- ─────────────────────────────────────────────
-- 🔒 비공개 (관리자만)
-- ─────────────────────────────────────────────
create table character_prompts (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references characters (id) on delete cascade,
  category text,
  title text not null default '',
  platform text,
  prompt text not null default '',
  negative_prompt text,
  model text, sampler text, steps text, cfg text, seed text,
  memo text,
  result_image_path text,
  updated_at timestamptz not null default now()
);
create trigger character_prompts_updated before update on character_prompts
  for each row execute function set_updated_at();

create table private_notes (
  id uuid primary key default gen_random_uuid(),
  character_id uuid references characters (id) on delete cascade,
  world_id uuid references worlds (id) on delete cascade,
  title text not null default '',
  body text not null default '',
  updated_at timestamptz not null default now()
);

create table idea_drafts (
  id uuid primary key default gen_random_uuid(),
  payload jsonb not null,           -- 생성기 결과 그대로
  memo text,
  converted_character_id uuid references characters (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────
-- RLS
-- ─────────────────────────────────────────────
alter table admins enable row level security;
alter table site_settings enable row level security;
alter table worlds enable row level security;
alter table world_sections enable row level security;
alter table characters enable row level security;
alter table character_fields enable row level security;
alter table character_variants enable row level security;
alter table character_timeline enable row level security;
alter table character_relations enable row level security;
alter table gallery_items enable row level security;
alter table notices enable row level security;
alter table revisions enable row level security;
alter table archive_entries enable row level security;
alter table fortune_lines enable row level security;
alter table generator_pools enable row level security;
alter table character_prompts enable row level security;
alter table private_notes enable row level security;
alter table idea_drafts enable row level security;

-- 관리자: 모든 테이블 전체 권한
do $$
declare t text;
begin
  foreach t in array array[
    'admins','site_settings','worlds','world_sections','characters','character_fields',
    'character_variants','character_timeline','character_relations','gallery_items',
    'notices','revisions','archive_entries','fortune_lines','generator_pools',
    'character_prompts','private_notes','idea_drafts'
  ] loop
    execute format(
      'create policy "admin all" on %I for all using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;

-- 방문자 읽기 (공개 데이터만)
create policy "public read" on site_settings for select using (true);
create policy "public read" on worlds for select using (status = 'published');
create policy "public read" on world_sections for select using (
  not is_private and exists (select 1 from worlds w where w.id = world_id and w.status = 'published'));
create policy "public read" on characters for select using (status = 'published');
create policy "public read" on character_fields for select using (
  not is_private and exists (select 1 from characters c where c.id = character_id and c.status = 'published'));
create policy "public read" on character_variants for select using (
  not is_private and exists (select 1 from characters c where c.id = character_id and c.status = 'published'));
create policy "public read" on character_timeline for select using (
  not is_private and exists (select 1 from characters c where c.id = character_id and c.status = 'published'));
create policy "public read" on character_relations for select using (
  not is_private
  and exists (select 1 from characters c where c.id = from_character_id and c.status = 'published')
  and (to_character_id is null
       or exists (select 1 from characters c where c.id = to_character_id and c.status = 'published')));
create policy "public read" on gallery_items for select using (
  status = 'published' and exists (select 1 from characters c where c.id = character_id and c.status = 'published'));
create policy "public read" on notices for select using (status = 'published');
create policy "public read" on revisions for select using (true);
create policy "public read" on archive_entries for select using (status = 'published');
create policy "public read" on fortune_lines for select using (is_active);
create policy "public read" on generator_pools for select using (is_active);
-- admins, character_prompts, private_notes, idea_drafts: 방문자 정책 없음 = 전면 차단

-- ─────────────────────────────────────────────
-- Storage
-- ─────────────────────────────────────────────
insert into storage.buckets (id, name, public) values ('media', 'media', true)
  on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('private-media', 'private-media', false)
  on conflict (id) do nothing;

create policy "media public read" on storage.objects for select
  using (bucket_id = 'media');
create policy "media admin write" on storage.objects for insert
  with check (bucket_id in ('media', 'private-media') and is_admin());
create policy "media admin update" on storage.objects for update
  using (bucket_id in ('media', 'private-media') and is_admin());
create policy "media admin delete" on storage.objects for delete
  using (bucket_id in ('media', 'private-media') and is_admin());
create policy "private media admin read" on storage.objects for select
  using (bucket_id = 'private-media' and is_admin());
