# YUBLORE 리뉴얼 — 2단계: 전체 사이트 구조 및 메뉴 설계

- 작성일: 2026-12-14
- 전제: 1단계 결론(Next.js App Router + Supabase)
- 원칙: 현재 사이트의 메뉴·화면 구성(HOME / WORLD / CHARACTER / GALLERY + 공지·업데이트)은 유지하고, **모든 화면에 고유 주소**를 부여한다.

## 1. 영역 구분

| 영역 | 주소 | 대상 | 설명 |
|---|---|---|---|
| 공개 영역 | `/` 이하 | 누구나 | 캐릭터·세계관·갤러리 열람. 비공개 데이터는 절대 내려가지 않음 |
| 관리자 영역 | `/admin` 이하 | 로그인한 관리자 1명 | 모든 콘텐츠 작성·수정, 비공개 자료(프롬프트 등) 관리 |
| 시스템 | `/login`, `/api/*` | — | 로그인, 이미지 업로드·재검증 등 |

## 2. 공개 영역 메뉴 (상단 내비게이션)

```
ATELIER NOCTURNE   HOME   CHARACTER   WORLD   RELATION   PAIR   GALLERY   ARCHIVE   [☾ 테마] [⌕ 검색] [♪ BGM]
```

- 모바일: 햄버거 메뉴 + 하단 고정 탭(HOME / WORLD / CHARACTER / GALLERY) 검토
- BGM 플레이어는 지금처럼 공통 레이아웃에 두되 페이지를 옮겨도 끊기지 않게 유지

## 3. 공개 페이지 목록 (사이트맵)

| 주소 | 페이지 | 주요 내용 | 현재 화면 대응 |
|---|---|---|---|
| `/` | 홈 | 배너, 타이틀, 소개, 공지 요약, 최근 업데이트, 대표 캐릭터, SNS·BGM | `home` |
| `/worlds` | 세계관 목록 | 세계관 카드(이미지·요약) | `worlds` |
| `/worlds/[slug]` | 세계관 상세 | 설명, 시대·조직·지역·종족·능력 체계·용어 탭, 소속 캐릭터 목록 | `world` |
| `/characters` | 캐릭터 목록 | 카드 그리드, 세계관·등급·키워드 필터, 검색 | `characters` |
| `/characters/[slug]` | 캐릭터 상세 | 프로필 / 외형 / 성격 / 능력 / 스토리 / 타임라인 / 관계 / 갤러리 탭 | `character` |
| `/relation` | 관계도 | 캐릭터 관계를 그래프로 시각화, 세계관 필터, 노드 클릭 시 캐릭터 상세로 이동 | (신규) |
| `/pairs`, `/pairs/[slug]` | 페어 | 페어 목록, 페어별 테마 컬러·대표 이미지·서사 | (신규) |
| `/archive` | 아카이브 | 과거 설정, 리메이크 기록, 문서 변경 이력 | (신규) |
| `/gallery` | 통합 갤러리 | 캐릭터·종류(일러스트·SD 등) 필터, 라이트박스 | `gallery` |
| `/notice` | 공지·업데이트 | 공지 + 변경 기록 목록 | `updates` |
| `/notice/[id]` | 공지 상세 | 본문 | (신규) |
| `/search?q=` | 검색 결과 | 캐릭터·세계관·용어 통합 검색 | (신규) |

### 세부 규칙
- `slug`는 영문 소문자(예: `/characters/im-bona`). 기존 id(`seo-yoon`)는 이전 시 `slug`로 옮기고 변경 가능하게 한다.
- 캐릭터 상세의 탭은 `?tab=ability`처럼 주소에 반영해 특정 탭을 바로 공유할 수 있게 한다.
- 캐릭터·세계관별로 **공개 / 비공개(초안)** 상태를 두어, 초안은 관리자만 미리보기.
- 각 상세 페이지는 제목·대표 이미지로 공유 미리보기(OG 이미지)를 만든다.

## 4. 관리자 영역 메뉴

```
/admin
├─ 대시보드          최근 수정, 초안 목록, 빠른 추가 버튼
├─ 캐릭터            목록 / 새로 만들기 / 편집(/admin/characters/[id])
│   └─ 편집 탭: 기본정보 · 프로필 · 외형 · 성격 · 능력 · 스토리 · 타임라인 · 관계 · 갤러리 · 🔒비공개 자료
├─ 세계관            목록 / 새로 만들기 / 편집
├─ 갤러리·미디어     이미지 업로드, 일괄 관리 (Storage)
├─ 공지·업데이트     작성 / 수정 / 고정
├─ 🔒 프롬프트 보관함 캐릭터별 프롬프트·네거티브·모델·시드 등 (공개 화면에 절대 노출 안 됨)
└─ 사이트 설정        홈 배너·문구, 로고, BGM, SNS 링크, 푸터 색상
```

- 모바일에서도 편집 가능하도록 폼은 한 열 배치, 이미지는 휴대폰 사진 바로 업로드.
- 저장 시 해당 공개 페이지만 즉시 갱신(재검증) — 커밋·재배포 불필요.

## 5. 데이터 흐름 요약

```
관리자(/admin) ──로그인──▶ Supabase Auth
      │ 저장
      ▼
Supabase DB (RLS) ──공개 행만──▶ 공개 페이지(서버 렌더링, 캐시)
Supabase Storage  ──이미지 URL──▶ 공개 페이지
🔒 비공개 테이블  ──관리자만──▶ /admin
```

## 6. 현재 사이트에서 바뀌는 점

