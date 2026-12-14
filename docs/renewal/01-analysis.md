# YUBLORE 리뉴얼 — 1단계: 현재 저장소 분석

- 작성일: 2026-12-14
- 대상: `main` 브랜치 (운영 중, Vercel 배포)
- 작업 브랜치: `renewal` (운영 사이트에 영향 없음)

## 1. 한눈에 보기

| 항목 | 현재 상태 |
|---|---|
| 프레임워크 | Next.js 16.2 / React 19.2, Tailwind 4 |
| 화면 구조 | `app/page.tsx` 한 파일(약 670줄)에 모든 화면을 상태값으로 전환 |
| 주소(URL) 라우팅 | 없음 — 캐릭터·세계관마다 고유 주소가 없어 공유·검색 노출 불가 |
| 데이터베이스 | 없음 — `db/schema.ts`는 비어 있음 |
| 공개 데이터 | `public/archive-data.json` 하나 (약 17.5MB) |
| 이미지 | JSON 안에 base64 문자열로 내장 (배너·썸네일·프로필·갤러리 각 2~3MB) |
| 관리자 편집 | `localhost`에서만 편집 UI 노출, 인증 없음 |
| 편집 데이터 저장 | 브라우저 IndexedDB(`atelier-nocturne`) → JSON 내보내기 → 수동 커밋 |
| 배포 | Vercel (`next build`) |

현재 콘텐츠: 캐릭터 1명(`seo-yoon`), 세계관 1개, 홈 설정 1세트, BGM 1곡.

## 2. 데이터 구조 (`archive-data.json`)

```
version, exportedAt
home        로고·타이틀·배너·공지·BGM·SNS 링크(4)·푸터 색상 등 31개 필드
worlds[]    id, name, image, summary, description,
            details{시대와 배경, 조직, 지역, 종족, 능력 체계, 주요 용어}
characters[] id, name, englishName, codename, world, type, accentColor,
            thumbnail, profileImage, tagline, quote, keywords[],
            basicProfile{}, appearance{}, personality{}, ability{}, story{},
            timeline[], relationships[], gallery[{url,type,date}],
            (편집기에서 추가 가능) prompts[]
```

- 프로필 항목이 한글 키의 자유 객체(`{"본명": "..."}`)라 형식 검증·정렬·검색이 어렵다.
- 캐릭터 ↔ 세계관 연결이 id가 아닌 이름 문자열(`world: "NEW WORLD"`)로 되어 있다.

## 3. 문제점

### 3-1. 보안·비공개
- **비공개 데이터 노출**: 편집기의 `PROMPT LIBRARY`(프롬프트, 네거티브, 모델, 시드 등)는 캐릭터 객체에 함께 저장되므로, 내보내면 공개 JSON에 그대로 포함된다. 공개/비공개를 나눌 수단이 없다.
- **인증 없음**: 편집 권한을 `hostname === "localhost"` 여부로만 판단한다.

### 3-2. 성능
- 첫 화면에서 17.5MB JSON을 통째로 내려받는다(`cache: "no-store"`라 캐시도 안 됨). 모바일에서 특히 느리다.
- base64 이미지는 원본보다 약 33% 크고, CDN 캐시·리사이즈·지연 로딩을 쓸 수 없다.
- 캐릭터가 늘수록 파일이 선형으로 커진다 → 확장 불가.

### 3-3. 운영 흐름
- 편집 데이터가 특정 PC의 브라우저 IndexedDB에만 있어 기기 변경·캐시 삭제 시 유실 위험.
- 내보내기 → 파일 교체 → 커밋 → 배포의 수동 단계가 많다. 모바일에서 편집 불가.

### 3-4. 코드 구조
- 단일 파일 컴포넌트에 화면·편집기·저장 로직이 섞여 유지보수가 어렵다.
- 템플릿 잔재가 많다: `drizzle/`, `db/`, `examples/d1`, `worker/`, `build/sites-vite-plugin.ts`, `vite.config.ts`, `wrangler`, `vinext`, `@cloudflare/vite-plugin`, `.openai/`, `app/chatgpt-auth.ts`, `cloudflare-workers.d.ts`. 실제 배포(Vercel)에는 쓰이지 않는다.
- `next.config.ts`에서 `typescript.ignoreBuildErrors: true` — 타입 오류가 숨겨져 있다.
- `app/data/*.ts`(정적 데이터)와 README 설명이 현재 JSON 방식과 맞지 않는다.
- `package-lock.json`과 `pnpm-lock.yaml`이 함께 있다.

## 4. 결론 및 권장 방향

**같은 저장소의 `renewal` 브랜치에서 Next.js + Supabase로 새로 작성**한다.

| 영역 | 선택 | 이유 |
|---|---|---|
| 프론트 | Next.js (App Router), 주소별 페이지 | `/characters/[id]`, `/worlds/[id]` 등 공유·SEO 가능, 서버 렌더링 |
| DB | Supabase Postgres | 캐릭터·세계관·관계·타임라인을 테이블로 정규화 |
| 인증 | Supabase Auth | 관리자만 로그인 → 어디서든(모바일 포함) 편집 |
| 이미지 | Supabase Storage | base64 제거, CDN·리사이즈 |
| 비공개 | RLS(행 단위 보안) | 프롬프트 등은 비공개 테이블로 분리, 관리자만 읽기 |
| 배포 | 기존 Vercel 유지 | `renewal` 브랜치는 프리뷰 배포로 확인 후 main 병합 |

### 데이터 이전
`archive-data.json`을 읽어 다음을 수행하는 이전 스크립트를 작성한다.
1. base64 이미지를 파일로 풀어 Storage에 업로드하고 URL로 치환
2. home / worlds / characters / timeline / relationships / gallery 를 각 테이블에 삽입
3. `prompts` 등 비공개 필드는 비공개 테이블로 분리
4. 캐릭터의 `world` 이름을 세계관 id로 연결

### 정리 대상(새 코드에서 제외)
Drizzle·D1·vinext·wrangler·Cloudflare 관련 파일과 의존성, `ignoreBuildErrors`, 중복 lock 파일.

## 5. 다음 단계
- **2단계**: 전체 사이트 구조 및 메뉴 설계 (페이지 목록, URL, 공개/관리자 영역)
- 3단계: DB 스키마·RLS 설계
- 4단계: 프로젝트 골격 + 이전 스크립트
