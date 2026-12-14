# ATELIER NOCTURNE 리뉴얼 — 3단계: DB 스키마 및 권한(RLS) 설계

- 작성일: 2026-12-14
- 대상: Supabase (Postgres + Auth + Storage)
- 핵심 원칙
  1. **공개 데이터와 비공개 데이터는 테이블부터 분리**한다. (프롬프트 등)
  2. 권한은 앱 코드가 아니라 **DB의 RLS**에서 강제한다. 코드 실수가 있어도 비공개 데이터는 새지 않는다.
  3. 모든 콘텐츠는 `draft`(초안) / `published`(공개) 상태를 가진다. 방문자는 `published`만 본다.
  4. 이미지는 DB에 넣지 않고 Storage 경로만 저장한다.

## 1. 테이블 한눈에 보기

```
site_settings          사이트 설정 1행 (홈 배너·문구·BGM·SNS·푸터)
worlds                 세계관
 └ world_sections      세계관 상세 항목 (시대와 배경, 조직, 지역 …)
characters             캐릭터 기본 정보
 ├ character_fields    프로필 항목 (기본·외형·성격·능력·스토리)  ※ 항목별 비공개 가능
 ├ character_timeline  타임라인
 ├ gallery_items       갤러리 이미지
 └ character_relations 관계 (관계도 RELATIONS 페이지의 데이터)
notices                공지·업데이트 기록
─────────── 🔒 비공개 (관리자만) ───────────
admins                 관리자 계정 목록
character_prompts      프롬프트 보관함
private_notes          설정 메모·스포일러·작업 노트
```

## 2. 테이블 상세

공통 컬럼: `id uuid PK`, `created_at`, `updated_at` (트리거로 자동 갱신). 아래에서는 생략.

### site_settings (1행)
| 컬럼 | 타입 | 비고 |
|---|---|---|
| id | int PK = 1 | 1행 고정 (`check (id = 1)`) |
| site_title, logo_letter, logo_image_path | text | |
| kicker, title_top, title_bottom, intro, button_text | text | |
| banner_image_path | text | Storage 경로 |
| notice_title, notice_subtitle, notice_body, notice_right_title, notice_right_body | text | 홈 공지 박스 |
| notice_left_image_path, notice_right_image_path | text | |
| bgm_title, bgm_artist, bgm_path | text | |
| sns_links | jsonb | `[{label, url}]` — 개수 제한 없이 |
| footer_title, footer_text, footer_bg_color, footer_text_color | text | |

### worlds
| 컬럼 | 타입 | 비고 |
|---|---|---|
| slug | text unique | 주소용 (`/worlds/new-world`) |
| name, summary, description | text | |
| cover_image_path | text | |
| status | `content_status` | `draft` / `published` |
| sort_order | int | 목록 순서 |

### world_sections
| 컬럼 | 타입 | 비고 |
|---|---|---|
| world_id | uuid FK → worlds (cascade) | |
| title | text | 예: "능력 체계" |
| body | text | |
| sort_order | int | |
| is_private | bool default false | 스포일러 항목 숨김 |

### characters
| 컬럼 | 타입 | 비고 |
|---|---|---|
| slug | text unique | `/characters/im-bona` |
| world_id | uuid FK → worlds (set null) | 현재의 이름 문자열 연결을 id로 교체 |
| name, english_name, codename | text | |
| type | text | 예: "B급 가이드" |
| tagline, quote | text | |
| keywords | text[] | 필터·검색용 |
| accent_color | text | `#8a1fa8` |
| thumbnail_path, profile_image_path | text | |
| status, sort_order | | |

### character_fields
현재의 `basicProfile / appearance / personality / ability / story` 자유 항목을 한 테이블로.

| 컬럼 | 타입 | 비고 |
|---|---|---|
| character_id | uuid FK (cascade) | |
| section | `field_section` | `basic` / `appearance` / `personality` / `ability` / `story` |
| label | text | "본명", "능력명" 등 (자유 입력 유지) |
| value | text | |
| sort_order | int | |
| is_private | bool default false | 이 항목만 비공개로 숨기기 |

### character_timeline
`character_id`, `date_label`(text, "3년 전"처럼 자유 표기), `title`, `body`, `sort_order`, `is_private`

### gallery_items
`character_id`, `image_path`, `kind`(일러스트·SD·스탠딩 등 text), `caption`, `drawn_on`(date), `credit`(작가 표기), `sort_order`, `status`

### character_relations
| 컬럼 | 타입 | 비고 |
|---|---|---|
| from_character_id | uuid FK (cascade) | |
| to_character_id | uuid FK (cascade) | |
| label | text | "소꿉친구", "파트너" 등 — 관계도 선 위 표시 |
| description | text | |
| is_mutual | bool | 양방향 관계면 선 하나로 표시 |
| sort_order, is_private | | |

제약: `unique(from_character_id, to_character_id)`, `check (from_character_id <> to_character_id)`

### notices
`kind`(`notice` / `update`), `title`, `body`, `is_pinned`, `published_at`, `status`
— 홈에는 고정 공지 + 최근 업데이트 3개, 전체는 `/notice`

### 🔒 admins
`user_id uuid PK FK → auth.users` — 여기에 있는 계정만 관리자

### 🔒 character_prompts
| 컬럼 | 타입 |
|---|---|
| character_id | uuid FK (cascade) |
| category | text (BASE, FULL BODY, PORTRAIT, CHIBI, OUTFIT, ETC) |
| title, platform | text |
| prompt, negative_prompt | text |
| model, sampler, steps, cfg, seed | text |
| memo | text |
| result_image_path | text (비공개 버킷) |