| 항목 | 현재 | 리뉴얼 후 |
|---|---|---|
| 주소 | 항상 `/` | 페이지마다 고유 주소 |
| 첫 로딩 | 17.5MB 전체 | 보는 페이지의 데이터만 |
| 편집 | localhost PC에서만 | 어디서든 로그인 후 |
| 반영 | 내보내기→커밋→배포 | 저장 즉시 |
| 비공개 자료 | 공개 JSON에 섞임 | 별도 테이블, 관리자만 |
| 검색 | 없음 | 통합 검색 |

## 7. 결정 사항 (2026-12-14 확정)

1. 아이덴티티(디자인 기획서 기준): 도메인 **YUBLORE**, 사이트 타이틀 **ATELIER NOCTURNE**, 오너 **Ublanc**, 서브 타이틀 *Original Character Encyclopedia*, 메인 문구 "문장과 문장 사이 피어난 파편" — 현재 운영 데이터의 `PERSONA INDEX` 표기는 리뉴얼 시 교체
2. 메뉴 표기: **영문 유지**
3. NOTICE: **상단 메뉴 미노출**. 홈 공지 박스 + 최근 업데이트 3개, 전체 목록(`/notice`)은 홈 '더보기'와 푸터 링크로 진입
4. 관계도 페이지: **추가** (`/relation`, 상단 메뉴 RELATION)
5. 기획서로 추가된 메뉴: **PAIR**(`/pairs`, `/pairs/[slug]` — 페어별 독립 테마), **ARCHIVE**(`/archive` — 과거 설정·리메이크·변경 이력)
6. 캐릭터 고유번호 `OC-001` 형식, 캐릭터별 AU·파생 설정 전환, 문서 수정일 표시

> 세부 디자인 방향은 `00-design-brief.md` 참고

### (참고) 처음 제시한 질문
1. 사이트 이름: 현재 코드의 `ATELIER NOCTURNE` 대신 **YUBLORE**로 통일할지
2. 메뉴 표기: 영문(HOME/WORLD…) 유지 vs 한글 병기
3. NOTICE를 상단 메뉴에 노출할지(현재는 메뉴에 없음)
4. 캐릭터 **관계도**(그래프 시각화) 페이지를 추가할지 — 캐릭터가 늘면 유용

## 8. 디자인 진행 원칙
- 화면 디자인을 확정하기 전에 **시안 3~5개**를 먼저 보여주고 선택받는다.
- 1차 시안 4종(A Nocturne / B Dossier / C Spectrum / D Editorial): `docs/renewal/designs/persona-index-drafts.html`
- 3차(기획서 반영) 프로토타입: `designs/a-encyclopedia.html`(A 백과사전), `designs/b-dex.html`(B 수집형 도감), `designs/c-archive.html`(C 감성 홈+아카이브)
- 4차 조합 시안: `designs/d-deepdive.html`(D Deep Dive), `designs/e-atlas.html`(E Celestial Atlas), `designs/f-editorial.html`(F Crystal Editorial)
- 5차(참고 사이트 반영, Deep Dive 기반): `designs/g-deepdive2.html`(G), `designs/h-starrail.html`(H Star Rail), `designs/i-nightindex.html`(I Night Index)
- 6차(수심 + 별 레일 + 오너 감성): `designs/j-fragments.html`(J Fragments), `designs/k-index.html`(K Index of Fragments)
- 7차(도감·백과사전·아카이브 강화, 실제 OC 목록 241개 반영): `designs/l-dex.html`(L Fragments Dex), `designs/m-encyclopedia.html`(M Fragments Encyclopedia)
- 8차(타일 도감 + ㄱ~ㅎ/A~Z 색인 + 별·고래·눈·비눗방울): `designs/n-dream.html`(N Fragments Dex Dream) — 로고·캘리그라피 타이틀 교체 자리 포함
- 전체 시안 모음: `designs/atelier-nocturne-drafts.html`
- 2차 시안 4종(E HUD / F Scrapbook / G Gothic / H Card Index): `docs/renewal/designs/persona-index-drafts-2.html`

## 9. 다음 단계
- 3단계: DB 스키마 및 RLS(공개/비공개 권한) 설계

## 10. 확정 방향 (N안 기준, 2026-12-14)
- 디자인 기준 시안: **N안 Fragments Dex · Dream** (`designs/n-dream.html`)
- 사이트 목적: **오너의 정리용 자캐 백과사전**이 우선 — 관리자 편의 기능(일괄 이름 등록, 한 줄 설명 빠른 편집, 빠른 검색)을 먼저 구현
- 테마: 상단 해·달 버튼으로 다크(오로라·심해) / 라이트(흰 구름 하늘·구름바다) 전환
- CHARACTER: 타일 도감 기본 + 색인 보기(OWNER 고정 → ㄱ~ㅎ → A~Z)
- 오너캐 **유키 = OC-000**, 모든 정렬·목록에서 맨 앞 고정
- 오늘의 페어: 제외
- 바닥 고래: **오늘의 운세** (날짜별 고정 — 오늘의 OC, 행운의 색·모티브·키워드, 오늘의 한마디; 문장 목록은 관리자 편집)
- PLAY(`/play`): **OC 생성기** — 방문자는 뽑기만, 아이디어 서랍 저장·OC 등록은 오너 전용
- 미니게임·가챠: 하지 않음
- 로고·타이틀 캘리그라피: 커미션 이미지로 교체할 자리 확보 (타이틀 권장 비율 약 4:1, 투명 배경)
