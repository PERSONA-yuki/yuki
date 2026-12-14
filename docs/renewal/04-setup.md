# 4단계: 새 사이트 뼈대 + Supabase 연결 방법

`renewal` 브랜치의 새 사이트(Next.js 16 + Supabase)를 실제 데이터와 연결하는 순서입니다.
Supabase를 연결하지 않아도 사이트는 **데모 데이터**(data/seed)로 화면이 나옵니다.

## 지금 들어 있는 것

| 경로 | 내용 |
|---|---|
| `/` | 대문: 배너, 타이틀 교체 자리, 소개·공지, 인명록 현황, 오늘의 캐릭터, 최근 기록, 고래 = 오늘의 운세 |
| `/characters` | 인명록: 타일 도감 / 색인(OWNER → ㄱ~ㅎ → A~Z), 검색(이름·별칭·번호·초성), OC/커뮤 탭, 정렬, 문서화만 |
| `/characters/oc-001` | 캐릭터 문서: 도감 띠, 이전/다음, 빈 항목 숨김, AU 한 줄, 관계, 갤러리, 문서 정보·변경 이력 |
| `/play` | 놀이터: OC 생성기(줄 고정·다시 뽑기, 저장은 오너 전용) |
| `/login`, `/admin` | 관리자 로그인(이메일 링크) · 이름 일괄 등록 · 한 줄 설명 빠른 수정 |
| `/worlds` 등 | 자리만 있음 (다음 단계) |
| `supabase/migrations/…_init.sql` | DB 스키마 + RLS + Storage |
| `scripts/import-names.mjs` | `data/seed/names.txt`(인명록 242명) 등록 |
| `scripts/migrate-legacy.mjs` | 기존 `archive-data.json` 이전 (이미지 → Storage, 프롬프트 → 비공개 테이블) |

기존 사이트 템플릿 잔재(Drizzle, D1, vinext, wrangler, worker 등)는 이 브랜치에서 지웠습니다. 운영 중인 `main`은 그대로입니다.
17.5MB `archive-data.json`은 더 이상 공개 폴더(`public/`)에 두지 않고 `data/legacy/`로 옮겼습니다.

## 연결 순서 (오너가 할 일)

1. **Supabase 가입·프로젝트 생성** — supabase.com → New project (무료 플랜, 지역은 Northeast Asia (Seoul) 권장)
2. **DB 만들기** — 프로젝트의 SQL Editor에 `supabase/migrations/20261214000000_init.sql` 내용을 붙여 넣고 Run
3. **관리자 계정** — Authentication → Users → Add user(본인 이메일) 후, SQL Editor에서:
   ```sql
   insert into admins (user_id) select id from auth.users where email = '본인 이메일';
   ```
4. **로그인 주소 허용** — Authentication → URL Configuration → Redirect URLs에 `https://yublore.com/auth/callback`, Vercel 미리보기 주소의 `/auth/callback` 추가
5. **키 3개 전달** — Project Settings → API의 `Project URL`, `anon public` 키, `service_role` 키
   - URL과 anon 키는 Vercel 환경 변수(`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`)에 넣습니다.
   - service_role 키는 데이터 이전에만 쓰고 Vercel에는 넣지 않습니다. 채팅에 붙여 넣지 말고 안전한 입력창으로 전달해 주세요.

## 데이터 이전 (키를 받은 뒤 진행)

```bash
cp .env.example .env.local   # 값 채우기
npm install
npm run import:names         # 인명록 242명 (유키 OC-000, 임보나 OC-001 …)
npm run migrate:legacy       # 기존 사이트 설정·세계관·임보나 문서·이미지 이전
npm run dev
```

## 정해 둔 규칙
- 번호: 유키 `OC-000`(오너캐, 항상 맨 앞) → `OC-001` 임보나 → 목록 순서대로 `OC-002…` / 커뮤 `CM-001…` (관리자에서 수정 가능)
- 주소: `/characters/oc-001` 처럼 번호 기반 (이름이 바뀌어도 링크 유지)
- 완전히 같은 이름이 두 번 적힌 줄(차이든, 이 솔, 유 안, 강유리)은 한 번만 등록
- 오너 OC가 아닌 인물(예: 우준희)은 캐릭터로 등록하지 않고 관계 한 줄로만 기록

## 다음 단계
- 5단계: N안 디자인 본격 적용(오로라·심해/구름 하늘 배경, 비눗방울, 고래, 마스코트, 수심 별 레일)
- 6단계: 관리자 화면 확장(캐릭터 문서 편집, 이미지 업로드, 운세·생성기 단어 편집, 아이디어 서랍)
- 7단계: WORLD · RELATION · GALLERY · ARCHIVE 페이지