### 🔒 private_notes
`character_id`(nullable), `world_id`(nullable), `title`, `body` — 공개 전 설정, 메모

## 3. 권한(RLS) 규칙

모든 테이블에 RLS를 켠다. 관리자 판별 함수 하나를 쓴다.

```sql
create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;
```

| 테이블 | 방문자(anon) 읽기 | 관리자 |
|---|---|---|
| site_settings | 전체 | 읽기·수정 |
| worlds, characters, notices | `status = 'published'` 만 | 전체 |
| world_sections | 상위 세계관 공개 + `is_private = false` | 전체 |
| character_fields, character_timeline | 상위 캐릭터 공개 + `is_private = false` | 전체 |
| gallery_items | 본인 `published` + 캐릭터 공개 | 전체 |
| character_relations | **양쪽 캐릭터 모두 공개** + `is_private = false` | 전체 |
| 🔒 admins, character_prompts, private_notes | **정책 없음 = 전면 차단** | 전체 |

예시:
```sql
create policy "public read" on character_fields for select
using (
  is_private = false
  and exists (select 1 from characters c
              where c.id = character_id and c.status = 'published')
);
create policy "admin all" on character_fields for all
using (is_admin()) with check (is_admin());
```

쓰기(insert/update/delete)는 모든 테이블에서 `is_admin()`만 허용한다.
`service_role` 키는 이전 스크립트에서만 쓰고, 브라우저 코드에는 절대 넣지 않는다.

## 4. Storage(이미지 저장소)

| 버킷 | 공개 여부 | 용도 |
|---|---|---|
| `media` | 공개 읽기, 관리자 쓰기 | 배너, 썸네일, 프로필, 갤러리, BGM |
| `private-media` | 관리자만 | 프롬프트 결과 이미지, 미공개 시안 |

경로 규칙: `characters/{slug}/gallery/{uuid}.webp`, `worlds/{slug}/cover.webp`, `site/banner.webp`
업로드 시 WebP 변환 + 긴 변 2400px 제한, 화면에는 Next.js 이미지 최적화로 크기별 제공.

## 5. 기존 데이터 이전 매핑 (`archive-data.json` → DB)

| 기존 | 새 위치 |
|---|---|
| `home.*` | `site_settings` (sns1~4 → `sns_links` 배열, 빈 값 제외) |
| `home.bannerUrl` 등 base64 | 파일로 풀어 `media` 업로드 → `*_path` |
| `worlds[].details{키: 값}` | `world_sections` (키 → title, 순서 유지) |
| `characters[].world` ("NEW WORLD") | 이름으로 세계관 찾아 `world_id` |
| `characters[].id` | `slug` (변경 가능) |
| `basicProfile` 등 5개 객체 | `character_fields` (section 구분) |
| `timeline[]`, `relationships[]` | `character_timeline`, `character_relations` |
| `gallery[]` | `gallery_items` + 이미지 업로드 |
| `prompts[]` (있으면) | 🔒 `character_prompts` |
| 기존 `updates` | `notices` (kind = update) |

이전 직후 모든 콘텐츠는 `published`로 둔다(현재 공개 상태 그대로).
현재 `"-"` 같은 빈 값 항목은 이전 시 그대로 옮기고, 관리자 화면에서 정리한다.

## 6. 디자인 기획서 반영으로 추가할 항목 (4단계에서 스키마에 포함)

| 추가 | 내용 |
|---|---|
| `characters.oc_number` | `OC-000`(오너캐 유키)부터 시작하는 고유번호, 커뮤는 `CM-001` (unique, 수동 수정 가능) |
| `characters.category` | `owner` / `oc` / `community` |
| `characters.birthday_month/day` | "생일인 캐릭터" 표시용 (프로필 텍스트와 별도) |
| `character_variants` | AU·파생 설정: `character_id`, `name`(예: 학원 AU), `summary`(한 줄), 선택적 간단 프로필 몇 줄 — **별도 페이지 없음**, 상세 페이지 안 AU 항목으로만 표시 |
| `character_relations.to_name` | 오너 OC가 아닌 인물(예: 우준희)은 캐릭터로 등록하지 않고 관계 행에 이름 + 한 줄 설명으로만 기록 (`to_character_id`는 null 허용) |
| `pairs` / `pair_members` | 페어 (우선순위 낮음 — 홈 '오늘의 페어'는 제외됨) |
| `revisions` | 문서 변경 이력: 대상(캐릭터·세계관·페어), 요약, 시각 — ARCHIVE와 "최종 수정일"에 사용 |
| `fortune_lines` | 오늘의 운세 한마디 문장 목록 (관리자 편집) |
| `generator_pools` / `idea_drafts` | OC 생성기 단어 목록(관리자 편집) / 아이디어 서랍(🔒 오너 전용, OC 초안으로 전환 가능) |
| `archive_entries` | 과거 설정·리메이크 기록 (공개/비공개 상태 포함) |

> 콘텐츠 원칙(오너 확인): 사이트에는 오너의 OC만 등록. 캐릭터 설명은 한 줄 중심으로 간결하게, 빈 항목은 화면에서 숨김.

## 7. 다음 단계
- 4단계: 프로젝트 골격 만들기 (Next.js 새 구조, Supabase 연결, 위 스키마를 SQL 마이그레이션 파일로) + 데이터 이전 스크립트
- 준비물: Supabase 프로젝트 생성 (무료 플랜으로 충분) — 4단계에서 안내
