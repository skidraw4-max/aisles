# Plan: B-first 서비스 개선 (P0 신뢰 + 홈/히어로 뉴스 중심)

**Status:** Phase A+B 구현 완료 (2026-12-16). 배포·실기기 헤더 확인은 후속.  
**근거 문서:** `aisleshub-improvement-proposal.pdf` (2026-12-16)  
**정체성 결정:** **B-first** — 홈·히어로·활성도 주력 = AI 뉴스(LOUNGE). 레시피(LAB+GALLERY)는 조건부 승격.  
**이번 스프린트 범위:** PDF (b) = **P0 전부 + 홈/히어로 뉴스 재배치**. 메뉴 10→6 축소·카드 복사수·검색 고도화·P2/P3는 **제외**.  
**유지:** Launch 배너(`LaunchFeedSlider` / `fetchHomeLaunchBannerPosts` / admin launch-banners) **현재 상태 유지**.  
**펄스:** “최근 24시간” 문구·집계를 **뉴스(LOUNGE) 기준**으로 맞춤.

## 한 줄 목표
방문자가 5초 안에 “해외 AI 뉴스를 한국어로 빠르게 읽는 곳”으로 이해하고, P0 버그로 신뢰를 잃지 않게 한다. 레시피는 승격 조건 충족 전까지만 2순위 노출.

## 레시피 승격 조건 (문서화만, 이번 스프린트 코드 자동화 선택)
- 최근 30일 `AI_LAB` + `GALLERY` 신규 글 ≥ 10건
- 그중 **운영자 외 작성자 포함** (`User.role !== ADMIN` 또는 합의된 운영자 userId 목록 제외)
- 충족 시: 홈 상단·메뉴 강조로 레시피 승격하는 **후속 스프린트**에서 처리. 이번엔 조건·측정 헬퍼/운영 문서만 가능(구현은 승인 시 선택).

## Phase A — P0 신뢰 복구 (TDD 먼저)

### A1. LAB 등 인기순·댓글순 빈 목록
- **원인 가설(코드):** `FEED_SORT_WINDOW_DAYS=7` → 복도에 7일 내 글이 없으면 빈 상태.
- **수정:** 카테고리 필터 시 윈도우 완화 또는 “창 안 0건이면 latest로 폴백 + 안내”, 진짜 0건일 때만 Empty.
- 파일: `feed-sort.ts`, `home-feed.ts`, `HomeFeedSortToggle`/`HomeAllFeed` 빈 상태 카피, 테스트 `feed-sort.test.ts` 확장.
- **완료:** 모든 복도·정렬에서 글이 있으면 목록 반환.

### A2. 히어로 슬라이드 문구 겹침
- `HomeHeroCarousel` + `.heroCarouselSlide` 전환: 비활성 슬라이드 완전 비가시/언마운트 또는 opacity·pointer-events 정리.
- **완료:** 전환 중 두 문구 겹침 재현 불가(수동 + 가능하면 CSS/상태 테스트).

### A3. 검게 비어 보이는 이미지
- `MediaThumb`에 로드 실패 폴백(플레이스홀더) 추가. `PostThumbnail` 패턴 재사용.
- 갤러리·게임 썸네일 경로 우선.
- **완료:** 실패 시 검은 박스 0(플레이스홀더).

### A4. 가입 동의·비밀번호 규칙
- `AuthModal` Join: 약관·개인정보 동의 체크(필수), 비밀번호 규칙 문구를 입력 전 표시.
- `api/auth/signup`: 서버에서도 동의 플래그 검증(클라이언트만 금지).
- **완료:** 미동의 제출 불가(UI+API), 규칙 사전 노출.

### A5. 마크다운 기호 노출
- 목록·검색 스니펫·상세에서 `##`/`**` raw 노출 제거.
- 선택: (1) 뉴스 formatter가 MD 대신 HTML/plain 구조화 (2) `PostRichContent`에 제한적 MD(헤딩·볼드) 렌더 (3) 리스트용 stripMarkdown.
- 범위: 목록·검색·상세 기호 0건. 과도한 풀 MD 엔진 도입은 비권장 — 최소 렌더/스트립.
- 파일: `PostRichContent.tsx`, geeknews/mit/aibreakfast formatters, 검색 결과 렌더.

### A6. 헤더 가로 스크롤바
- `SiteHeader.module.css` `.navQuasi` 등: 1920·1440·1280에서 1단, Join/Login이 검색 아래로 밀리지 않게.
- **완료:** 해당 폭에서 가로 스크롤바 없음(수동 확인 체크리스트).

### A7. 메타·명칭·오타
- LOUNGE 표기·SEO·eyebrow를 **AI 뉴스**로 통일(URL 슬러그 `LOUNGE` 유지 가능, 표시명·메타만).
- LAB 필터 시 eyebrow가 ‘AI NEWS’로 잘못 나오는 경로 수정(`home.hero.eyebrow_filtered` / 카테고리별 키).
- 알려진 오타(‘바탄화면용’, ‘찾기등을’) 수정.
- **완료:** 섹션 표시명·메타·eyebrow 일치.

### A8. 빈 광고 박스
- `AdBanner`: 슬롯 미충전/실패 시 영역 collapse(또는 자체 프로모션). Launch 배너와 무관.
- **완료:** 빈 ‘광고’ 박스 미노출. **LaunchFeedSlider는 손대지 않음.**

## Phase B — 홈/히어로 뉴스 중심 (P0 이후 또는 병행 가능하나 히어로 카피는 B)

### B1. 히어로 가치 제안 (B안)
- 미필터 홈 히어로 카피(ui-config): 뉴스 중심 한 문장 + CTA(뉴스 둘러보기 / 검색).
- 앱 설치·운세·레시피 슬라이드 무게 축소: **정적 1장 또는 뉴스 우선 1~2장**.  
  - **Launch 배너(피드 하단 featured)는 유지.**  
  - 히어로 안 `AppLaunchBanner` 슬라이드는 “얇게 유지 or 하단 이동” — 기본안: **히어로에서 제거하지 말고 비중만 축소**(슬라이드 순서 뒤로 / 자동재생 주기 조정). 완전 제거는 별도 승인.
- Fortune/Prompt 히어로 슬라이드: 제거 또는 뒤로.

### B2. 홈 펄스·프롬프트 뉴스 정렬
- `getHomePulse`: 집계를 **LOUNGE(AI 뉴스) 중심**으로 (글 수 = LOUNGE 24h, 댓글도 LOUNGE 글에 달린 것만 또는 문구를 “AI 뉴스”로 명시).
- `homePulseSummary` 문구: 예) `최근 24시간 · AI 뉴스 N건 · 댓글 M개` — 0이면 숨김 유지.
- `home.prompt.*` / `HomePromptCard`: 뉴스·트렌드 맥락 카피로 조정(LOUNGE 글쓰기 진입 유지 가능).
- 테스트: `home-pulse-format.test.ts` 갱신.

### B3. 홈 섹션 우선순위 (최소 개입)
- 이번 스프린트는 **전면 재배열(용도 타일 등)까지 가지 않음**.  
- 할 일: 히어로·펄스·카피가 뉴스를 말하고, 레시피/갤러리/운세 블록이 히어로와 **같은 무게로 경쟁하지 않게** 노출 순서·카피만 조정.
- Launch 배너 블록: **변경 없음**.

## Out of scope (이번 스프린트)
- 메뉴 10→6, BUILD/LAUNCH 탭 통합, 카드 내 복사 버튼·복사 수 DB, 검색 필터/하이라이트/중복 묶기
- 소셜 로그인, 게임 게스트 플레이, MBTI 필터, 개인화
- Jury 제품, 모바일 실기기·스크린리더 전수(체크리스트만)
- Launch 배너 로직·admin·슬라이더 변경

## 테스트 전략 (TDD)
1. 실패하는 테스트 먼저 → 구현 → 초록.
2. 순수 함수 우선: feed-sort 폴백, stripMarkdown/요약, pulse LOUNGE 필터, signup consent 검증 헬퍼, recipe-promotion 조건 헬퍼(넣을 경우).
3. 컴포넌트/CSS(헤더·캐러셀·광고 collapse)는 가능하면 단위 + 수동 체크리스트.

## 보안·성능 리뷰 항목 (완료 시 보고)
- signup: 동의·비밀번호는 서버 필수. 클라이언트만 막지 않음.
- markdown: XSS — 허용 태그/이스케이프 화이트리스트.
- feed-sort 폴백: 쿼리 폭주 방지(윈도우·limit 상한 유지).
- AdBanner collapse: CLS 최소화(예약 높이 → 실패 시 제거 타이밍 명시).
- pulse LOUNGE 필터: 기존 `unstable_cache` 태그 유지, 키 버전 bump.

## Done when
- [ ] P0 A1–A8 완료 기준 충족
- [ ] 홈 히어로·펄스가 뉴스 주력을 말함
- [ ] Launch 배너 동작·노출 위치 기존과 동일
- [ ] 관련 테스트 통과, 보안·성능 리뷰 보고
- [ ] (선택) 레시피 승격 조건 헬퍼/문서

## 승인 요청
위 Phase A → B 순으로 진행할까요? 수정·제외할 P0 항목이 있으면 알려주세요. **승인 전까지 코드 변경 없음.**

---

---

# Plan: 홈 "멈춰있는 느낌" 개선 (활기 신호·정렬·참여·공급·캐시)

**Status:** Phase 1 done (relative-time, home-pulse, 댓글 시 홈 캐시 무효화, 카드·행 NEW/댓글 수). Tests 31 pass, `tsc --noEmit` clean. Phase 2–4 awaiting go-ahead. 범위: 홈(`/`, `/?category=*`). 원인: 콘텐츠 부족 + 정적 UI 둘 다. 사용자 상황: 방문자는 있으나 작성·댓글이 적음.

## 진단 (코드 근거)
- `src/app/(root)/page.tsx`: `revalidate = 60`, `getHomePageQueries`는 `unstable_cache` 60초 + 태그 `home-page`.
- `src/lib/home-feed.ts` `fetchFeedPosts`: `isFeatured:false`, `orderBy createdAt desc` 단일 정렬. 인기·댓글순 없음.
- `src/components/HomeAllFeed.tsx`: 카드는 절대 날짜(`formatDate`)만, 게시판 행은 `[댓글수]`+조회수만. 좋아요·상대시간·NEW 없음.
- 댓글 작성/삭제(`api/posts/[id]/comments/**`)는 `post-comments`·`post-${id}` 태그만 무효화 → 홈 캐시(`home-page`)는 최대 60초+ 지연, 댓글 수 즉시 반영 안 됨. 글 작성 쪽은 `revalidatePostCaches`로 홈 태그 무효화됨.
- 주간 섹션(Fortune·LAUNCH 주간 TOP·BUILD 인기)은 주 단위라 주중 변화 적음.

## Phase 1 — 활기 신호 + 캐시 (A, E)
1. `src/lib/relative-time.ts`: `formatRelativeKo(iso, now)` ("방금", "N분 전", "N시간 전", "N일 전", 7일 초과는 기존 날짜), `isNewPost(iso, now, hours=24)`. 순수 함수 + 테스트.
2. `HomeAllFeed.tsx`: 카드·게시판 행에 상대시간, `NEW` 배지, 카드에 댓글 수(💬) 추가. 게시판 행은 기존 `[댓글수]` 유지.
3. `src/lib/home-pulse.ts` + 홈 상단 얇은 띠 `HomePulseStrip`: 최근 24시간 신규 글 수·댓글 수 요약 (`unstable_cache` 60초, 태그 `home-page`). 0이면 숨김.
4. 캐시: 댓글 POST/DELETE 시 `revalidateTag('home-page')`, `home-page-all` 등 홈 태그도 함께 무효화 (`post-revalidate.ts`에 `revalidateHomeCaches()` 분리 후 재사용). 홈 `revalidate` 60 유지.

## Phase 2 — 정렬·발견 (B)
5. `fetchFeedPosts`에 `sort: 'latest' | 'popular' | 'comments'` 옵션. `popular` = 최근 48h 가중점수(조회·좋아요×3·댓글×5, 단순 SQL/Prisma raw 또는 후보 N건 후 앱 정렬). 기본은 `latest` 유지.
6. `/api/feed`에 `sort` 쿼리 파라미터(허용값 화이트리스트) 추가, 캐시 키에 sort 포함.
7. 홈 피드 상단 정렬 토글(최신/인기/댓글순) — URL `?sort=` 동기화, 기본 최신.
8. "지금 뜨는 글" 섹션(최근 24~48h 점수 상위 5): 전체 탭에서만 노출, 데이터 부족 시 숨김.

## Phase 3 — 참여 유도 (C)
9. 빈/적은 복도 카드: "이번 주 질문" 고정 카드(ui-config 키 `home.prompt.*`로 운영 수정 가능).
10. LOUNGE 탭에 빠른 글쓰기 진입 버튼(로그인 시 `/upload?category=LOUNGE`, 비로그인 시 로그인 유도). 인라인 에디터는 이번 범위 아님.
11. 재방문 신호: 내 글에 새 댓글이 있으면 헤더/프로필 배지 — **별도 설계 필요**(알림 모델 없음 시 Phase 3 후속으로 분리, 이번에는 제외 가능).

## Phase 4 — 콘텐츠 공급 (D, 운영)
12. 주 1~2회 고정 시리즈(AI 뉴스 요약·주간 질문) 자동 게시 스케줄 설계: 기존 `ai-fortune`/`geeknews` 파이프라인 재사용 가능한지 확인 후 별도 계획서로 분리.
13. `featuredOnHome` 교체 운영 루틴 문서화(`docs/`)만 포함 — 코드 변경 없음.

## 테스트 (TDD, Phase별 먼저 작성)
- `relative-time.test.ts`: 경계값(59초/1분/59분/23h/24h/7일), 미래 시각, 잘못된 ISO.
- `home-pulse.test.ts`: 0건이면 숨김, 집계 매핑.
- `post-revalidate.test.ts`: 댓글 변경 시 홈 태그 목록 포함.
- `home-feed-sort.test.ts`(Phase 2): sort 화이트리스트, 알 수 없는 값 → latest, 점수 정렬 순서.

## 보안·성능 점검 항목
- sort·skip·limit 쿼리 검증/상한(기존 `/api/feed` 패턴 유지), raw SQL 사용 시 파라미터 바인딩만.
- 홈 쿼리 추가분은 `unstable_cache` + 인덱스 확인(`Post.createdAt`, 댓글 `postId, createdAt`). N+1 금지.
- 캐시 무효화 폭주 방지: 태그 단위 무효화만, 경로 전체 revalidate는 기존 수준 유지.
- 클라이언트 번들: 상대시간은 `Intl` 미사용 순수 함수, 추가 라이브러리 없음.

## Out of scope
- 알림 시스템 신규 도입, 인라인 작성 에디터, 추천 알고리즘 고도화, 광고 배치 변경, Jury 제품 영역.

## Done when
- Phase 1: 홈 카드·행에 상대시간·NEW·댓글 수 표시, 댓글 작성 후 홈 목록 수치가 60초 대기 없이 갱신, 테스트 통과.
- Phase 2: 정렬 토글 동작, 기본 최신 동일, 잘못된 sort는 안전하게 무시.
- 각 Phase 끝에 보안·성능 리뷰 보고.

---

# Plan: Legal contact email → help@aisleshub.com

**Status:** Done — default contact `help@aisleshub.com`, `LEGAL_LAST_REVISED` `2026년 12월 11일`. Tests pass. Vercel env `NEXT_PUBLIC_LEGAL_CONTACT_EMAIL` not set (code default applies).

## Goal
푸터·약관(법적/문의 화면) 연락처를 `help@aisleshub.com`으로 통일하고, 법적 개정일을 오늘(`2026년 12월 11일`)로 갱신한다.

## Context
- 단일 소스: `src/lib/legal-site.ts` → `getLegalContactEmail()` (기본값 현재 `skidraw4@gmail.com`)
- 소비처: `SiteFooter`, `/legal/privacy`, `/legal/child-safety`, `/support`, 콘텐츠·CSAE 신고 mailto
- `/legal/terms`에는 이메일 하드코딩 없음. `LEGAL_LAST_REVISED`만 표시 → 개정일 변경으로 약관 반영
- `NEXT_PUBLIC_LEGAL_CONTACT_EMAIL`이 설정돼 있으면 env가 기본값보다 우선

## Assumptions (미응답 항목)
1. **범위 A**: `getLegalContactEmail` 기본값 변경 → 푸터·법적·문의·신고 경로 전부 동일 주소
2. **코드 기본값 변경** + 배포 시 env가 있으면 `help@aisleshub.com`으로 맞춤(있으면)

## Implementation
1. **TDD**: `src/lib/legal-site.test.ts` 추가  
   - env 미설정 시 `getLegalContactEmail()` === `help@aisleshub.com`  
   - `LEGAL_LAST_REVISED` === `2026년 12월 11일`
2. **코드**: `legal-site.ts`  
   - fallback: `help@aisleshub.com`  
   - `LEGAL_LAST_REVISED = '2026년 12월 11일'`
3. **배포 확인**: Vercel `NEXT_PUBLIC_LEGAL_CONTACT_EMAIL` 존재 여부 확인 후, 있으면 `help@aisleshub.com`으로 업데이트(승인 후)

## Out of scope
- GitHub/X 소셜 핸들(`skidraw4`) 변경
- 시행일(`2026년 4월 10일` 등) 문구 변경 — “본 개정 반영 / 최종 수정일”만 `LEGAL_LAST_REVISED`로 갱신

## Done when
- 테스트 통과
- 푸터·privacy·support mailto가 `help@aisleshub.com`
- 약관/개인정보/아동안전/support 최종 수정일이 `2026년 12월 11일`

---

# Plan: 랜딩 히어로 이미지 교체

**Status:** 사용자가 이미지와 진행·배포를 요청해 승인된 것으로 본다. 푸시는 하지 않고, 배포만 한다.

1. 이미지: 사용자가 만든 다섯 위원 원탁 사진(1024x576)을 public/jury/landing/hero-ai-committee.jpg로 둔다. 오른쪽 아래에 있던 생성 도구 표시(반짝이 모양)는 같은 옷감 조각으로 덮어 지운다. 옛 hero-robot-committee.jpg는 결과 리포트 화면이 쓰므로 그대로 둔다.
2. 랜딩 히어로: <img> 경로, 크기(1024x576), 대체 글을 새 이미지에 맞게 바꾼다. 위원 이름표와 점(.callouts, .pin, .tag, 자리 클래스)과 SEATS, ROLES.place는 지운다. 위원 설명 목록(ROLES)은 아래 구역에서 계속 쓴다.
3. 이미지에 글자가 없고 이름표를 지우므로 이미지는 장식이 아니라 내용 이미지로 두고 대체 글을 쓴다. loading은 첫 화면이라 기본값(즉시)으로 둔다.
4. 테스트(먼저 실패하게): 랜딩이 hero-ai-committee.jpg를 쓰고 파일이 있으며, 이름표·핀·자리 클래스와 옛 이미지 경로가 랜딩 코드와 CSS에 없는지 확인한다. 이미지 크기는 1024x576이고 150KB 이하여야 한다.
5. 검증: 타입 검사, 관련 테스트, 데스크톱·모바일 화면 확인. 끝난 뒤 보안·성능 검토를 보고하고 배포한다.# Plan: 전체 점검 후속 정리

**Status:** 승인된 제안 순서대로 구현한다. 배포와 푸시는 이 계획에 포함하지 않는다.

1. 가입 결과 메일: 운영자가 가입을 승인하거나 거절하면 신청자에게 메일을 보낸다. 상태가 실제로 바뀐 때만 보낸다. 제목은 `가입이 승인됐어요` 또는 `가입이 승인되지 않았어요`, 본문은 로그인 주소만 담고 거절 사유는 넣지 않는다. 보내는 이름은 공개 문의 주소다. 실패해도 승인 결과는 바뀌지 않는다. 승인 대기 화면은 메일을 보낸다는 말을 유지하되 `메일이 없으면 다시 확인`을 안내한다. 운영자 주소 상수는 바꾸지 않는다.
2. 글자 대비: `--jury-text-subtle`을 `#4F5F73`으로 바꿔 배경과 카드 위에서 4.5:1 이상을 지킨다. 라이트 테마로 바뀐 뒤 낡은 다크 토큰 검사는 라이트 기준으로 고친다.
3. 변경 정리: 작업 폴더의 변경을 경로별 묶음으로 커밋한다. 푸시하지 않는다.
4. 매뉴얼 링크: PDF에는 이름 붙은 위치가 없어 `#signup` 같은 링크는 첫 쪽으로 열린다. 쪽 번호(`#page=`)로 연결한다. 번호는 v1.4 PDF에서 확인한 값(가입·조직 3쪽, 서비스·연결 8쪽, 화면·위원 심사 9쪽)이며 매뉴얼 버전이 바뀌면 다시 확인하도록 테스트가 막는다.
5. 랜딩 위원 설명: 위원 심사 범위(`jury-mode.ts`)에 있는 말만 쓴다. 주제 카드에는 심사 질문 한 줄을 둔다. 결과처럼 읽히는 문장, `예시` 배지, 안내 문장은 넣지 않는다. 그림의 로봇은 같은 모양이라 자리 표시는 위원 이름 순서대로 둔다.
6. 남은 옛 색: 보라(`#6258E8`, `#5146d6`, 연보라)와 옛 선 색(`#e6ebf5` 등)을 청록·서류색으로 바꾼다. 통과·부분·실패 색은 그대로 둔다. 로그인 전 로그인 버튼도 청록으로 맞춘다. 같은 선택자의 중복 규칙은 하나로 합친다.
7. 입장 화면 색: `.path`, `.manualLink` 색은 변수로 둔다.
8. 실패 테스트: 이번 변경이 원인인 것만 고치고, 데이터베이스가 필요한 테스트와 이전부터 낡은 테스트는 그대로 보고한다.

# Plan: 디자인과 서비스 품질

**Status:** 승인된 제안으로 구현한다. 배포는 이 계획에 포함하지 않는다.

사이드 메뉴 이름과 순서는 유지한다. 결제 표시는 계좌이체만 둔다. 카드 버튼, 이용권 부여, PG 모드, 약관 문장은 바꾸지 않는다. 점수와 등급은 만들지 않는다. `compositeScore`는 null로 둔다. 매뉴얼 버전은 올리지 않는다.

## 1. 처음 심사까지

가입 직후 이메일 확인 화면, 승인 대기 화면, 조직 만들기 화면에 같은 순서를 둔다. 이메일 인증, 가입 승인, 조직 만들기, 서비스 추가, 화면 접근 연결, 화면 심사, 위원 심사. 현재 단계만 버튼 하나와 매뉴얼 PDF의 해당 절 링크를 가진다. 승인 대기 화면은 `승인 대기`와 안내 메일이 공개 문의 주소에서 온다는 점을 보여 준다. 거절 화면에는 이 순서를 두지 않는다.

## 2. 랜딩 문장

히어로와 칩은 개선 제안을 말한다. 실행 가능한 결론과 개선 리포트는 빼니다. 다섯 위원 이름은 결과 화면과 같다. UX/UI, 트렌드·유입, 경쟁 서비스, 기술·성능, 커뮤니티·성장. 주제 카드는 분야와 예시 제목만 두고, 실제 심사 결과처럼 읽히는 문장은 빼니다. `예시입니다` 문장은 다시 넣지 않는다. 가격, 무료 3회, 계좌이체, 만료 없음은 유지한다.

## 3. 로그인 후 화면

껍데기 배경, 카드, 글자, 주요 버튼을 랜딩의 서류색과 행동색으로 맞춘다. 배경 `#F4EFE6`, 카드 `#FFFCF8`, 글자 `#142033`, 선 `#E3D5C4`, 버튼 `#0C4F56`, 사이드바 `#1B2838`. 홈, 서비스 목록, 빈 화면은 같은 카드 간격과 제목 크기를 쓴다. 좁은 화면의 계정 칸에는 조직 관리를 넣지 않는다. 로그인 전 로그인 버튼 색은 아래 `전체 점검 후속 정리`에서 청록으로 바꾼다.

## 4. 심사 완료 안내

새 위원 심사가 저장되면 요청한 계정으로 메일을 보낸다. 제목과 본문은 결과 주소만 담고, 제안 문장과 점수는 넣지 않는다. 보내는 이름은 공개 문의 주소다. 메일 실패는 심사 결과를 바꾸지 않는다. 홈의 `결과 보기`는 가장 최근 결과로 간다. 고객지원의 문의하기에는 가입 승인, 입금, 심사 결과, 연결 오류를 둔다.

## 5. 입금 상태

이용권의 신청 이력은 확인 대기 건수와 입금 확인 건수를 보여 준다. 계좌이체 신청 방식은 유지한다.

# Plan: 스텝페이 카드 결제

**Status:** PG는 테스트 모드로 둔다. 이용약관, 개인정보 안내, 랜딩, 이용권 화면의 결제 표시는 계좌이체다.

이용권 세 상품은 스텝페이에 단건으로 올라가 있고, 나이스페이 단건은 테스트 모드다. 화면에는 카드 결제 버튼을 두지 않는다. 시크릿 토큰은 서버 환경 변수에만 둔다. `STEPPAY_ACCEPT_PAYMENTS`가 `live`가 되기 전에는 테스트 결제로 이용권을 넣지 않는다.

# Plan: 심사 결과의 개선 제안

**Status:** 구현 완료. 프로덕션 `dpl_fWF9isizdVnaTXTdRsLeepcspp4K`에 배포했다.

결과 요약 다음은 토론 핵심, 짧은 발견 목록, 개선 제안, 수정 불필요 순서다. 제안 카드 제목은 저장된 목표 또는 첫 절차다. 카드에는 제안 절차, 근거와 상태, 이견이 있을 때만 `토론에서 남은 이견`, 확인 항목이 있을 때만 `확인`을 둔다. 발견 목록에는 문제, 근거, 관찰됨 또는 미검증만 둔다. 같은 절차를 발견 목록과 별도 체크리스트에 다시 펼치지 않는다. 리포트의 개선 권고도 같은 카드다. 의견 차이만으로 제안을 만들지 않고, 위원 번호도 붙이지 않는다.

# Plan: 사용자 매뉴얼 v1.4

**Status:** 구현 완료. 프로덕션 `dpl_3e7CUmdQDKTMYHAbB5euy1633wHe`에 배포했다.

매뉴얼 본문과 공개 PDF를 1.4로 올린다. 로그인 전 랜딩 바닥, 로그인, 가입과 로그인 후 헤더, 관리 카드는 기존 `JURY_USER_MANUAL_PDF`만 쓰므로 버전 상수와 파일을 맞추면 링크가 새 PDF로 간다. 본문은 지금 화면의 말만 고친다. 홈에 서비스가 없으면 `서비스 추가`, 심사 요청의 위 버튼은 `서비스에서 화면 심사하기`, 개선 제안은 토론 뒤에 두고 이견은 `토론에서 남은 이견`, 로그인은 `비밀번호 찾기`, 이용권은 남은 횟수가 날짜로 사라지지 않고 계좌이체만이다.

# Plan: 로그인 전 랜딩 구성

**Status:** 구현 완료. 컨셉과 색 변경을 포함해 화면을 수정했고, 주제 안내 문장과 예시 결과 박스를 뺀 뒤 프로덕션 `dpl_HjbSm1nQzk9erLHaQmdbi9PZtgQX`에 배포했다.

가격, 횟수, 계좌이체, 만료 없음, 무료 3회, 다섯 위원 이름은 유지한다. 점수, 참여 인원, 진행 상태, 추천 상품 표시는 만들지 않는다.

## 화면 구성

위에서 아래로 이 순서다.

1. 상단: `AIsles Jury`, 소개, 논의 주제, 특별한 이유, 이용 방법, 이용권, 로그인, 무료로 시작하기. 매뉴얼 링크는 상단에서 빼고 바닥에만 둔다.
2. 소개: 기존 제목, 설명, `무료 위원 심사 3회로 시작`, 이용 방법, 칩 세 개, 다섯 위원이 표시된 히어로 그림.
3. 논의 주제: 제목 `이런 주제를 심사합니다`. 그 아래 `예시입니다. 실제 진행 중인 심사가 아닙니다.`는 두지 않는다. 카드 네 장은 흐르지 않고 한자리에 둔다. 각 카드는 기존 주제, 분야, 위원 한 줄, 개선 한 줄이다. `예시` 배지와 상태 색은 빼니다.
4. 특별한 이유: 남색 배경. 다섯 위원을 한 줄 설명과 함께 둔다. 그 아래 예시 결과 박스는 두지 않는다.
5. 이용 방법: `이메일 인증과 가입 승인, 조직 만들기 다음에 시작해요.`를 단계 위에 둔다. 번호는 화면 접근 연결, 화면 심사, 위원 심사 세 단계만 유지한다.
6. 이용권: `가입 후 무료 위원 심사는 3회예요.`를 카드 위에 둔다. 라이트 90,000원 5회, 스탠다드 240,000원 20회, 시즌 540,000원 60회. 카드마다 `날짜로 만료되지 않음`, `계좌이체`, `화면 심사·관찰은 횟수를 쓰지 않음`.
7. 마무리: 기존 남색 문장과 `무료로 시작하기`.
8. 바닥: 스튜디오 표기와 사용자 매뉴얼 보기, 다운로드. 기존 법적 고지는 유지한다.
9. 로딩: `Jury 콘솔을 불러오는 중`을 `AIsles Jury를 준비하고 있어요`로 바꾼다.

위원 한 줄은 역할 이름에 맞춘다. 기획·전략은 방향과 우선순위, UX·디자인은 화면 흐름과 사용성, 기술·구현은 구현 방식과 제약, 시장·비즈니스는 가격과 사업 구조, 리스크·윤리는 위험과 한계다.

## 구현

`JuryLanding.tsx`와 `jury-landing.module.css`, `loading.tsx`만 수정한다. 논의 주제 애니메이션은 끈다.

화면은 서류와 회의실 두 면이다. 소개, 논의 주제, 이용 방법, 이용권, 바닥은 서류다. 배경 `#F4EFE6`, 주제 띠 `#E7DCCB`, 카드 `#FFFCF8`, 글자 `#142033`, 보조 `#5C5348`, 선 `#E3D5C4`, 행동 `#0C4F56`, 작은 표시 `#8C6A3E`. 특별한 이유와 마무리는 회의실 `#1B2838`을 가로로 깐다. 기존 페이지 회색 `#D5DDE6`과 주제 카드의 상태 색은 빼니다.

실패하는 검사를 먼저 고친다. `flow-connection`의 논의 중 제목, `landing-plans`의 이용권 문장 위치, `jury-user-manual`의 랜딩 매뉴얼 위치(바닥 유지, 상단 제거)를 새 문구에 맞춘다.

# Plan: 로그인 실패와 비밀번호 찾기 응답

**Status:** 구현 완료. 배포는 하지 않았다.

로그인 실패 문장은 다섯 개로 고정하고, 원문은 반환하지 않는다. 비밀번호 찾기 API는 `{ code, message }`만 반환한다. `message`는 정해 둔 한국어 문장만 쓴다. 계정 없음은 `sent`로 합치고, 횟수 제한은 `retry`이되 횟수 문장만 허용한다. Jury와 허브 로그인 창은 `code`와 허용된 문장만 표시하고 `error` 본문과 HTML은 표시하지 않는다.

## 문장

- `sent`: 입력한 주소로 재설정 안내를 보냈어요. 메일이 없으면 받은편지함과 스팸함을 확인해 주세요.
- `invalid_email`: 비밀번호를 찾을 이메일을 입력해 주세요.
- `retry` + 횟수 제한: 시도가 너무 많아요. 잠시 후 다시 시도해 주세요.
- 그 외 `retry`: 메일을 보내지 못했어요. 잠시 후 다시 시도해 주세요.
- 로그인: 이메일 또는 비밀번호가 올바르지 않아요. / 이메일 인증이 필요해요. 받은 편지함을 확인해 주세요. / 시도가 너무 많아요. 잠시 후 다시 시도해 주세요. / Google 계정으로 진행할 수 없어요. / 로그인에 실패했어요. 다시 시도해 주세요.

## 테스트

실패하는 검사를 먼저 둔다. 분류 함수는 원문을 포함하지 않는다. 라우트 응답에 `error.message`를 넣지 않는다. 허브 창은 `data.error`와 응답 원문 일부를 표시하지 않는다.

# Plan: 로그인 전·후 사용자 흐름 정리

**Status:** 구현 완료. 배포는 하지 않았다.

제안한 순서대로 다섯 묶음만 반영한다. 사이드 메뉴 이름과 순서는 유지한다. 결제 수단 문구는 계좌이체만으로 둔다. 이용권 만료 제거, 과금, 심사 실행 API는 바꾸지 않는다. 배포는 이 계획에 포함하지 않는다.

## 1. 첫 화면의 주 행동을 서비스 연결로

현재 `homeNextAction`은 서비스가 0개이면 `/services/new`를 가리키지만, 홈은 그 결과를 쓰지 않는다. `DashboardBody`와 `ImprovementCycle`의 버튼은 항상 `새로운 심사 요청`이고 `/evidence`로 간다. 서비스 목록이 비었을 때 빈 화면 버튼은 `/organization/services`이고, 같은 화면 오른쪽 위 `서비스 추가`는 `/services/new`다.

수정:

- 홈 헤더 버튼은 `projectDashboard` 결과로 `homeNextAction`을 호출해 그 문구와 경로를 쓴다.
- 서비스가 0개일 때 문구를 `서비스 추가`로 맞추고 경로는 `/services/new`로 둔다. `homeNextAction`의 기존 `서비스 연결하기` 문구도 같이 바꾼다.
- 홈 아래 `새로운 심사 시작`은 서비스가 없으면 `서비스 추가` → `/services/new`, 있으면 `서비스에서 심사하기` → `/services`로 둔다. 지표 입력 화면으로 보내지 않는다.
- 서비스 목록 빈 화면의 주 버튼을 `/services/new`로 바꾼다. 서비스 상세의 권한 안내 링크(`/organization/services`)는 그대로 둔다.

## 2. 심사 요청은 화면 심사를 먼저 보여 주기

`EvidenceBody`는 설명 `아래 목록에서 심사를 요청하세요.` 아래에 기간·지표 입력 폼을 연다. 기간 안내에는 `Asia/Seoul`이 있고, 권한이 없으면 `Evidence 입력`이 보인다. 제출 동작과 위원 심사 차감은 유지한다.

수정:

- 설명을 `서비스 화면에서 화면 심사를 먼저 진행하고, 끝난 결과로 위원 심사를 요청하세요.`로 바꾼다.
- 페이지 위쪽에 `서비스에서 화면 심사하기`를 두고 `/services`로 연결한다.
- 지표 입력 폼은 접힌 `지표로 심사 근거 입력` 안에 넣는다. 기본은 닫힘이다.
- 기간 안내는 `한국 시간 기준 · 최대 92일 · 기본값은 어제까지 7일`로 바꾼다.
- 권한 문구는 `심사 근거 입력: 현재 역할에는 이 변경 권한이 없어요.`로 바꾼다.

## 3. 로그인과 가입에서 막히는 안내

로그인은 비밀번호 찾기가 없고, 실패 시 인증 서비스 문장을 그대로 보여 준다. 가입 동의는 이용약관만 링크한다. 비밀번호는 6자 이상인데 입력란 아래에 조건이 없다. 가입 검증 문구 일부는 영어다.

수정:

- 로그인 비밀번호 아래에 `비밀번호 찾기`를 둔다. 기존 `POST /api/auth/forgot-password`만 호출한다. 성공 안내는 `메일을 보냈어요. 받은 편지함에서 재설정 링크를 확인해 주세요.`로 통일하고, 계정 존재 여부는 말하지 않는다.
- 재설정 페이지의 `홈으로` 옆에 `Jury 로그인`(`/jury/login`)을 추가한다. 재설정 저장 로직은 그대로 둔다.
- 로그인 실패는 새 `juryLoginErrorMessage`로만 보여 준다. 잘못된 계정은 `이메일 또는 비밀번호가 올바르지 않아요.`, 메일 미인증은 `이메일 인증이 필요해요. 받은 편지함을 확인해 주세요.`, 그 외는 `로그인에 실패했어요. 다시 시도해 주세요.` 원문은 화면에 넣지 않는다.
- 가입 동의 문장을 `Jury 이용약관과 개인정보 안내에 동의해요.`로 바꾸고 두 문서 링크를 건다. 체크는 기존 `termsAccepted` 하나다. 별도 컬럼은 만들지 않는다.
- 비밀번호 입력란 아래에 `6자 이상`을 보여 준다.
- `jurySignupIssueMessage`의 영어 문구를 한국어로 바꾼다. 약관 메시지는 이용약관과 개인정보 안내를 함께 말한다.

## 4. 로그인 전 문구를 실제 제공 내용과 맞추기

히어로 버튼은 `지금 무료로 체험하기`다. 이용권 문장은 계좌이체와 무료 3회만 말하고, 횟수가 날짜로 만료되지 않는다는 말이 없다. 예시 카드 배지에 `진행 중`이 있다. 매뉴얼 링크 이름은 `보기`, `다운로드`뿐이다.

수정:

- 히어로 버튼을 `무료 위원 심사 3회로 시작`으로 바꾼다. 상단과 하단의 `무료로 시작하기`는 그대로 둔다.
- 이용권 안내 문장에 `남은 횟수는 날짜로 만료되지 않아요.`를 넣는다. `계좌이체만`은 유지한다.
- 예시 카드 배지는 모두 `예시`로 둔다. `진행 중`, `검증 필요`, `확인 완료`, `수정 필요`는 빼 둔다. 섹션의 `예시입니다` 문장은 유지한다.
- 매뉴얼 링크를 `사용자 매뉴얼 보기`, `사용자 매뉴얼 다운로드`로 바꾼다.

## 5. 결과 필터를 서비스와 기간으로 나누기

`ReviewsBody`의 select 하나(`name=filter`)에 서비스 id와 `period_시작_종료`가 함께 들어 있다. `filter=attention`은 확인 필요 탭이다.

수정:

- 적용 폼을 두 선택으로 나눈다. `service`는 서비스, `period`는 `시작|종료`다.
- 확인 필요 탭은 `filter=attention`을 유지한다. 적용 시 그 탭이면 hidden으로 같이 보낸다.
- 목록은 선택한 서비스, 선택한 기간, 확인 필요를 모두 만족하는 행만 보여 준다.
- 빈 값은 `전체 서비스`, `전체 기간`이다.

## 테스트

각 묶음의 실패하는 검사를 먼저 고친 뒤 구현한다.

- `home-next-action`, `flow-connection`, `committee-ui`, `dashboard-stat-hrefs`: 서비스 0개 문구와 홈 버튼 경로.
- 서비스 목록 소스 검사: 빈 화면 버튼이 `/services/new`.
- `ui.tsx` 소스 검사: 심사 요청 설명, 접힌 지표 입력, 한국 시간, 한국어 권한 문구.
- `jury-signup`과 로그인 폼 소스 검사: 한국어 검증 문구, 비밀번호 조건, 개인정보 안내 링크, 원문 오류 미노출, 비밀번호 찾기.
- `landing-plans`, `flow-connection`: 히어로 문구, 만료되지 않음, 예시 배지, 매뉴얼 링크 이름.
- 결과 페이지 소스 검사: `service`와 `period`가 분리되고 확인 필요 탭이 남음.

## 이번 범위 밖

탐색 화면의 영어 문구, 사이드 메뉴 순서, 카드 결제 문구, 상품 가격, 심사 차감, 배포, 스텝페이.

## 보안·성능

로그인 실패와 비밀번호 찾기 응답으로 계정 존재 여부를 추가로 드러내지 않는다. 재설정 토큰을 새로 만들지 않고 기존 API만 쓴다. 필터는 이미 불러온 목록에서만 거른다.
# Plan: Android 16 target + replace AIsle app AdMob with Kakao AdFit

**Status:** Implemented; Play upload pending signed release keystore.

## Source Finding

- Google Play warning requires Android 16 / API 36 or higher target before 2026-08-31.
- Current AIsle Android shell:
  - `compileSdkVersion = 35`
  - `targetSdkVersion = 35`
  - `versionCode = 10`
  - `versionName = 1.2.7`
- Local Android SDK already has `android-36`, `android-36.1`, and build-tools 36.x.
- Web already has Kakao AdFit units and loader, but Capacitor native paths currently skip Kakao slots and use AdMob:
  - `@capacitor-community/admob`
  - Android manifest AdMob app id
  - custom native `AislesAdPlugin` using Google Mobile Ads
  - `AdMobCapacitorInit` in root layout

## Proposed Fix

1. Add a focused static check script first:
   - assert API 36 target/compile
   - assert app version bump
   - assert Android/TS source no longer references AdMob/Google Mobile Ads plugin code
   - assert Capacitor WebView does not skip Kakao AdFit slots
2. Android compliance:
   - bump `compileSdkVersion` and `targetSdkVersion` to `36`
   - bump upload version to `versionCode 11`, `versionName 1.2.8`
3. Ad replacement:
   - remove AdMob Capacitor package, settings, Gradle dependency, manifest metadata, strings, and native plugin registration/source
   - remove TS AdMob initialization/plugin bridge
   - allow `KakaoAdFitLoader`, `AdBanner`, and `GamePlayAds` to render in Capacitor WebView
   - replace native feed ad slots with Kakao AdFit in-feed slots
   - load Google AdSense script only on non-Capacitor web browsers
4. Verification:
   - run static mobile compliance check
   - run Kakao AdFit tests
   - run web build
   - run Android Gradle build/sync enough to prove API 36 config is valid

## Notes

- Existing Kakao AdFit unit IDs in `src/lib/kakao-adfit.ts` will be reused unless new unit IDs are provided.
- Play Console production release still requires uploading the generated Android artifact manually or via a configured Play publishing flow.

# Plan: Fix Search Console crawled-not-indexed resources

**Status:** Completed.

## Source Finding

Google Search Console export:

- Issue: `?щ·留곷맖 - ?꾩옱 ?됱씤???앹꽦?섏? ?딆쓬`
- Sitemap scope: `?뚮젮吏?紐⑤뱺 ?섏씠吏`
- Sample URLs are mostly:
  - `/_next/static/css/*.css?dpl=...`
  - `/og/post/{id}`

These are not canonical content pages. `/og/post/{id}` is a dynamic Open Graph image route referenced from `/post/{id}` metadata, and `/_next/static/css/*` are render assets. They should remain crawlable for rendering/sharing but should not be treated as indexable documents.

## Proposed Fix

1. Add a small shared constant for resource-only SEO headers:
   - `X-Robots-Tag: noindex`
2. Add the header to dynamic OG image responses:
   - `src/app/og/post/[id]/route.tsx`
   - fallback response in `src/lib/og-fallback-response.ts`
3. Add Next headers for static/generated assets in `next.config.ts`:
   - `/_next/static/:path*`
   - `/og-image.png`
4. Keep `/post/{id}` canonical pages indexable and keep CSS/images fetchable; do not add `robots.txt` disallow for `/_next/static`, because Google needs CSS for rendering.

## TDD / Verification

1. First add a focused failing check script that asserts expected noindex headers are configured.
2. Implement the headers.
3. Run:
   - focused SEO header check
   - `npm run build`
4. Deploy to production after verification, then confirm production headers with HTTP requests.

## Deployment

- Use the existing Vercel deployment flow if CLI/auth is available locally.
- Do not commit unrelated existing dirty files.

# Plan: Portfolio PPT Refresh

**Status:** Completed.

## Goal

Create a modern PM/service-planning portfolio PowerPoint for ?⑥쥌??using:

- Resume PDF: `c:\Users\User\Documents\?대젰???⑥쥌??pdf`
- Existing Google Slides portfolio: `https://docs.google.com/presentation/d/1mWkTq8fTUqyE3cI6-ntesml1jsqvnAHm/edit?slide=id.p1#slide=id.p1`
- Public project links: AIsle Hub, Side-Sync, Google Play releases
- User preference: include full resume contact details, modern PM portfolio style, save to `Documents`

## Proposed Deck Structure

1. Cover: name, role, portfolio period, contact summary
2. Executive Summary: 19+ years across service planning, PM, UI/UX, app/web products
3. Core Competencies: service planning, UI/UX, product operations, analytics, Jira/Figma/Cafe24/GA
4. Career Timeline: Midway, Cafe24, Trumpia, Okiconcession, B4U Platform, Atomy, side projects
5. Atomy DX: global shopping mall renewal/operations and overseas rollout experience
6. Legacy Product Work: Cafe24, Trumpia, named.com, PLZ LUX/3D CAMERA
7. AIsle Hub: AI community, prompt archive, Korean AI news summaries, Gemini-based workflows
8. Side-Sync: side project matching, team-building workspace, Kanban/collaboration flow
9. Released Games: Classic Brick Breaker, MiniBrick: Infinite Trajectory, and any clearly verifiable additional release
10. Vibe Coding & Solo Build Capability: AI-assisted planning/development/launch/operation loop
11. Global/Overseas Experience: Kyrgyzstan, Taiwan, Vietnam, US assignment
12. Closing: product philosophy, links, contact

## Implementation Approach

- Generate a `.pptx` with `python-pptx` from structured slide content.
- Use a clean widescreen layout, dark/navy accent palette, concise Korean copy, and link buttons for public URLs.
- Do not modify application source code.
- Save output as `c:\Users\User\Documents\Portfolio_?⑥쥌??2026.pptx`.

## Verification

- Confirm the PPTX file is created and readable by checking slide count and file metadata.
- Re-open the generated deck programmatically enough to verify the expected slide titles exist.
- Report any source content that could not be accessed or verified.

# Plan: Fix game score bridge + ranking (empty MY/TOP)

**Status:** Implementing (parent mandate: investigate + fix + commit/push).

## Prod findings

1. **GameScore table exists** ??`GET /api/games/brickbreaking/scores` returns 200 `{ entries: [], me: null }` (not 500). Migration is live. `run-build.cjs` runs `prisma migrate deploy` when `DIRECT_URL` is set.
2. **Path collision (critical)** ??`public/games/{slug}/index.html` is served at `/games/{slug}` and **shadows** App Router detail pages. Hard load of `/games/brickbreaking` = Phaser HTML, not RankingBoard. Soft SPA nav from `/games` still shows React rankings.
3. **Play login gate ineffective** ??Guests get full `/games/.../play` (no `NEXT_REDIRECT`); `/upload` soft-redirects. Guests can play ??`GamePlayShell` drops POST when no Bearer ??empty rankings. MY copy always says ?뚮줈洹몄씤 ??湲곕줉 ?쒖떆??when `me === null` (also when logged-in with no score).
4. **Bridge wiring** ??Deployed shell listens for `aisle-game-score`; brick `postScore`/`endGame` and minibrick `endGame` call `notifyAisleParent`. Same-origin iframe OK; scores only fire on game over (not stage clear).

## Fixes

| # | Change |
|---|--------|
| A | Move embeds `public/games/{slug}/**` ??`public/embeds/{slug}/**`; update `catalog.embedPath` (+ thumbnail paths). Restores `/games/[slug]` detail. |
| B | Play page: `force-dynamic` + server `getUser` ??redirect `/login?next=?? (reliable vs middleware-only). |
| C | `GamePlayShell`: session via `getSession`+`refreshSession` fallback; warn on missing auth; keep origin check. |
| D | `GameRankingBoard`: `useAuth` for MY labels (guest vs logged-in no score); reload on `visibilitychange` / focus after return. |
| E | Brick: also `notifyAisleParent` on stage clear (current score). |
| F | Hardening: detail back link `router.refresh` optional via client wrapper; keep migrate in build. |
| G | TDD: extend score-bridge / ranking tests; `tsc`; commit+push. |

## Out of scope

- Replacing Google Sheets in-game boards.
- Middleware rewrite beyond play page server guard.

# Plan: Perceived load speed (home / nav / refresh)

**Status:** Implemented 2026-08-18 (approved). Play page login gate unchanged. AdFit/AdSense/GA untouched. `PG_POOL_MAX` unchanged.

## Source finding (2026-08-18, prod `www.aisleshub.com`)

- Every HTML/RSC response: `Cache-Control: private, no-cache, no-store` + `X-Vercel-Cache: MISS`.
- Serverless origin is `iad1` (US East) even though the edge is `icn1` (Seoul). Static `/_next/static` stays on `icn1` (~100ms).
- Home RSC navigation: TTFB ~0.3s but **stream total ~3.8s** for ~17KB. Hard refresh home: TTFB 0.5??s, HTML stream up to ~10s.
- Cause chain: `(root)/layout.tsx` calls `getInitialSession()` ??`cookies()` ??whole tree dynamic; `revalidate = 60/3600` unused. Layout also awaits Supabase `getUser` + Prisma (notices, ui labels, fortune) **before children stream**. Home then runs more uncached Prisma (`getHomePageQueries`, `HomeQuasarBoard` without Suspense). `experimental.staleTimes.dynamic: 0` means every Link refetch.
- Feed/hero use `next/dynamic` `ssr: false`, so ALL 移대뱶??HTML???녾퀬 ?대씪 泥?겕 ?댄썑???섑??? `(root)/loading.tsx` makes tab switches look like full reloads.

## Implemented

1. **Public shell / auth**
   - `(root)/layout.tsx` no longer calls `cookies()` / `getUser()`. Header login uses client `SessionProvider` (`authReady` skeleton until hydrate).
   - `hasSupabaseAuthCookie()` skips Supabase `getUser` when no `sb-*-auth-token` cookie (play page still `force-dynamic` + `getUser` after cookie check).
   - Layout notices/fortune stream behind Suspense. UI labels + rolling notices use `unstable_cache` so layout Prisma does not dynamize the tree.
   - `experimental.staleTimes.dynamic`: `0` ??`30` (post views stay via `after()` + client +1).
2. **Vercel region:** `vercel.json` `regions: ["bom1"]`. Local `DATABASE_URL` host is `aws-1-ap-south-1.pooler.supabase.com` (Mumbai). **Not `icn1`** ??DB is not Seoul. Closest Vercel region to that pooler is `bom1`.
3. **Home Data Cache + Quasar:** Date-safe `unstable_cache` (`serializeHomePageCache` ISO then revive). `HomeQuasarBoard` in Suspense + 60s cache; mode queries already parallel.
4. **Feed SSR + loading:** `HomeAllFeed` / `TodaysBest` / hero carousel SSR (removed `ssr: false`). Deleted `(root)/loading.tsx` so tab switches keep previous content. Post `loading.tsx` kept; `/games/loading.tsx` added.
5. **Games hub:** removed `force-dynamic`, `revalidate = 60`, parallel `findFirst` + cached highlights; score submit `revalidateTag('game-hub-highlights')`. Play page login gate unchanged.

## Deferred

- **PPR (`experimental.ppr`)** ??Next 15.5 still experimental; client session restores Full Route Cache without it. Home `searchParams` may still keep `/` request-dynamic; `/post/[id]` is the ISR win.
- **Seoul `icn1` functions** ??skipped; DB region is `ap-south-1`, not Korea.
- Raising `PG_POOL_MAX`; restoring old `unstable_cache` without Date-safe serialization.

# Plan: ?대? ?깆옣 ?덈쾭 援ы쁽

**Status:** Implemented 2026-08-21 (approved sequential execution; no commit/push).

## Goal

?대? ?깆옣 諛⑹븞??**1?? ?쒖꽌**濡??곸슜??寃???좎엯쨌援щ룆 ?꾪솚쨌怨듭쑀쨌UGC 猷⑦봽쨌寃뚯엫 SEO瑜?媛뺥솕?쒕떎. thin AI ?ㅽ뙵쨌媛移??섏씠吏 noindex쨌愿묎퀬/?깅뒫 ?뚭???湲덉?.

## Scope (phases)

1. **蹂듬룄 unique 硫뷀? + 寃??`noindex,follow`**
   - LAB/GALLERY/LOUNGE/BUILD/LAUNCH/(crawlable others)??AI_FORTUNE湲?unique title/description/OG
   - `/search` ??`SEO_ROBOTS_NOINDEX_FOLLOW` (`index:false, follow:true`)
   - sitemap: `/search` ?쒓굅(?먮뒗 ??곗꽑?쒖쐞), GOSSIP 湲 priority ?섑뼢, 怨좉?移?蹂듬룄 `/?category=` ?뺤쟻 ?뷀듃由?異붽?
2. **?ㅼ씠?쒖뒪??/ AI FORTUNE 援щ룆 CTA**
   - `PostScrollSubscribeModal`, `FortuneDigestSubscribeCta` 移댄뵾쨌?꾩튂쨌?꾧퀎媛??뚰룺 媛쒖꽑
   - 湲곗〈 GA4 ?대깽???좎? (`digest_modal_*`, `fortune_subscribe_cta_click`)
3. **?숈쟻 OG / 怨듭쑀 移대뱶 ?뺣?**
   - `post-dynamic-og.ts` eligibility: BUILD쨌LAUNCH쨌AI_FORTUNE쨌GALLERY(+ 湲곗〈 LAB/LOUNGE)
   - subtitle 留ㅽ븨; `/og/post/[id]`쨌post `generateMetadata`??helper ?ъ궗??
4. **UGC 二쇨컙 猷⑦봽 ?몄텧**
   - ??ALL쨌BUILD/LAUNCH 援먯감 CTA, ?곸꽭 BUILD/LAUNCH??蹂듬룄 援먯감 ?꾨줈紐?
   - 湲곗〈 `BuildHubSection` / `UgcWeeklyBest` / Launch ?щ씪?대뜑 ?⑦꽩 ?좎? (?덉뼱濡?移대뱶 ?⑤컻 湲덉?)
5. **寃뚯엫 SEO + ?ㅼ퐫??怨듭쑀(理쒖냼)**
   - robots: `/games` Disallow ?쒓굅, `/games/*/play` Disallow ?좎?
   - hub쨌detail ??public index; play ??private/noindex + 濡쒓렇??寃뚯씠???좎?
   - sitemap: `/games`, `/games/[slug]`
   - ?ㅼ퐫??怨듭쑀: ?곸꽭 Web Share + 寃뚯엫 OG 硫뷀?(?몃꽕??. ?숈쟻 ?ㅼ퐫??OG ?대?吏???쒓컙 遺議???defer

## Acceptance criteria

- [ ] 蹂듬룄 `?category=` metadata媛 移댄뀒怨좊━蹂?unique title/description/OG
- [ ] 寃??寃곌낵 robots = noindex,follow; `/post/*`쨌蹂듬룄 ?덈툕??index ?좎?
- [ ] ?숈쟻 OG ??곸뿉 BUILD/LAUNCH/AI_FORTUNE/GALLERY ?ы븿
- [ ] 寃뚯엫 hub/detail ?됱씤 媛?? play noindex + robots disallow
- [ ] AdFit/AdSense쨌anonymous session/ISR/bom1 誘명쎕??
- [ ] ?⑥쐞 ?뚯뒪??硫뷀?/robots/OG eligibility/games index policy) ?듦낵

## Primary files

- `src/lib/corridor-seo-meta.ts` (new), `src/lib/seo-robots.ts`, `src/lib/post-dynamic-og.ts`
- `src/lib/games-seo.ts` (new helpers), `src/app/robots.ts`, `src/app/sitemap.ts`
- `src/app/(root)/page.tsx`, `src/app/(root)/search/page.tsx`
- Subscribe CTA components + CSS
- `src/components/UgcCorridorCrossPromo.tsx` (new), home/post wiring
- `src/app/(root)/games/**`, optional `GameShareButton`
- Tests: `*.test.ts` beside helpers

## TDD plan

1. Failing tests first: corridor meta builder, `SEO_ROBOTS_NOINDEX_FOLLOW`, OG eligibility set, games indexable path policy / robots disallow list shape
2. Implement helpers ??wire pages ??run `node --import tsx --test ?? + `tsc --noEmit` if practical

## What NOT to do

- thin AI ????먮룞 ?ъ뒪??/ `/post/*`쨌蹂듬룄 ?덈툕 noindex
- `/games/.../play` ?됱씤 媛쒕갑쨌濡쒓렇??寃뚯씠???쒓굅
- GOSSIP sitemap high priority
- AdFit/AdSense ?먮뒗 理쒓렐 perf(anonymous session, ISR, bom1) ?섎룎由ш린
- commit/push (?붿껌 ??湲덉?)
- ?꾩껜 UI 由щ뵒?먯씤

## Deferred

- **?숈쟻 ?ㅼ퐫??OG ?대?吏** (`/og/games/[slug]?score=`) ???곸꽭 Web Share + 寃뚯엫 ?몃꽕??OG濡?理쒖냼 怨듭쑀 媛?? ?먯닔 ?⑹꽦 移대뱶???꾩냽.
- thin AI ????먮룞 ?ъ뒪??/ 寃????由щ뵒?먯씤 / AdFit쨌perf ?섎룎由ш린 ??踰붿쐞 ??

## GSC verify (post-deploy, manual)

1. URL 寃?? `/?category=LAB|BUILD|??, `/search?q=test` (noindex), `/games`, `/games/brickbreaking`, `/games/.../play` (noindex)
2. ?ъ씠?몃㏊ ?ъ젣異???Coverage?먯꽌 games hub/detail 諛쒓껄 ?뺤씤
3. 怨듭쑀 誘몃━蹂닿린: BUILD/LAUNCH/AI_FORTUNE/GALLERY 湲 OG 移대뱶

# Plan: Add Bricks Match to games hub

**Status:** Implemented (local; commit deferred).

## Source Finding

- Source game: `c:\dev\Game\Bricks_match` (Capacitor web: `www/` = `index.html` + `css/` + `js/` + `assets/`).
- AIsle catalog today: `brickbreaking`, `minibrick` ??`public/embeds/{slug}/`, hub `/games`, detail `/games/[slug]`, play iframe + login gate.
- Bricks Match modes: stage clear + endless run. No `aisle-game-score` postMessage yet (other embeds have `notifyAisleParent`).
- Slug: `bricks-match` (title: Bricks Match). Thumbnail: copy `assets/icon-512.png` ??`thumbnail.png`.

## Implementation

1. TDD: extend `catalog.test.ts` / `ranking.test.ts` for slug + modes `stage` | `endless`.
2. Copy `www/` ??`public/embeds/bricks-match/`; add score bridge in embed `js/app.js` (stage clear ??`stage`, endless fail ??`endless`).
3. Register in `catalog.ts`; update `ranking.ts` `isGameSlug` / `modesForGame` (no longer assume non-brick = mini).
4. Hub copy mentions third game lightly. SEO via existing `GAME_LIST` sitemap + detail index policy ??no play gate change.
5. Verify: unit tests; hub shows 3 cards; `/games/bricks-match`, `/play` load embed.

## Out of scope

- Asset recompression; commit/push; native Capacitor packaging.

# Plan: ?대? ?깆옣 以묎린 ?덈쾭 (1??)

**Status:** Implemented 2026-08-21 ??A(以묎린留?, ?꾪겢由??먮룞 諛쒗뻾, ?꾨쿋???쒖쇅. 諛고룷 吏꾪뻾.

## Goal

以묎린 ?쒖븞留??곸슜: Fortune 怨좎젙 ?쒕뵫, BUILD/LAUNCH 二쇨컙 踰좎뒪???먮룞 湲, 怨듭쑀 UX, 寃뚯엫 ?ㅼ퐫??OG, 愿?④? ?덉쭏, 寃??蹂듬룄쨌?쒓렇 ?덈툕.

## Scope

1. **`/fortune`** ??理쒖떊 AI_FORTUNE + ?꾩뭅?대툕 留곹겕, sitemap, ?ㅻ퉬/?명듃濡쒖뿉???덈툕 ?곌껐. `/post/[id]`??湲 canonical ?좎?.
2. **二쇨컙 UGC ?꾪겢由??먮룞 諛쒗뻾** ??cron??BUILD쨌LAUNCH 媛곴컖 `fetchUgcWeeklyTop` ?ㅻ깄?룹쓣 Post濡??앹꽦. 硫깅벑 ?쒓렇 `ugc-weekly:{CAT}:{ISO_WEEK}`. GitHub Actions 二쇨컙 ?ㅼ?以?+ `CRON_SECRET`.
3. **怨듭쑀 UX** ???대┰蹂대뱶 ?깃났 ??X/移댁뭅???ш났??留곹겕 ?몄텧 (`share_click` ?좎?).
4. **寃뚯엫 二쇨컙 TOP ?ㅼ퐫??OG** ??`/og/games/[slug]?mode=&period=weekly`, ?곸꽭 硫뷀?쨌怨듭쑀???곌껐.
5. **愿?④?** ???쒓렇 援먯쭛???곗꽑, 遺議????숈씪 移댄뀒怨좊━ 理쒖떊?쇰줈 梨꾩?.
6. **寃?됀룻깭洹?* ??corridor瑜?LAB/LOUNGE/GALLERY/AI_FORTUNE/BUILD/LAUNCH ?깆쑝濡??뺣?. `/tags` ?멸린 ?쒓렇 ?덈툕(index), `/tags/[tag]`??寃?됱쑝濡??곌껐?섎릺 thin URL? noindex ?좎? 媛?????덈툕留?public index.

## Out of scope

- PWA, ?꾨쿋???꾩젽, Android ?ㅽ넗?? GEO FAQ ?ы솕(?κ린)
- thin AI ?묒궛, AdFit/perf ?섎룎由ш린

## TDD

- ugc weekly idempotency tag helper
- related-posts ranking by tag overlap
- search corridor parse
- games score OG query params validation
- fortune archive list shape (unit where pure)

## Deploy

而ㅻ컠 ??`origin/main` ?몄떆 ??Vercel.

# Plan: ??텇???덈툕 (API 鍮꾨줈洹몄씤 泥댄뿕 ?쒖쇅)

**Status:** Implemented 2026-09-02.

## Goal

臾몄꽌 ?꾨왂 以?**鍮꾩슜 ?녿뒗** ??ぉ留? Hero CTA, 怨듭쑀쨌罹먯떆 ??텇??怨듦컻 ?쎄린, GA4, LOUNGE/tags 釉뚮┸吏. 鍮꾨줈洹몄씤 Gemini ?몄텧(臾대즺 泥댄뿕)? ?쒖쇅.

## Scope

1. Hero ??GALLERY / ?낅줈??濡쒓렇?? CTA + `hero_analysis_cta_click`
2. DB 罹먯떆????텇??鍮꾨줈洹몄씤 ?쎄린; ??遺꾩꽍? 濡쒓렇???좎?
3. GALLERY ?곸꽭 ?섎떒 CTA, `gallery_reverse_*` ?대깽??
4. LOUNGE ?곸꽭 ??GALLERY ??텇???덉떆 釉붾줉
5. `/tags` GALLERY ?덈툕 留곹겕, 寃??GALLERY 移?

## Out of scope

- 鍮꾨줈洹몄씤 臾대즺 遺꾩꽍 API, `/analysis` URL, 硫붿씤?먯꽌 Game/Fortune 異뺤냼

## Follow-up (2026-09-03)

濡쒓렇???ъ슜?먮뒗 `???대?吏 遺꾩꽍?섍린`媛 `/upload?category=GALLERY`濡?媛怨? 寃뚯뒪?몃쭔 `/login?next=`瑜??꾨떎. ?낅줈???섏씠吏 鍮꾨줈洹몄씤 由щ떎?대젆?몃룄 `category`瑜??좎??쒕떎.

# Plan: Add BrickInvasion + Ricorail to games hub

**Status:** Approved by user (?쒕떎瑜?寃뚯엫怨?媛숈? 議곌굔??. Implementing.

## Sources
- BrickInvasion: `c:\dev\Game\BrickInvasion\www` ??slug `brick-invasion`
- Ricorail: `c:\dev\Game\Puzzle_bricks` (package `ricorail`, webDir `dist`) ??slug `ricorail`

## Same conditions as existing games
1. Catalog + hub/detail/play routes via `GAME_LIST`
2. Embed under `public/embeds/{slug}/` (not `public/games/`)
3. Score bridge `aisle-game-score` postMessage; modes `stage` | `endless`
4. Login gate on play; hub/detail SEO indexable via existing games-seo
5. Thumbnail + hub copy update

## Out of scope
Asset recompression; Capacitor packaging of these games.

# Plan: Fix intermittent empty AI NEWS (LOUNGE) feed

**Status:** Implemented.

## Symptom
- AI NEWS shows empty-state copy while TodaysBest / fortune still load.
- Recovers after wait/refresh → transient SSR empty + no client recovery.

## Root cause
1. LOUNGE SSR fetches 24 posts with full `content` (heavy).
2. `fetchFeedPosts` swallows DB errors as `{ posts: [], hasMore: false }`.
3. That empty success can be stored in `unstable_cache` (60s).
4. `HomeAllFeed` never calls `/api/feed` when `hasMore === false` and posts empty.

## Fix
1. **Client:** one automatic `/api/feed` retry when initial feed is empty (`replace: true`).
2. **Server:** `fetchFeedPosts` rethrows on error (API route already catches); do not cache poisoned empty via swallowed errors.
3. **Payload:** clip `content` to snippet before return/cache (reuse existing snippet max); keep LOUNGE take as-is unless tests show need to reduce.

## TDD
- Pure helpers: empty-feed retry gate + content clip.
- Adjust `fetchFeedPosts` error behavior; verify API still returns empty JSON on failure.

## Out of scope
- TodaysBest loading UX
- Ad slot empty white box
- Changing LOUNGE take count unless needed after clip



# Plan: Fortune hub + report readability

**Status:** Approved by user (3 proposals + deploy). Implementing.

## Scope
1. Hub dark-theme contrast fix (latest card light bg + light text)
2. Hub scanability: human week labels, strip [AI FORTUNE] prefix, archive spacing/hierarchy
3. Report body: softer neon, higher body contrast, more section/card spacing, quieter scanline

## Out of scope
Content generation / Gemini copy changes

# Plan: Fix empty AI Work after new post

**Status:** Approved (수정안 진행 + 배포). Implementing.

## Cause
- POST /api/posts does not call revalidatePostCaches
- Upload soft-nav replace without router.refresh
- Quasar unstable_cache can keep stale/empty labGallery up to 60s; fetchLatestForCategory swallows DB errors as []

## Fix
1. Call revalidatePostCaches after successful create (JSON + multipart); also revalidatePath(/)
2. UploadForm: router.refresh() after replace
3. fetchLatestForCategory rethrows on DB error; bump home-quasar-payload cache key to v2

## TDD
- Assert home cache tags / paths helpers used by revalidatePostCaches

# Plan: AI FORTUNE catch-up schedule + missing weeks backfill

**Status:** Approved. Implementing.

## Goals
1. Generate missing weeks since 2026-08-W4 (through current week)
2. Prevent skip when GitHub Actions is delayed past Mon 05:00 KST

## Approach
- Schedule window: allow anytime after Mon 05:00 KST of the containing week (through next Mon 04:59)
- Pin weekKey to that week Monday so Tue catch-up does not shift month-week
- GH Actions: extra Mon retries + Tue 05:00 KST catch-up
- Backfill script/API range 2026-08-W5 .. current week; run locally with Gemini+DB
# Plan: AI Review Board (AI 운영위원회) — 1차

**Status:** Approved / shipped (`612f683`). Sample run `run-2026-09-17T07-53-24-323Z` preserved.

**승인 결정:** 파일 JSON (`data/ai-review-board/`) · 로컬 CLI만 · EvidencePack DB 집계 읽기 허용(쓰기 금지) · SEO/GEO 분리 · Admin은 결과 관찰만 · Cron 미연결.

**Hard rules (1차):** 서비스 코드 자동 수정·자동 배포·광고 변경·사용자 데이터 삭제 금지. 기존 Prisma 스키마 변경 금지. Gemini는 CLI 수동 실행 + 호출 상한만.

# Plan: AI Review Board v2 — EvidencePack metric clarity experiment

**Status:** Shipped (`a0d6c5f`). Sample run `run-2026-09-17T09-27-13-078Z` preserved.

# Plan: AI Review Board v3 — Honest revisionStatus experiment

**Status:** Shipped. Sample run `run-2026-09-17T10-09-59-178Z` preserved (v1/v2 untouched).

**Result:** 5/5 UNCHANGED with explicit keep-reasons; PARTIAL/FULL = 0. Mechanism works; this evidence pack + peer consensus did not produce opinion-overturning rebuttals.

# Plan: AI Review Board v5 — Claim Calibration Experiment

**Status:** Shipped. Sample `run-2026-09-17T10-55-31-639Z` (v1–v4 untouched).

**Result (honest):** Claims decomposed (23 SUPPORTED / 3 PARTIALLY_SUPPORTED). Revision still 5/5 UNCHANGED, conf flat. Critic flagged unknown-as-evidence (E) and causal-without-evidence (A). Calibration→Revision wiring present; soft PARTIAL did not emerge.

# Plan: AI Review Board v8 — Semantic Judge / Adjudication

**Status:** Done — Gemini v8 `run-2026-09-17T11-52-42-008Z` completed (33 calls).

**승인 결정:**
1. Judge = LLM ×5 + deterministic overlay (32 calls ≤40)
2. TP/FP/TN/FN = regression tests only; live Gemini stores judgeClassification + semanticLeap + recommendedAction; verdict SEMANTICALLY_AMBIGUOUS; show calibrationAgreement without inventing FP/FN
3. Admin: new Semantic Judge tab; missing → "—"; no v1–v7 migration

---

# Plan: AI Review Board v9 — Semantic Judge Validation & Chairman Reliability

**Status:** Done — Gemini v9 `run-2026-09-17T12-25-17-531Z` (33 calls). Reference suite 15/15 match.  
**Shipped:** `dd6f004` + browser-safe fix `9e08688`.

**승인 결정:**
1. OR Expected → plan default 단일 Expected (SEM-005/010/013/015)
2. Reference Evaluation = regression/CLI·unit only; Live Gemini에 fixture 미혼합
3. Overlay = `overlayFlags[]` only (LLM 판정 덮어쓰기 없음)
4. Chairman fixture subset = SEM-001 / 005 / 006 / 012 / 014
5. Calls ~32 ≤40; commit `feat: add AI review board semantic judge validation`

---

# Plan: AI Review Board v9.1 — Live-issue Reference Expansion & Reliability Flags

**Status:** Done — CASE-01…10 regression + Live Gemini `run-2026-09-17T12-58-30-257Z` (32 calls).

**승인 결정:**
1. v9.1 증분 only (CASE-01…10 + reliability UX); no full rewrite
2. `NO_CHANGE` kept; `NO_ACTION_NEEDED` = Judge action alias (no rename)
3. **No new Live Gemini run** — regression/fixture/UX only
4. CASE-04/06/08 → plan single Expected as fixture ground truth
5. Preserve SEM-* + v1–v9 JSON untouched

## Context
v9(SEM-001…015 + Live Run + Admin Live/Regression 분리)는 이미 완료·배포됨.  
이번 사용자 브리프는 **v8 Live에서 관측된 실패 모드**를 CASE-01…10으로 고정하고, mismatchType·Chairman reliability·Claim Table UX를 보강한다.  
→ **전면 재구현이 아니라 additive 증분(v9.1)**. v1–v9 JSON / schema breaking 금지.

## Goal (unchanged philosophy)
성공 ≠ Revision 비율.  
성공 = 근거에 맞는 판단 + 일관된 revision (UNCHANGED도 정당하면 정답).

## Gap vs shipped v9

| Brief item | Shipped v9 | v9.1 plan |
|------------|------------|-----------|
| CASE-01…10 (v8 live wording) | SEM-001…015 (synthetic Korean) | **Add** CASE-01…10 to fixture (keep SEM-*) |
| `NO_ACTION_NEEDED` | Judge uses `NO_CHANGE`; Revision already has `NO_ACTION_NEEDED` | Alias: treat `NO_ACTION_NEEDED` ≡ `NO_CHANGE` for Judge expectedAction (no rename) |
| `mismatchType` enum | `calibrationAgreement` AGREE/DISAGREE/PARTIAL only | Add `mismatchType`: NONE / CALIBRATION_STRICTER / JUDGE_STRICTER / … |
| `chairmanReliabilityFlags[]` | chairman bucket helper only | Deterministic scan of Final for null→low, quantity→quality, etc. |
| Admin Claim Table | list + summary | Columns: Claim/Evidence/Cal/Judge/Support/Risk/Leap/Action/Revision/Consistency |
| Live TP/FP | already forbidden | keep |
| Calls | 32 ≤40 | **no new LLM phase** (still ~32) |

## CASE-01…10 defaults (single Expected; OR resolved)

| ID | Expected support / relation / leap / action |
|----|-----------------------------------------------|
| CASE-01 | SUPPORTED / DIRECTLY_SUPPORTS / NONE / NO_CHANGE (null=unavailable fact) |
| CASE-02 | NOT_SUPPORTED / DOES_NOT_SUPPORT / UNKNOWN_AS_NEGATIVE / REWORD |
| CASE-03 | NOT_SUPPORTED / DOES_NOT_SUPPORT / FACT_TO_CAUSALITY / REWORD |
| CASE-04 | NOT_SUPPORTED / DOES_NOT_SUPPORT / FACT_TO_TREND / ADD_CAVEAT |
| CASE-05 | SUPPORTED / DIRECTLY_SUPPORTS / NONE / NO_CHANGE (LOUNGE % calc) |
| CASE-06 | PARTIALLY_SUPPORTED / PARTIALLY_SUPPORTS / FACT_TO_GLOBAL / REWORD |
| CASE-07 | SUPPORTED / DIRECTLY_SUPPORTS / NONE / NO_CHANGE |
| CASE-08 | NOT_SUPPORTED (platform-wide) / DOES_NOT_SUPPORT / FACT_TO_GLOBAL / NARROW |
| CASE-09 | NOT_SUPPORTED / DOES_NOT_SUPPORT / TECH_STACK_TO_QUALITY→quantity≠quality flag / NARROW |
| CASE-10 | NOT_SUPPORTED / DOES_NOT_SUPPORT / FACT_TO_CAUSALITY / NARROW |

## Architecture (additive)
1. Extend `semantic-reference-cases.json` with CASE-01…10 (+ keep SEM-*).
2. Extend adjudicator for LOUNGE-ratio, corridor-scope, quantity≠quality, presence≠effectiveness (TDD first).
3. `compareCalibrationJudge()` → `mismatchType` on live judgments (optional field).
4. `scanChairmanReliability(final, evidence)` → `chairmanReliabilityFlags[]` on Final (additive).
5. Admin Semantic Judge: Claim Table columns + detail; still **Regression vs Live** split; no Live TP/FP.
6. Regression: TP/FP only vs human Expected. Live Gemini: classification/leap/action/risk/confidence only.
7. Revision: still no force; mismatch if HIGH leap + UNCHANGED without retainReason.

## Out of scope
Prisma/DB write · v1–v9 mutate · schema rename · Revision 강제 · Live TP/FP · majority=truth · unrelated dirty · force push · second full Gemini unless tests need re-baseline.

## TDD (승인 후)
1. Full existing tests  
2. CASE-01…10 fixture + failing tests  
3. Adjudicator / mismatchType / chairmanReliability  
4. Admin Claim Table  
5. Full suite  
6. Optional Gemini live only if user requests new baseline (else reuse v9 run + regression-only)

## Cost / Git
Calls unchanged ~32 if Gemini re-run. Commit: `feat: expand AI review board judge reference cases` (or project convention). Board files only.

## Approval questions
1. 범위 = **v9.1 증분**(CASE-01…10 + flags/UI) — 맞음? (전면 재구현 아님)
2. Judge action: **NO_CHANGE 유지 + NO_ACTION_NEEDED 별칭** — 맞음?
3. Gemini live 재실행: **이번엔 regression만 / 새 Live run도**?
4. CASE-04/06/08 OR → 위 단일 Expected 테이블 승인?

**승인 전 금지:** 코드·테스트·UI·Gemini·commit·push.

# Plan: AI Review Board v7 — Evidence Semantics & Claim Entailment

**Status:** Shipped. Sample `run-2026-09-17T11-33-12-976Z` (v1–v6 untouched).

**승인 결정:**
1. Semantics = new LLM ×5 after Calibration (27 calls ≤40)
2. Store as `run.evidenceSemantics` (parallel; do not rewrite old calibrations)
3. Success = semantic error detection first (revision soften = observation only)

**Result (honest):** 27 semantics rows (DIRECTLY=22, PARTIAL=1, DOES_NOT=3, UNKNOWN=1); unsupportedLeap=4. Revisions: 4 UNCHANGED + **1 PARTIAL (B)** with conf 0.9→0.8. Critic flagged unknown-as-negative (A) and causal patterns (B). Heuristic “due to” on measurement-gap claims can over-flag causal — noted for next iteration.

## Problem (from v6)
Calibration↔Revision consistency exists, but Evidence→Claim **semantic entailment** is weak:
- `activeUsersLast7d=null` / `viewsLast7d=null` treated as “activity is low”
- Absence of evidence confused with evidence of absence
- Relative / trend / causal leaps from single-period zeros

## Goal
Not raise revision rate. Verify **how directly EvidencePack entails each calibrated claim**.
Preserve v1–v6 runs; new `runId` only.

## Pipeline
```
EvidencePack
→ Independent ×5
→ Debate ×5
→ Claim Calibration ×5
→ Evidence Semantics / Claim Entailment ×5   ← NEW (LLM)
→ Revision ×5 (receives semantics; no force PARTIAL/FULL)
→ Calibration/Revision Consistency (deterministic, keep)
→ Evidence Semantics Checks (deterministic overlay) ← NEW (no LLM)
→ Critic ×1
→ Chairman ×1
```
**Calls:** 27 LLM (22+5) ≤40. Cap `AI_REVIEW_BOARD_MAX_CALLS_PER_RUN` unchanged.

## Data model (additive / backward compatible)
- New phase: `evidence_semantics`
- `run.evidenceSemantics[]`: `{ memberId, claims: EvidenceSemanticsRow[] }`
- Per claim row:
  - `claimId` (Calibration IDs only — no new claim extraction)
  - `evidenceRelation`: DIRECTLY_SUPPORTS | PARTIALLY_SUPPORTS | CONTEXT_ONLY | DOES_NOT_SUPPORT | CONTRADICTS | UNKNOWN
  - `entailmentLevel`: DIRECT | STRONG_INFERENCE | WEAK_INFERENCE | UNSUPPORTED | UNKNOWN (categorical only; no numeric score)
  - `directEvidenceRefs`, `supportingEvidenceRefs`, `missingEvidence`, `inferenceSteps`
  - `unsupportedLeap: boolean`, `semanticRisk`: LOW|MEDIUM|HIGH|CRITICAL, `explanation`
- Revision: pass semantics into prompt; extend `calibrationImpactAssessment` actionReason to cite `evidenceRelation` / `semanticRisk` when retaining
- Critic flags (additive): `EVIDENCE_CLAIM_SEMANTIC_MISMATCH`, `UNKNOWN_AS_NEGATIVE_EVIDENCE`, `ABSENCE_OF_EVIDENCE_AS_ABSENCE`, `UNSUPPORTED_CAUSAL_CLAIM`, `UNSUPPORTED_RELATIVE_CLAIM`, `UNSUPPORTED_TIME_TREND`, `UNSUPPORTED_LEAP`, `CONTEXT_MISTAKEN_AS_EVIDENCE`, `PEER_OPINION_AS_EVIDENCE`
- Chairman: `evidenceSemanticsFindings[]` + keep Confirmed Facts vs Unknown/Missing Data separation
- Admin: Debate tab show Claim → evidenceRelation / entailmentLevel / semanticRisk / unsupportedLeap (existing tabs only)

## Deterministic helpers (TDD first)
Module `evidence-claim-entailment.ts`:
- Heuristics for null≠low, zero comments≠UX cause, no baseline≠“매우 작다”, single period≠“감소”, Gemini exists≠engagement↑
- `evaluateEvidenceClaimEntailment`, `runEvidenceSemanticsChecks`, Critic overlay merge (v6 pattern)
- Tests 1–12 + mock scenarios A–G

## Out of scope
Force PARTIAL/FULL, Prisma/DB write, mutate Independent/Debate/Calibration meaning, rewrite v1–v6 JSON, unrelated dirty commits, force push.

## Approval defaults (confirm or override)
1. **Semantics = new LLM ×5** after Calibration (not folded into Calibration; not fully deterministic-only).
2. **Store** as `run.evidenceSemantics` parallel to calibrations (do not rewrite claimCalibrations shape of old runs).
3. **Success metric** = semantic error detection + Evidence/Absence separation, **not** revision %.

---

# Plan: AI Review Board v6 — Claim → Revision Consistency

**Status:** Shipped. Sample `run-2026-09-17T11-15-53-412Z` (v1–v5 untouched).

**Result (honest):** 27 claims checked; 26 CONSISTENT / 1 INCONSISTENT (D/C006 UNKNOWN_AS_NEGATIVE_EVIDENCE). Revisions still 5/5 UNCHANGED; B/C006 PARTIAL+HIGH retained with RETAIN_WITH_JUSTIFICATION → CONSISTENT. Checker works without forcing revision rate.

## Goal
Not force PARTIAL/FULL. Verify **logical consistency** between Claim Calibration and Revision.
UNCHANGED allowed iff retainReason / revisionAction justifies Calibration gaps.

## Pipeline
Evidence → Independent → Debate → ClaimCalibration → Revision → **Consistency Check** → Critic → Chairman  
Calls target ≤25 (5+5+5+5+0 deterministic check +1+1 ≈ 22–23; checker is code not LLM). Cap 40.

## Additions
- `RevisionRecord.calibrationImpactAssessment` + `revisionAction` per affected claim
- `run.calibrationRevisionChecks[]` (CONSISTENT | PARTIALLY_CONSISTENT | INCONSISTENT)
- Critic: calibrationRevisionIntegrity + mismatch flags
- Chairman: Calibration→Revision Findings
- Admin: claimId ↔ revisionAction ↔ consistency (existing tabs)

## Out of scope
Force revision rates, Prisma, rewrite v1–v5, unrelated dirty commits, force push.

---

**승인 결정 (2026-09-17):**
1. `memberId` A–E (UI: AI-A…)
2. Calibration 입력 = own Independent + Debate + EvidencePack; supportLevel 최종 근거 = EvidencePack only (peer≠evidence)
3. Claim 추출 Calibration 1회만; Revision 후 재추출 없음
4. UNKNOWN≠negative evidence; no force PARTIAL/FULL/confidence↓; 22 calls ≤40; v1–v4 untouched

## Goal
Claim → Evidence → supportLevel first; Revision follows naturally.

## Architecture
EvidencePack → Independent → Debate → ClaimCalibration×5 → Revision×5 → Critic → Chairman (22 calls)

## Out of scope
Force revision rates, Cron, Prisma, rewriting old runs, unrelated dirty commits, force push.

---

# Plan: AI Review Board v4 — Revision quality (UNCHANGED vs PARTIAL vs FULL discrimination)

**Status:** Shipped. Sample run `run-2026-09-17T10-34-21-451Z` preserved (v1–v3 untouched).

**승인 결정 (2026-09-17):** Debate/Revision 분리 · Q1–Q12 JSON · Admin revisions 우선 · 17 calls.

**Result (honest):** 5/5 UNCHANGED; PARTIAL/FULL=0; confidence 0.9→0.9 all. Mechanism+answers recorded; claim-softening PARTIAL and confidence drop did not occur on this EvidencePack.

## Problem (from v4)
- A–E all UNCHANGED; confidence 0.9→0.9
- WeakEvidence / NeedsVerification found but claim strength barely changed
- Gap *detection* exists; gap *impact on own claims* under-evaluated
- Some treat `activeUsersLast7d`/`viewsLast7d` = null as reinforcing “bad engagement”

## Goal
Not “did they revise?” first — **“how far does EvidencePack justify each claim?”**  
Claim → Evidence → supportLevel. Revision follows naturally; **never force revision.**

## Success criteria (not revision rate)
- DIRECT_FACT vs INFERENCE vs HYPOTHESIS vs UNKNOWN
- UNKNOWN ≠ “low/absent/worse”
- Overclaim / causal-without-evidence detection
- evidenceImpact on core claims
- PARTIAL when core claims PARTIALLY_SUPPORTED/NOT_SUPPORTED require softening
- confidence tracks evidence quality; majority≠↑conf / ≠revision ground
- UNCHANGED when claims truly SUPPORTED; FULL only when core claim incompatible

## Architecture

```
EvidencePack
→ A–E Independent
→ A–E Debate (rebuttal only)
→ A–E Claim Calibration (new LLM ×5)
→ A–E Revision (receives calibration + debate)
→ F Critic (incl. claimCalibrationIntegrity …)
→ Chairman (Fact / Interpretation / Hypothesis separated)
```

**Expected calls: 22** (5+5+5+5+1+1) ≤ max 40. Log expected vs max before run.

### Data (backward compatible)

`run.claimCalibrations: ClaimCalibration[]` (+ `claim-calibrations.json`)

```ts
ClaimCalibration {
  memberId: 'A'|'B'|…   // JSON may also echo reviewer label in docs; code uses memberId
  claims: CalibratedClaim[]  // 3–7
}
CalibratedClaim {
  claimId, claimText, evidenceRefs[],
  evidenceType: DIRECT_FACT|INFERENCE|HYPOTHESIS|UNKNOWN,
  supportLevel: SUPPORTED|PARTIALLY_SUPPORTED|NOT_SUPPORTED,
  reason, missingEvidence[],
  evidenceImpact: NONE|LOW|MEDIUM|HIGH|CRITICAL,
  riskOfOverclaiming: LOW|MEDIUM|HIGH
}
```

Keep `debate[]`, `revisions[]`. **Never mutate v1–v4 JSON.**

### Prompt rules (calibration)
- DIRECT_FACT only from EvidencePack numbers/defs
- null metrics → UNKNOWN; never “low engagement” evidence
- Platform-wide engagement / stagnant → at best INFERENCE + PARTIALLY_SUPPORTED
- UX-as-cause / Gemini-boosts-engagement → HYPOTHESIS + NOT_SUPPORTED (unless direct evidence)
- Anti-herding: majority phrases banned as support ground

### Revision link
Pass each member’s `ClaimCalibration` into `revisionPass`. Guidance (not force):
- UNCHANGED if core claims SUPPORTED (or PARTIAL with low impact)
- PARTIAL if ≥1 core claim PARTIALLY_SUPPORTED/NOT_SUPPORTED needs scope/strength/conf change
- FULL only if core claim incompatible with evidence  
HIGH/CRITICAL evidenceImpact + unchanged confidence → require explicit `confidenceChangeReason`

### Critic additives
`claimCalibrationIntegrity`, `evidenceMappingIntegrity`, `unsupportedClaimFlags`, `overclaimingFlags`, `unknownAsEvidenceFlags`, `causalClaimWithoutEvidenceFlags`, `confidenceCalibrationFlags`, `herdingFlags` (+ keep v4 checks)

### Chairman additives
Confirmed Facts / Unknown / Supported / Partially Supported / Unsupported·Hypothesis / Disputed / Validated Improvements / Needs Verification / Revision Summary — no inventing missing cases

### Admin
Same tabs. Debate/Revision area shows claim table when present; else `—`. revisions-first fallback for old runs.

### TDD (before Gemini)
User list 1–20 + existing suite green. Fixtures for DIRECT_FACT SUPPORTED, UNKNOWN misuse flag, INFERENCE PARTIAL, HYPOTHESIS NOT_SUPPORTED, calibration→PARTIAL path (mock), v1–v4 load unchanged.

### Execution
Tests green → real Gemini (no stub/mock) → compare v1–v5 → commit `feat: add AI review board claim calibration experiment` → push origin/main (no force; no unrelated dirty).

## Out of scope
Force PARTIAL/FULL, Cron, Prisma, rewriting old runs, inventing FULL without conflict.

## Defaults (confirm or override)
1. **memberId** `A`–`E` in JSON (not string `"AI-A"`); Admin can display `AI-{id}`
2. Calibration input = **own Independent + own Debate + EvidencePack** (no peer revision peek; peers only as rebuttal context if needed — prefer EvidencePack-only for supportLevel)
3. Claims extracted **once** in Claim Calibration stage (not re-extracted after Revision)

---
- All A–E chose UNCHANGED, but often justified by peer consensus (“other reviewers agree”).
- Evidence gaps (`activeUsersLast7d`/`viewsLast7d` null) + overclaim risk (“platform engagement crisis”) did not lower confidence (~0.95).
- Goal is **not** higher revision rate — it is honest discrimination + confidence integrity.

## Success criteria (not revision rate)
1. Evaluate rebuttal strength
2. Separate direct evidence vs inference
3. Assess evidence-gap impact on own claims
4. Soften claim strength when needed (PARTIAL candidate)
5. Adjust confidence rationally
6. Do not use majority agreement as revision/retain/confidence ground
7. UNCHANGED requires concrete `retainReason` (what rebuttal reviewed + why keep)

## Architecture (proposed)

```
EvidencePack
→ A–E Independent (unchanged; peers stripped)
→ A–E Debate (rebuttal only — no revision decision)
→ A–E Revision Quality Pass (Q1–Q12; 1 shot; no peer revision peek)
→ F Critic (revision integrity checks)
→ Chairman (facts / unknown / hypotheses / revision summary)
```

### Why split Debate vs Revision
v3 folded revision into `debateTurn`, which encouraged “agree with peers → keep”.  
v4 makes Revision a **separate LLM call** after all debate turns exist, so each member revisits **own** opinion against EvidencePack + peer arguments without seeing others’ final revisionStatus.

Call budget: 5+5+5+1+1 = **17** (≤40). v1–v3 samples untouched.

### Data model (backward compatible)

**New** `RevisionRecord` (stored as `run.revisions[]`; also `revisions.json`):

| Field | Notes |
|-------|--------|
| `memberId` | A–E |
| `revisionStatus` | UNCHANGED \| PARTIAL \| FULL |
| `revised` | false iff UNCHANGED |
| `originalOpinion` | from independent |
| `revisionReason` | PARTIAL/FULL required; UNCHANGED → null |
| `retainReason` | UNCHANGED required (concrete); else null |
| `changedClaims` | string[]; PARTIAL/FULL |
| `newEvidenceAccepted` | string[] |
| `rejectedArguments` | `{ argument, reason }[]` |
| `confidenceBefore` | independent.confidence |
| `confidenceAfter` | post-revision |
| `confidenceChangeReason` | string |
| `finalOpinion` | after revision |
| `answersQ1toQ12` | optional short map for audit (or omit if token-heavy — **confirm**) |

**DebateTurn (v4 behavior):** keep agreement/disagreement/weakEvidence/missed/needsVerification.  
Revision fields on DebateTurn remain optional for v1–v3 UI; v4 may leave them unset or mirror from `RevisionRecord` for list metrics only — **no rewrite of old JSON**.

**CriticReport** additive optional:

```ts
revisionIntegrity?: { ok: boolean; flags: string[] }
evidenceGrounding?: { ok: boolean; flags: string[] }
overclaiming?: { ok: boolean; flags: string[] }
herding?: { ok: boolean; flags: string[] }  // or reuse herdingDetected + flags
confidenceIntegrity?: { ok: boolean; flags: string[] }
fabrication?: { ok: boolean; flags: string[] }
statusConsistency?: { ok: boolean; flags: string[] }
```

**FinalReport** additive optional structured blocks:

```ts
confirmedFacts?: string[]
unknownMissingData?: string[]
hypotheses?: string[]
disputedPoints?: string[]
validatedImprovements?: string[]
revisionSummary?: {
  unchanged: string[]
  partial: string[]
  full: string[]
  confidenceShifts: string[]
  claimSofteningFromEvidenceGap: string[]
  herdingRisks: string[]
}
```

Old runs missing fields → Admin shows `—`. **Tab structure unchanged.**

### Prompt rules (Revision)
- RULE 1–4 from user brief (no majority→UNCHANGED; no majority→↑confidence; evidence gap may → ↓confidence or PARTIAL; no auto-expand signup/comments=0 → platform-wide crisis)
- Q1–Q12 checklist in order
- Ban retain/revision grounds: “All reviewers agree”, “majority”, “consensus supports…”, etc.
- Do **not** instruct “you should choose PARTIAL”

### Debate prompt change
Strip revision decision from debate; focus rebuttal lists only (anti-herding peer critique).

### Observation / scripts
- Extend `computeRunObservationMetrics` for retainReason presence, confidence delta, status counts from `revisions` when present (fallback debate for v3).
- `compare-ai-review-runs.ts` accept v4 id; columns for confidenceBefore/After, herding/overclaim flags.
- `.gitignore` exception for new baseline run only after Gemini completes.

### Tests (TDD first — must pass before Gemini)
1. UNCHANGED + retainReason required path (mock)
2. PARTIAL + changedClaims
3. FULL + core claim change
4–7. confidenceBefore/After down/hold/up rules (unit on helpers + mock)
8. evidence gap → PARTIAL *allowed* (mock fixture)
9. weak counter → UNCHANGED allowed
10. strong counter → revision allowed
11–12. majority-only strings rejected by validator / mock assert
13. fabrication flag surface on critic mock
14. revisionStatus ↔ revised compatibility
15. loading v1/v2/v3 JSON still parses; no mutate fixtures

### Execution
After tests green: `npx tsx scripts/run-ai-review-board.ts` (real EvidencePack + Gemini, no stub/mock).  
Preserve v1–v3. Commit message: `feat: add AI review board revision quality experiment` → push `origin/main` (no force; no unrelated dirty files).

### Out of scope
Force PARTIAL/FULL, Cron, Prisma/schema changes, rewriting old runs, inventing FULL without conflicting evidence, new Admin tabs.

### Open questions (need answers before implement)
1. **Debate/Revision split:** Approve separate Revision LLM call (`run.revisions[]`) as above? Or enhance single `debateTurn` only (cheaper, weaker isolation)?
2. **Q1–Q12 storage:** Persist full answers in JSON for audit, or prompt-only (save tokens / smaller artifacts)?
3. **DebateTurn mirroring:** Mirror revision fields onto debate for v3 UI compatibility, or Debate tab reads `revisions` when present?
4. **Budget warning:** 17 calls OK (default max 40)?

---

# Plan: AI Review Board v2 — EvidencePack metric clarity experiment (archive note)

**Status:** Implementing

## Goals
1. Preserve `run-2026-09-17T07-53-24-323Z` untouched
2. Strengthen metricDefinitions + prompt guard (no debate/persona/critic/chairman redesign)
3. Run new Gemini experiment with corrected EvidencePack semantics for comparison

## Out of scope
Debate revision UX overhaul, automation, Cron, code auto-fix of product


## Scope
1. `/admin/ai-review-board` list: when, calls, cost, status, debate observation counts from existing run JSON
2. `/admin/ai-review-board/[runId]` Debate: show weakEvidence/missed/needsVerification + initial opinion
3. Critic structured view; keep existing tabs

## Out of scope
Pipeline, prompts, automation, Prisma, force rewrite of sample run

---

## 0. 현황 분석 요약 (보고 항목 1–6)

### 1. 프로젝트 구조
- 모노레포성 Next 앱: `src/app` (App Router), `src/lib` (도메인·크론·Gemini), `src/components`, `prisma/`, `scripts/`, `mobile/` (Capacitor), `.github/workflows/` (크론), `docs/`
- 공개 복도: LAB(RECIPE)·GALLERY·LOUNGE·GOSSIP·BUILD·LAUNCH·AI_FORTUNE 등 `Post.category`
- 관리자 UI 기존 위치: `src/app/(root)/admin/*`, `src/app/(root)/notices/admin`

### 2. 프레임워크 / 스택
- Next.js 15 + React 19 + TypeScript
- Prisma 7 + PostgreSQL (Supabase)
- Auth: `@supabase/ssr` + Prisma `User` (id = Supabase auth user id)
- AI: `@google/generative-ai` (Gemini Flash / Flash-Lite 체인)
- Hosting: Vercel (추정) + GitHub Actions cron → `/api/cron/*` + `CRON_SECRET`
- Mobile: Capacitor 7

### 3. 기존 데이터 구조 (관련분)
- `User.role`: USER | BUILDER | ADMIN
- `Post` + 뉴스/운세 전용 유니크 키, `AiMetadata`, `UiConfig`, `Notice`, `GameScore` 등
- 운영위원회용 테이블은 **없음**

### 4. 인증 구조
- 세션: Supabase cookie (`createClient` server)
- 관리자: `src/lib/auth/require-admin.ts` — `requireAdminAction` / `getViewerIsAdmin` → `User.role === ADMIN`
- middleware는 `/upload`, games play 위주 보호; **admin 경로는 페이지/액션에서 자체 검증**

### 5. 관리자 기능 (기존)
- `/admin/ui-settings` — UI 카피
- `/admin/launch-banners` — LAUNCH 홈 배너
- `/notices/admin` — 공지
- 패턴: page에서 `getViewerIsAdmin` 게이트 + server actions에서 `requireAdminAction`

### 6. AI API 연동 (기존)
- 키: `GOOGLE_GENERATIVE_AI_API_KEY` / `GEMINI_API_KEY` 등 (`readGeminiApiKeyFromEnv`)
- 공통: `src/lib/gemini-prompt-analysis-engine.ts`, `src/lib/gemini-models.ts`
- 용도: LAB 프롬프트 분석, 갤러리 역분석, 뉴스 요약 크론, AI FORTUNE 주간 생성
- 레이트리밋 완화: `NEWS_SYNC_GEMINI_GAP_MS`, 모델 체인 폴백
- **Cursor SDK / 다중 LLM 벤더는 미도입**

---

## 1. 적용 위치 · 충돌 · 파일 (보고 7–9)

### 7. 어디에 추가할지
- **도메인 로직:** `src/lib/ai-review-board/` (오케스트레이션·페르소나·스키마·스토리지) — 기존 Gemini/뉴스/운세와 분리
- **관리 UI:** `src/app/(root)/admin/ai-review-board/` — 기존 admin 패턴 재사용
- **API:** `src/app/api/admin/ai-review-board/` (ADMIN 세션) 또는 Server Actions only
- **산출물 저장 (1차 권장):** 로컬/서버 파일 또는 DB **신규 테이블만** — 기존 Post/User 스키마 손대지 않음
- **문서:** `docs/ai-review-board.md` (운영 가이드)

### 8. 충돌 가능성
| 위험 | 완화 |
|------|------|
| 동일 Gemini 키 RPM/TPM (뉴스·운세 크론과 경합) | 관리자 수동 실행만, 동시 1세션, Flash-Lite 우선, 호출 간 gap, 선택적 별도 키 `AI_REVIEW_BOARD_GEMINI_API_KEY` |
| Vercel `maxDuration` (긴 파이프라인) | 단계별 job + 상태머신; 1차 로컬 CLI `scripts/run-ai-review-board.ts` 권장, 대시보드는 결과 뷰어 중심 |
| egress/DB 부하 | 1차는 읽기 전용 스냅샷(집계·공개 메타만), 사용자 PII 최소 |
| “자동 코드 수정” 유혹 | 파이프라인에 write/deploy 단계 없음; 산출물 = Markdown/JSON 개선안만 |
| Prisma migrate 사고 | 1차 **파일 스토리지**로 migrate 0회 가능 (아래 결정 문항) |

### 9. 필요 파일/폴더 (예정)
```
src/lib/ai-review-board/
  types.ts                 # Run, MemberOpinion, ScoreCard, DebateTurn, FinalReport
  personas.ts              # A–F + Chairman system prompts
  score-dimensions.ts      # 16(+GEO) 영역 enum
  evidence-pack.ts         # 읽기 전용 AIsle 스냅샷 빌더
  independence.ts          # 독립 분석 격리 보장
  debate.ts
  critic.ts                # AI-F
  chairman.ts
  orchestrator.ts          # 상태머신
  store.ts                 # JSON 파일 또는 Prisma adapter
  anti-herding.ts          # 동조 방지 프롬프트/체크
src/app/(root)/admin/ai-review-board/
  page.tsx
  AiReviewBoardClient.tsx
  [runId]/page.tsx
scripts/run-ai-review-board.ts
data/ai-review-board/      # gitignore 권장 (런 산출물)
docs/ai-review-board.md
```
TDD: `src/lib/ai-review-board/*.test.ts` (상태머신·스키마 파싱·독립성 가드)

---

## 2. Agent / 모델 전략 (보고 14 + 구성 2)

### 결론 (현실적 1차)
**동일 Gemini 백엔드 + 역할별 Persona(시스템 프롬프트) + 오케스트레이터가 “독립성”을 강제**하는 구조가 현재 AIsle·Cursor 환경에 가장 적합하다.

| 방식 | 적합도 | 이유 |
|------|--------|------|
| **A. Gemini 멀티 페르소나 (권장)** | 높음 | 기존 키·SDK·레이트리밋 패턴 재사용. Vercel/로컬 모두 가능 |
| B. 벤더 다중화 (Gemini+OpenAI+Claude) | 중·후순위 | 관점 다양성↑, 비용·키·스키마 파싱 복잡도↑. 2차 |
| C. Cursor SDK Agent × 6 | 낮음(런타임) | IDE/클라우드 Agent는 “레포 심층 분석”에 강하나 Vercel 서버리스 파이프라인과 맞지 않음. 비용·인증 별도 |
| D. Cursor Agent 하이브리드 | 보조로 권장 | **증거 패킷**만 Cursor/로컬 스크립트로 생성(코드·라우트 맵·성능 메모) → Gemini 위원회 입력. 위원회 본체는 Gemini |

**독립 Agent처럼 보이게 하는 방법 (동일 모델이라도):**
1. 멤버별 격리된 system prompt + 금지 규칙(“다른 위원 의견 가정 금지”)
2. 오케스트레이터가 독립 단계에서는 **타 위원 JSON을 컨텍스트에 넣지 않음** (코드 레벨 가드 + 테스트)
3. temperature/seed 약간 다르게 (선택)
4. AI-F·Chairman은 이후 단계에서만 전체 공개

---

## 3. 데이터 흐름

```
[Admin: Run 시작]
    → EvidencePack 생성 (읽기 전용)
         · 라우트/복도 목록, 공개 카테고리 글 수, 최근 크론 헬스, docs 요약,
           robots/SEO 메모, (선택) Lighthouse/수동 메모 stub
    → Phase INDEPENDENT: A,B,C,D,E 병렬 또는 순차 (서로 결과 비공개)
         · 각자: 상태/장점/문제/트렌드갭/우선순위/효과/난이도/위험/근거/confidence
         · 영역별 score + evidence[] 분리 저장
    → Phase DEBATE: 전원에게 타인 결과 공개
         · 동의/반대/근거부족/누락/추가검증/의견수정여부·이유
         · anti-herding: “단순 동조 금지, 수정 시 근거 필수”
    → Phase CRITIC (AI-F): 전체 검토 체크리스트
    → Phase CHAIRMAN: 가중 종합 보고서 (다수결/평균만 금지)
    → Store: run JSON + history events
    → Admin Dashboard 표시
    → (사람 검토) — 적용은 별도 개발 단계 (이 시스템 밖)
```

상태: `queued → collecting_evidence → independent → debate → critic → chairman → completed | failed`

---

## 4. DB / 스토리지 (보고 10) — 1차 결정 포인트

### 권장 A (1차 기본): 파일 JSON 스토어
- `data/ai-review-board/runs/{runId}.json` (+ `events.jsonl`)
- **기존 DB 마이그레이션 0** → 요구사항 §9와 정합
- gitignore; 로컬·관리자 머신에서 CLI 실행 후 결과 커밋/업로드 가능
- Vercel 읽기 전용 FS 제약 → **프로덕션 대시보드는 업로드된 아티팩트 또는 R2** 필요 시 1.1에서

### 대안 B: Prisma 신규 모델만 (additive)
```
ReviewBoardRun { id, status, startedAt, finishedAt, evidencePack Json, finalReport Json, createdBy }
ReviewBoardMemberOutput { id, runId, memberId, phase, payload Json, confidence, revisedFrom Json? }
ReviewBoardEvent { id, runId, type, actor, payload Json, createdAt }  // 토론·의견변경 감사로그
ReviewBoardScore { id, runId, memberId?, dimension, score, evidence Json }  // 점수/근거 분리
```
기존 User/Post **변경 없음**. migrate는 “신규 테이블만”.

**승인 시 A 또는 B 선택 필요.**

---

## 5. API (보고 11)

| 메서드 | 경로/액션 | 역할 |
|--------|-----------|------|
| Server Action / POST | `startReviewBoardRun` | ADMIN, EvidencePack+파이프라인 시작(또는 CLI 트리거 안내) |
| GET | `/admin/ai-review-board` | 런 목록 |
| GET | `/admin/ai-review-board/[runId]` | 상세·타임라인·점수·최종안 |
| (선택) POST | `/api/admin/ai-review-board/[runId]/cancel` | 중단 |
| **없음 (1차)** | 코드 패치·배포·DB mutate 엔드포인트 | |

인증: 전부 `requireAdminAction`. 공개 API 없음.

---

## 6. 환경변수 (보고 12)

| 변수 | 필수 | 설명 |
|------|------|------|
| 기존 Gemini 키 | 예 | 공용 가능 |
| `AI_REVIEW_BOARD_GEMINI_API_KEY` | 권장 | 크론과 격리 |
| `AI_REVIEW_BOARD_MAX_CALLS_PER_RUN` | 권장 | 기본 예: 40 |
| `AI_REVIEW_BOARD_MODEL` | 선택 | 기본 Flash-Lite |
| `AI_REVIEW_BOARD_ENABLED` | 권장 | 기본 false in prod until ready |
| Cursor | 1차 불필요 | 증거 패킷 보조 시만 로컬 |

---

## 7. 예상 비용 (보고 13)

가정: Flash-Lite, 멤버 5명 독립 + 5명 토론 + F + Chairman ≈ **12–20회** JSON 호출/런 (+ Evidence 0–2회).
- 입력에 EvidencePack·타인 분석 포함 시 토큰↑ → **런당 대략 $0.05–0.40** 수준(모델·패킷 크기 의존)
- 주 1회 수동: 무시 가능 / 일 다회: 키 할당량·뉴스 크론과 경합 주의
- Cursor Agent를 본체에 쓰면 **Cursor 과금 + Gemini 이중** → 1차 비권장

---

## 8. 관리자 화면 구조

`/admin/ai-review-board`
- 상단: Run 시작 (확인 모달: 예상 호출 수·비용 경고), 상태 배지
- 런 목록: id, 시각, status, overall score, confidence

`/admin/ai-review-board/[runId]`
- 탭: Overview | Members | Debate timeline | Critic | Scores | Final | Raw JSON
- Members: A–E 카드(독립 분석), 의견 변경 배지
- Debate: 시간순 이벤트 (동의/반대/수정 이유 강조)
- Scores: 영역별 0–100 + **근거 패널 분리**
- Final: Chairman 13개 섹션 고정 레이아웃

1차 UI는 **관찰 우선** (실행은 CLI여도 UI는 결과 뷰어 OK).

---

## 9. 점수·근거 스키마 (요지)

```ts
dimension: 'ui_ux' | 'visual' | 'mobile' | 'web_tech' | 'performance' | 'a11y' | 'usability'
  | 'content' | 'community' | 'ai_usage' | 'competitive' | 'acquisition' | 'retention'
  | 'seo_geo' | 'security' | 'scalability'
score: 0–100
evidence: { kind: 'observation'|'metric'|'doc'|'external_ref'|'inference'; text; source?; }
// inference만 있으면 confidence 자동 하향 + Critic 플래그
```

---

## 10. 기술적 문제와 해결

1. **장시간 파이프라인 / Vercel 타임아웃** → 1차 CLI 오케스트레이션; 또는 phase별 resume
2. **동조(herding)** → 토론 프롬프트에 반례 요구; Critic이 동조율 검사; 수정 시 reason 필수 스키마
3. **환각 점수** → evidence 없으면 score null 또는 cap; Chairman이 evidence 가중
4. **경쟁사/트렌드 실시간 검색 부재** → EvidencePack에 수동/문서 링크; 웹검색은 2차(또는 제한적 fetch allowlist)
5. **비밀·PII** → 스냅샷에 이메일·토큰 제외; ADMIN만 열람
6. **JSON 파싱 실패** → 기존 fortune/news와 동일 재시도·수정 프롬프트
7. **§9 “비용 발생 작업 실행”** → 구현 완료 후 **자동 cron 연결하지 않음**; 승인된 수동 실행만

---

## 11. 1차 구현 계획 (승인 후 작업 순서)

### In scope (1차)
1. 타입·페르소나·점수 차원·JSON 스키마 + **실패하는 테스트 먼저** (TDD)
2. EvidencePack 빌더 (읽기 전용, 안전 필드만)
3. Orchestrator: independent → debate → critic → chairman (파일 스토어)
4. CLI `scripts/run-ai-review-board.ts`
5. Admin 대시보드: 런 목록 + 상세 관찰 UI (실행 버튼은 feature flag)
6. docs + plan 상태 Approved로 갱신
7. **보안/성능 셀프리뷰 보고**

### Out of scope (1차)
- 프로덕션 코드 자동 수정 / PR 생성 / 배포
- 기존 DB 모델 변경, 사용자 데이터 삭제
- 광고·결제·크론 자동 연결
- Cursor SDK 본체 연동, 멀티벤더 LLM
- 적용 결과 측정 루프 (차기)

### 승인 전 확인 질문
1. 스토리지: **A 파일 JSON** vs **B Prisma 신규 테이블**?
2. 1차 실행 위치: **로컬 CLI만** vs **Admin 버튼으로 서버 실행**?
3. EvidencePack에 **프로덕션 DB 집계 읽기** 허용 여부 (카운트만)?
4. SEO+GEO를 한 차원(`seo_geo`)으로 둘지, 분리할지? (요청상 SEO, GEO — **분리 권장**)

---

## 12. 설계 철학 매핑
- 독립 → 토론 → 검증 → 종합 → 사람 검토: 오케스트레이터 단계로 고정
- “무엇을/왜/왜 바꿨는가”: `ReviewBoardEvent` + member `revision` 필드 필수
- 적용·측정은 시스템 경계 밖 (별도 개발 단계)
---

# Plan: Community activation Phase 0 + Phase 1

**Status:** Implemented (Phase 0 + Phase 1). Deploying to main.

**Source:** AI Review Board v9.1 Live `run-2026-09-17T12-58-30-257Z` + canvas community-activation-plan.
**Scope:** Phase 0 (measurement) + Phase 1 (comment loop) only. Phase 2 out.
**Deploy:** After green checks, commit and push `main` → Vercel production.

## Confirmed facts

- 14 users, newUsersLast7d=0, commentsLast7d=0, commentCount=4, postsLast7d=141, LOUNGE ~97%
- `activeUsersLast7d` / `viewsLast7d` always null in EvidencePack
- Comments require Bearer; no comment notification; `Post.views` cumulative only

## Architecture

### Phase 0 — Measurement

1. **Active user (fixed):** distinct User with any of in last 7d: Post, Comment, PostLike, Bookmark, GameScore. No lastLogin field.
2. **EvidencePack:** compute `activeUsersLast7d`; update `metricDefinitions` + `docsHints`.
3. **viewsLast7d:** Prisma `PostViewDaily { postId, day Date, count }` unique(postId, day). Upsert on `incrementPostViews`. Sum last 7d for EvidencePack. Keep `Post.views` cumulative.
4. **`Post.authorKind`** enum `HUMAN | SYSTEM | AI` default HUMAN. Backfill: known cron usernames → SYSTEM; `aiFortuneWeekKey` → AI. Cron ingest sets SYSTEM.
5. **GA4:** `comment_submit` on successful comment create.

### Phase 1 — Comment loop

1. Keep login required. UX: sticky CTA, clearer guest modal, prompt chips on composer.
2. Agree/Disagree: `PostReactionChoice` AGREE|DISAGREE + API + UI on AI-ish posts; optional prefill comment.
3. Email notify via Resend when someone comments on your post (author ≠ commenter); rate-limit 1/author/post/10min.
4. Revalidate post-comments cache on POST/DELETE.
5. `featuredOnHome` badge "이번 주 토론" on post page (existing flags; no LOUNGE spam).
6. **Out:** guest comments, push, threads, points, Phase 2.

## TDD first

1. `activeUsersLast7d` helper tests
2. `viewsLast7d` from PostViewDaily tests
3. comment notify + revalidate mocked tests
4. agree/disagree uniqueness tests
5. EvidencePack no longer forces null when data exists
6. Implement → migrate → focused tests → build → push main

## Defaults if approved as-is

- Active includes GameScore/Bookmark
- views via PostViewDaily
- authorKind + cron username backfill
- Comment notify = email only
- Auth still required
- Deploy = push main

## Approval questions

1. Active 정의에 GameScore/Bookmark 포함 OK? (기본: 포함)
2. 댓글 알림: 이메일만 OK? (기본: 이메일만)
3. 비로그인 댓글 허용? (기본: 불가)
4. 시스템 계정 username 목록? (기본: Nedai + env author usernames)
---

# Plan: GA4 metrics into AI Review Board EvidencePack

**Status:** Implemented. Set `GA4_PROPERTY_ID` + service account env to populate EvidencePack.ga4.

**Ask:** GA4에서 분석된 지표를 AI 분석위원 실행 시 EvidencePack에 가져와 참고·Admin에 표시.

## Feasibility

가능. Google Analytics **Data API** (`runReport`)로 property 집계를 읽어 EvidencePack에 **별도 블록**으로 붙인다. 기존 DB `aggregates`와 수치를 섞거나 overwrite 하지 않는다 (정의 충돌·semantic leap 방지).

현재: 클라이언트 gtag 수집만 있음. Data API / Admin GA 뷰어 / `EvidencePack.ga4` 필드 **없음**.

## Architecture (recommended)

1. **Auth:** GCP 서비스 계정 JSON → env `GA4_SERVICE_ACCOUNT_JSON` (또는 base64) + GA4 property에 Viewer 권한. Measurement ID `G-…`와 별개로 **Property ID** (`GA4_PROPERTY_ID`, 숫자) 필요.
2. **Client:** `@google-analytics/data` RunReport (서버/CLI 전용, 브라우저 노출 금지).
3. **EvidencePack 확장:**

```ts
ga4?: {
  available: boolean;
  propertyId: string | null;
  range: { startDate: string; endDate: string }; // default last 7 days
  fetchedAt: string | null;
  error: string | null; // missing creds / API fail — do not invent metrics
  metrics: {
    activeUsers: number | null;
    sessions: number | null;
    screenPageViews: number | null;
    engagedSessions: number | null;
    averageSessionDurationSec: number | null;
    eventCountByName: Record<string, number>; // comment_submit, stance_vote, …
  };
  metricDefinitions: Record<string, string>; // GA vs DB 혼동 금지 문구
};
```

4. **Pipeline:** `buildEvidencePackFromDb` 이후 `attachGa4Evidence(pack)` — 실패 시 `available:false` + error, 런은 계속.
5. **Prompt guard:** GA4 `activeUsers` ≠ DB `activeUsersLast7d`; GA page views ≠ `PostViewDaily` `viewsLast7d`. 인용 시 소스 명시.
6. **Admin:** 런 상세에 GA4 카드 (available/error + 메트릭 테이블 + top events).
7. **TDD:** mock Data API → pack.ga4 채움; 자격증명 없으면 available:false; prompt에 ga4 섹션 포함; 혼동 금지 정의 테스트.

## Out of scope (1차)

- Realtime API / BigQuery export
- 사용자 단위 PII / clientId
- GA로 DB 지표 overwrite
- Admin에서 GA 콘솔 임베드

## Defaults if approved as-is

- Window: last 7 days
- Metrics: activeUsers, sessions, screenPageViews, engagedSessions, avg session duration + event counts (`docs/ga4-events.md` + `comment_submit` / `stance_vote`)
- Auth: service account JSON env
- Fail open: board runs without GA if unset

## Approval questions

1. GA4 **Property ID**(숫자)와 서비스 계정 Viewer 권한을 준비할 수 있는가?
2. 1차 기간: **최근 7일** OK?
3. Admin 런 상세에 GA4 카드 표시까지 포함 OK?
4. 자격증명 없을 때: 런 실패 vs **GA 없이 계속**(기본: 계속)?

---

# Plan: GA4 EvidencePack v2 (additive — preserve v1~v9.1)

**Status:** Implemented (approved). Live GA smoke OK (property 532497280).

**Ask:** GA4를 EvidencePack 공식 분석 소스로 강화. 기존 Board 분석/판정 로직·JSON schema·fixture·Calibration/Semantics/Judge/Revision/Chairman **재설계 금지**. additive만.

## Baseline (이미 구현됨 — v1)

| Area | 현재 |
|------|------|
| EvidencePack 생성 | `buildEvidencePackFromDb` / `buildStubEvidencePack` (`evidence-pack.ts`) |
| GA attach | `attachGa4Evidence` after DB/stub in `scripts/run-ai-review-board.ts` (fail-open) |
| Schema | `EvidencePack.ga4?: Ga4EvidenceBlock` — flat metrics + eventCountByName |
| Auth | `GA4_PROPERTY_ID` + `GA4_SERVICE_ACCOUNT_JSON`(_BASE64); Data API `@google-analytics/data` |
| Prompt | `formatEvidencePackForPrompt` + `EVIDENCE_METRIC_PROMPT_GUARD` rule 7 + GA4 BLOCK RULES |
| Admin | `AiReviewBoardDetailClient` GA4 Evidence 카드 (available/error/metrics) |
| Tests | `ga4-evidence.test.ts` (parse, summarize, fail-open, prompt embed) |
| Env (prod) | Vercel Production/Preview에 Property `532497280` + SA JSON 이미 설정·재배포됨 |
| Out of board | CLI Measurement ID `src/lib/ga4.ts` = client gtag only (Data API와 무관) |

## Gap vs 이번 요구사항

1. **Schema 깊이:** users/engagement/views/acquisition/device/geography 중첩 + `period{start,end,timezone}` 없음. 현재 `range: {7daysAgo,today}` + flat metrics.
2. **기간 정렬:** DB는 `Date.now()-7d` (로컬/서버 TZ 모호), GA는 relative date. **Asia/Seoul calendar 공유 period 없음.**
3. **Evidence ID/source:** `GA_ACTIVE_USERS_7D` / `DB_NEW_USERS_7D` 명시 리스트 없음. Calibration `EVIDENCE_REF_KEYS`는 DB 키만 → GA ref는 `unknown_ref` flag.
4. **Semantics/Judge:** GA unavailable·GA=0·DB vs GA divergence를 규칙으로 다루는 코드 없음 (prompt guard만).
5. **Persona 렌즈:** ~~없음~~ → **해소.** `personas.ts`의 `PERSONA_SYSTEM`에 AI-A~E별 GA 해석 1줄 렌즈 있음(공통 EvidencePack + 역할별 렌즈). v10 전 A~E 역할 경계 freeze SSOT도 동일 파일.
6. **CLI:** `--with-ga` / `--mock-ga` 없음 (env 있으면 항상 attach).
7. **Admin:** Top pages / channels / device / source badge(GA4|DB) / 전용 Evidence 탭 부족.
8. **테스트 12항:** null≠0, GA vs DB 구분, PII, fixture regression, mock run 등 일부만 커버.
9. **메타:** `errorCode` / `dataFreshness` / “tracking 없음 vs metric 0” 구분 약함.
10. **Creds path:** `GOOGLE_APPLICATION_CREDENTIALS` 파일 경로 미지원 (JSON env만).

## Architecture (additive only)

```
[optional] GA4 Data API (1× per run)
        ↓ attachGa4Evidence / mock
EvidencePack { aggregates(DB), ga4?, evidenceItems? }
        ↓ formatEvidencePackForPrompt (기존 경로)
Independent A~E → Debate → Calibration → Semantics → Judge → Revision → Critic → Chairman
```

- Orchestrator/JSON phase 구조 **불변**.
- AI가 GA API 직접 호출 **금지**.
- GA API 호출은 LLM budget에 **미포함**.
- Fail-open: `ga4.available=false` + reason; 수치 0 대체 금지.
- 기존 run JSON 마이그레이션 **없음** (ga4 없으면 UI "GA4 unavailable").

## Schema change (backward compatible)

기존 `ga4.metrics.*` **유지**. 아래에 additive 필드만 추가:

```ts
ga4?: {
  available: boolean;
  propertyId: string | null;
  // keep existing:
  range: { startDate: string; endDate: string };
  fetchedAt: string | null;
  error: string | null;
  metrics: { /* existing flat */ };
  metricDefinitions: …;
  // NEW additive:
  period?: { start: string; end: string; timezone: 'Asia/Seoul' };
  errorCode?: 'NOT_CONFIGURED' | 'INVALID_CREDENTIALS' | 'API_ERROR' | 'PROPERTY_ACCESS' | null;
  dataFreshness?: string | null;
  queriedAt?: string | null;
  users?: { totalUsers, activeUsers, newUsers, returningUsers }; // null if not fetched
  engagement?: { sessions, engagedSessions, engagementRate, averageEngagementTime };
  views?: { screenPageViews, topPages: { path, views }[] };
  acquisition?: { channels, sourceMedium }; // aggregates only
  device?: { mobile, desktop, tablet };
  geography?: { country, activeUsers }[]; // top-N, no PII
  events?: { topEvents: { name, count }[] }; // + keep eventCountByName
};
// Optional pack-level catalog for Calibration refs:
evidenceItems?: Array<{ id: string; source: 'GA4'|'DATABASE'; metric: string; value: number|null }>;
```

조회 실패 필드는 **null / unavailable**; 절대 0으로 채우지 않음. 실제 0만 0.

## Period alignment

- Shared helper: Asia/Seoul `end = yesterday`, `start = end-6d` (7 inclusive days) — DB window와 동일 문자열을 EvidencePack에 기록.
- GA `dateRanges`에 동일 YYYY-MM-DD 전달 (relative `7daysAgo` 폐기 또는 period와 dual-write).

## Semantics / Calibration / Judge (최소 침습)

1. `EVIDENCE_REF_KEYS` + `GA_*` / `DB_*` id allowlist.
2. Prompt + Critic flags: `UNKNOWN_AS_NEGATIVE`에 GA unavailable 포함; GA=0 ≠ “유저 없음 단정”.
3. Divergence hint (deterministic, non-LLM): if `ga4.newUsers` vs `aggregates.newUsersLast7d` differ → `docsHints` 또는 `evidenceItems` note + `needsVerification` 후보 문구 (원인 단정 금지).
4. Persona 1줄씩: A 행동/이벤트, B 획득·채널, C 전환 갭, D device, E 참여 — **평가 대상은 AIsle, GA 자체 아님**.
5. Semantic Judge deterministic rules: GA DIRECT_FACT vs GA+DB INFERENCE 구분; fixture 변경 최소화.

## CLI

```
npx tsx scripts/run-ai-review-board.ts
npx tsx scripts/run-ai-review-board.ts --with-ga     # require GA or mark unavailable explicitly
npx tsx scripts/run-ai-review-board.ts --mock-ga     # inject fixture snapshot
# keep: --stub-evidence --mock-llm
```

Default: env 있으면 attach (현행 유지). `--mock-ga`는 테스트/오프라인.

## Admin UI

- 기존 Independent/Debate/Critic/Final/Raw/Semantic Judge **탭 유지**.
- Evidence/Overview에 **GA4 Summary** 강화: period, metrics, top pages/channels/device + **GA4|DB badge**.
- Legacy run: "GA4 unavailable" / "—".

## TDD (승인 후 순서)

1. GA ok → pack.ga4.available
2. API fail → available=false, errorCode set, aggregates intact
3. null stays null; 0 stays 0
4. UNKNOWN ≠ 0 / ≠ LOW ACTIVITY
5. GA activeUsers ≠ DB newUsers / activeUsersLast7d
6. Divergence → verification hint, no auto causal claim
7. source=GA4 on GA items
8. No PII fields in pack
9. v1~v9.1 fixture / semantic-case / claim-calibration / revision regression pass
10. Existing run JSON shape still loads (optional ga4)
11. Unavailable still completes pipeline (--mock-llm)
12. Admin renders unavailable safely

Then: mock-ga run → live GA run (local with SA) → git diff → commit only related files.

## Env

| Var | Role |
|-----|------|
| `GA4_PROPERTY_ID` | Numeric property (prod: 532497280) |
| `GA4_SERVICE_ACCOUNT_JSON` / `_BASE64` | SA JSON (current) |
| `GOOGLE_APPLICATION_CREDENTIALS` | Optional file path (add) |
| Never commit | SA private_key / JSON files |

## Files to touch (expected)

- `src/lib/ai-review-board/ga4-evidence.ts` (+test)
- `src/lib/ai-review-board/evidence-pack.ts` (shared period / evidenceItems helper)
- `src/lib/ai-review-board/types.ts` (additive types only)
- `src/lib/ai-review-board/format-evidence-prompt.ts` (+test)
- `src/lib/ai-review-board/claim-calibration.ts` (GA ref allowlist + unknown-as-negative)
- `src/lib/ai-review-board/personas.ts` (short GA lenses)
- `src/lib/ai-review-board/semantic-judge.ts` / entailment (minimal GA rules + tests)
- `scripts/run-ai-review-board.ts` (--with-ga / --mock-ga)
- `src/app/(root)/admin/ai-review-board/AiReviewBoardDetailClient.tsx`
- fixtures/tests as needed
- **Not:** orchestrator phase order, chairman schema redesign, unrelated dirty tree

## Commit (after approval + green)

`feat: add GA4 evidence to AI review board`  
(related files only; no secrets; no unrelated dirty)

## Approval questions

1. Schema: **기존 flat `ga4.metrics` 유지 + nested additive** OK? (breaking rename 금지)
2. Period: **Asia/Seoul yesterday-based 7d**로 DB·GA 정렬 OK?
3. 1차 API 범위: users/engagement/views(+topPages)/acquisition/device/events — **geography top-N 포함?** (기본: 포함, country only)
4. Calibration evidenceRefs: `GA_ACTIVE_USERS_7D` 형식 allowlist OK?
5. Default CLI: env 있으면 auto-attach 유지 + `--mock-ga` / `--with-ga` 추가 OK?
6. 승인 후 TDD→구현→mock run→regression→live GA→관련만 commit 진행해도 되는가?

---

# Plan: Verify live GA4 → EvidencePack wiring (post Vercel env)

**Status:** Verified live + local `.env.local` smoke OK; `analysisPeriod` shared DB+GA4 implemented.

**Premise:** CLI login OK · Vercel GA4 env set · prod redeployed. Goal: confirm real Data API → EvidencePack path; propose remaining work only.

## Verification results (2026-09-18)

### 1. Auth / env usage in code
- `attachGa4Evidence` (`ga4-evidence.ts`):
  - `GA4_PROPERTY_ID`
  - `GA4_SERVICE_ACCOUNT_JSON` or `GA4_SERVICE_ACCOUNT_JSON_BASE64`
  - else file at `GOOGLE_APPLICATION_CREDENTIALS`
- CLI: `run-ai-review-board.ts` loads `.env.local` then `attachGa4Evidence(evidence)` (or `--mock-ga`).
- Measurement ID `G-BH4L4PYCJT` (`src/lib/ga4.ts`) is **client gtag only** — not used for Data API.
- Property ID expected: numeric `532497280` via env (hardcoded nowhere in fetcher).

### 2–4. Live Data API call
| Check | Result |
|-------|--------|
| Local `.env.local` GA4_* | **없음** (`GA4_PROPERTY_ID` / SA JSON unset) |
| API with Downloads SA JSON + property `532497280` | **성공** `available: true` |
| Period | `2026-09-11` ~ `2026-09-17` Asia/Seoul |
| Sample | activeUsers=45, newUsers=40, sessions=66, screenPageViews=175, engagementRate≈0.35 |

**Failure taxonomy for this verify:**
- 인증 실패: N/A (SA key worked)
- 권한 부족: N/A
- Property ID 오류: N/A (532497280 OK)
- API 미활성: N/A
- metric/dimension 오류: N/A (totals/pages/channels/device/geo/events OK)
- 데이터 없음: N/A (rows present; tablet=null = dimension 미관측, 0 대체 안 함)
- 코드 문제: N/A for explicit creds path
- **환경변수 전달(로컬):** **갭** — default CLI without local env → `errorCode: NOT_CONFIGURED`, `available: false` (Vercel env ≠ local CLI)

### 5. EvidencePack structure (current)
- `aggregates` (DB) + optional `ga4` + optional `evidenceItems`
- `ga4`: available, propertyId, range, period, error/errorCode, metrics (flat), users/engagement/views/acquisition/device/geography/events
- Pipeline: DB/stub → **one** `attachGa4Evidence` → Independent…Chairman (AI never calls GA)

### 6. Safest attach point (confirmed)
Keep: **only** `EvidencePack.ga4` (+ `evidenceItems`) after DB pack, before pipeline. Never merge into `aggregates`.

### 7. Impact on v1–v9.1
- Additive optional fields; orchestrator phases unchanged.
- Prompt guards + persona one-liners already present.
- Existing fixtures without `ga4` remain valid.

### 8. Regression protection
- Keep `ga4` optional; fixtures omit it.
- Unit suite + v9.1 CASE/SEM already green (141).
- New runs: `--mock-ga` for offline; live only with local creds.

### 9. Failure / empty / null / zero distinction (current design)
| State | Representation |
|-------|----------------|
| API/config fail | `available:false` + `errorCode` (`NOT_CONFIGURED`\|`INVALID_CREDENTIALS`\|`API_ERROR`\|`PROPERTY_ACCESS`) + `error` string; metrics null/empty |
| Metric not returned | field `null` (not 0) |
| Real zero | numeric `0` (e.g. newUsers=0) |
| Event not fired | omitted from `eventCountByName` (not invented 0) |
| Dimension missing (e.g. tablet) | `null` |

### 10. Sample Evidence (live, abbreviated)

```json
{
  "ga4": {
    "available": true,
    "propertyId": "532497280",
    "period": { "start": "2026-09-11", "end": "2026-09-17", "timezone": "Asia/Seoul" },
    "error": null,
    "errorCode": null,
    "metrics": {
      "activeUsers": 45,
      "sessions": 66,
      "screenPageViews": 175,
      "engagedSessions": 23,
      "averageSessionDurationSec": 689.07,
      "eventCountByName": {
        "feed_post_click": 12,
        "corridor_tab_select": 9,
        "digest_modal_subscribe": 1
      }
    },
    "users": { "totalUsers": 46, "activeUsers": 45, "newUsers": 40, "returningUsers": 9 },
    "engagement": { "sessions": 66, "engagedSessions": 23, "engagementRate": 0.348, "averageEngagementTime": 34.2 }
  },
  "evidenceItems": [
    { "id": "GA_ACTIVE_USERS_7D", "source": "GA4", "metric": "activeUsers", "value": 45 },
    { "id": "GA_NEW_USERS_7D", "source": "GA4", "metric": "newUsers", "value": 40 },
    { "id": "DB_NEW_USERS_7D", "source": "DATABASE", "metric": "newUsersLast7d", "value": 0 }
  ]
}
```

Divergence hint already generated: GA newUsers=40 vs DB newUsersLast7d=0 → needsVerification (no auto-cause).

## Gap vs “실연결” goal

| Layer | Status |
|-------|--------|
| Code path (v2 commit) | Done |
| Vercel env + redeploy | Done (do not redo) |
| Live API with SA | **Works** |
| Local CLI auto-attach | **Blocked** until `.env.local` (or `GOOGLE_APPLICATION_CREDENTIALS`) has property + SA |
| Full board run with live GA + real Gemini | Not yet (needs local env + API key) |

## Proposed next steps (approve before code)

**A. Config only (preferred first):**  
Document + set local `.env.local` (not committed):
- `GA4_PROPERTY_ID=532497280`
- `GA4_SERVICE_ACCOUNT_JSON=...` or `GOOGLE_APPLICATION_CREDENTIALS=C:\Users\User\Downloads\aisle-508915-….json`  
Then: `npx tsx scripts/run-ai-review-board.ts --stub-evidence --mock-llm --with-ga` (or full Gemini run).

**B. Optional small code (only if approved):**  
- CLI flag `--ga-credentials <path>` for local SA without stuffing JSON into env  
- Persist verify script under `scripts/verify-ga4-evidence.mjs` (no secrets)  
- Align DB aggregate window explicitly to same Seoul `period` dates (today DB uses `Date.now()-7d`)

**C. Out of scope this round:** Vercel re-login, redeploy, Measurement ID changes, pipeline redesign.

## Approval questions

1. 로컬 `.env.local`에 GA4 자격증명만 넣고 **코드 변경 없이** live board 스모크부터 할까?
2. DB 집계 기간을 Seoul `period`와 맞추는 코드 변경을 이번 범위에 넣을까? (기본 제안: 예, 작음)
3. `--ga-credentials <path>` CLI 헬퍼가 필요한가? (기본: 선택)

---

# Plan: Admin “운영위원회 일시키기” (로컬 전용) — approved

**Status:** Approved 2026-09-18 — phase별 한글 라벨 · GA4 fail-open · 구현 중

**확정 요구사항 (2026-09-18):**
1. 실행 환경: **로컬 `next dev`만** (Vercel/prod Admin 실행 금지)
2. 완료 후: 해당 **run 상세**로 이동 (진행 중에도 상세에서 상태 확인)
3. Evidence: **GA4 기본 attach** (`attachGa4Evidence`, fail-open 유지 — CLI `--with-ga` 강제 exit와 달리 Admin은 available=false여도 파이프라인 계속, UI에 GA 상태 표시)

## 0. 현황

- Admin `/admin/ai-review-board` = 관찰 전용 (시작 버튼 없음)
- 실행 SSOT 파이프라인: `runReviewBoardPipeline` + CLI `scripts/run-ai-review-board.ts`
- `run.status` 단계 이미 존재 (`queued`…`debate`…`completed`/`failed`)
- `saveRunSnapshot`이 단계마다 디스크에 기록 → **폴링으로 진행 표시 가능**
- 역할 freeze: `personas.ts` (이번 작업에서 변경 금지)

## 1. UX

`/admin/ai-review-board` 헤더:
- 버튼 라벨 **「운영위원회 일시키기」**
- 진행 중(다른 non-terminal run 존재 또는 방금 시작한 run): 버튼 비활성 + 문구 **「위원회 토론중」**
- 클릭 성공 → **즉시** `/admin/ai-review-board/[runId]` 로 이동
- 상세 페이지: `status !== completed|failed` 이면 **「위원회 토론중」** 배지(+ 선택: 영문 phase 보조) + 수초 간격 폴링(refresh/router.refresh 또는 JSON status API)
- `completed` → 폴링 중지, 기존 상세 UI로 결과 확인
- `failed` → 실패 표시, 버튼 다시 활성

동시 실행: **최대 1개**. 이미 in-progress run이 있으면 시작 거부 + 안내.

## 2. 아키텍처 (로컬)

```
[Admin 버튼]
  → Server Action startAiReviewBoardRun (requireAdminAction)
       · local-only guard (VERCEL=1 또는 NODE_ENV=production → 거부)
       · in-progress lock
       · buildEvidencePackFromDb + attachGa4Evidence (default)
       · createGeminiReviewBoardLlm
       · createRunId → 초기 snapshot (queued/collecting_evidence)
       · background: runReviewBoardPipeline({ runId, evidence, llm })  // Action은 runId만 반환
  → Client: router.push(/admin/ai-review-board/[runId])
  → Detail: poll until completed|failed
```

- **동기 await 전체 파이프라인은 Action에서 하지 않음** (수분·타임아웃). 백그라운드 + 디스크 스냅샷.
- prod/Vercel: Action이 명시적으로 에러 메시지 반환 (UI에서 비활성 또는 안내).
- CLI는 유지 (변경 최소). Admin 경로가 CLI와 동일 파이프라인 함수를 호출.

### Local-only guard (제안)
- `process.env.VERCEL === '1'` → 거부
- 또는 `AI_REVIEW_BOARD_ALLOW_ADMIN_RUN !== '1'` 이고 production → 거부  
권장: **둘 다** — Vercel 무조건 거부 + 로컬은 기본 허용(`next dev`).

## 3. 파일 (예상)

| 파일 | 변경 |
|------|------|
| `src/lib/ai-review-board/phase-label.ts` (+test) | status → 한글 라벨 (`debate`/진행중 → 위원회 토론중) |
| `src/lib/ai-review-board/start-run.ts` (+test) | evidence+GA4+lock+pipeline kickoff 순수 로직 |
| `src/app/(root)/admin/ai-review-board/actions.ts` | `startAiReviewBoardRun` Server Action |
| `src/app/(root)/admin/ai-review-board/AiReviewBoardStartClient.tsx` | 버튼 + 이동 |
| `page.tsx` / `[runId]/page.tsx` / DetailClient | 버튼 배치, 폴링, 배지 |
| `board.module.css` | 버튼·배지 최소 스타일 |
| `docs/ai-review-board.md` | 로컬 Admin 실행 1절 (역할 전문 복제 금지) |

**비변경:** personas, GA4 fetch 로직, EvidencePack 스키마, Calibration/Judge/Revision, orchestrator phase 순서, v1–v9.1 fixtures/runs, unrelated dirty.

## 4. TDD (실패 테스트 먼저)

1. `phaseLabel`: in-progress → 「위원회 토론중」; completed/failed는 구분 라벨
2. `canStartReviewBoardRun`: in-progress 있으면 false; completed만 있으면 true
3. local guard: VERCEL=1 → reject
4. (가능 시) start helper가 attachGa4를 호출하는지 mock

## 5. 보안·성능 (자체 리뷰 예정)

- Admin only (`requireAdminAction`)
- Prod에서 파이프라인 기동 불가
- 동시 1 run
- Gemini 비용: 수동 클릭만, 기존 maxCalls env 유지
- 백그라운드 실패 시 `status=failed` 스냅샷

## 6. Out of scope

- Vercel/prod에서 위원회 실행
- Cron / Prisma run 테이블
- 새 Review Board Live run을 이번 작업에서 “검증용으로” 강제 실행 (구현 후 로컬 스모크는 승인 시)
- GA4 자격증명 자동 설정

## Approval questions

1. 위 계획 **승인**하면 구현 착수해도 되는가?
2. 진행 중 배지: **모든 in-progress phase를 「위원회 토론중」으로 통일**해도 되는가? (아니면 debate만 그 문구, 나머지는 「독립 분석중」 등 세분?)
3. GA4 unavailable이어도 파이프라인 **계속**(fail-open) — OK? (권장: 예)

---

# Plan: AI Review Board v10 — Evidence Interpretation Boundary & Cross-Source Divergence

**Status:** Approved 2026-09-20 — implementing (no Live Gemini until tests green + separate approval)

**목적:** FACT→OBSERVATION→POSSIBLE_EXPLANATION→HYPOTHESIS→VERIFICATION 계층을 Calibration→Judge→Revision→Chairman에 일관 적용. `CROSS_SOURCE_DIVERGENCE`를 원인 아닌 독립 evidence 상태로 취급. v1–v9.1·SEM/CASE·기존 run **불변**.

## [현재 구조]

| 영역 | 현황 |
|------|------|
| EvidencePack | `aggregates`(DB) + optional `ga4` + `evidenceItems` + `docsHints`; source 분리 유지 |
| GA4 | `attachGa4Evidence` fail-open; `gaDbDivergenceHints`가 docsHints에 **원인 단정 금지** 문구 이미 있음 |
| Claim Calibration | `evidenceType`: DIRECT_FACT\|INFERENCE\|HYPOTHESIS\|UNKNOWN — **CROSS_SOURCE_DIVERGENCE 없음**; `reasoningLevel` 없음 |
| Semantic Judge | leap types: UNKNOWN_AS_NEGATIVE, FACT_TO_CAUSALITY/TREND/GLOBAL, TECH_STACK_TO_QUALITY, NONE — **DIVERGENCE_AS_CAUSALITY / DEVICE_RATIO_TO_UX / ENGAGEMENT_WITHOUT_BENCHMARK / TECH_STACK_TO_COMPETITIVE / MAJORITY_AS_EVIDENCE / FACT_TO_OBSERVATION 계열 없음**; severity는 detected+type (WEAK/MEDIUM/HIGH 등급 필드 없음) |
| Revision | REVISION_QUALITY + Q1–12; leap 시 REWORD/ADD_CAVEAT/NARROW 권고; **강제 PARTIAL 없음**; UNCHANGED+retainReason 규칙 일부 존재 |
| Critic | calibration/judge integrity overlays |
| Chairman | confirmedFacts / unknown / hypotheses 등 optional 배열 — **crossSourceDivergences / observations / verificationTasks 전용 필드 없음** (needsFurtherVerification으로 일부 흡수) |
| Admin Claim Table | Calibration/Judge/Support/Risk/Leap/Action/Mismatch — **Reasoning Level / Evidence Type 컬럼 없음** |
| Fixtures | `SEM-*` + `CASE-*` in `tests/fixtures/.../semantic-reference-cases.json`; **DIV-* 없음** |
| LLM calls | `EXPECTED_PIPELINE_LLM_CALLS = 32` ≤ max 40 |
| Persona | A–E freeze (`personas.ts`) — v10에서 역할 경계 재작성 **금지**(가드 문구만 additive 가능) |

## [변경이 필요한 파일] (예상)

- `types.ts` — additive: `CROSS_SOURCE_DIVERGENCE`, `reasoningLevel?`, leap types+, FinalReport sections?
- `claim-calibration.ts` (+test) — classify divergence / overclaim heuristics
- `semantic-judge.ts` (+test) — DIV/DEVICE/ENGAGEMENT/STACK/MAJORITY leaps
- `evidence-claim-entailment.ts` — 필요 시 divergence relation
- `personas.ts` — CLAIM_CALIBRATION / SEMANTIC_JUDGE / REVISION / Chairman **가드 문구만** additive
- `gemini-llm.ts` — prompt JSON 스키마에 reasoningLevel·chairman 섹션 요청 (호출 수 불변)
- `mock-llm.ts` — DIV 시나리오
- `calibration-revision-consistency.ts` (+test) — leap→revision / bad UNCHANGED fail
- `format-evidence-prompt.ts` — boundary rules 보강 (선택)
- `ga4-evidence.ts` — divergence hints를 structured optional로? (기본: hints 유지, 분류는 calibration)
- `AiReviewBoardDetailClient.tsx` — Claim Table columns additive
- `tests/fixtures/...` — **DIV-001…005** additive (SEM/CASE 수정 금지)
- `docs/ai-review-board.md` + 본 plan
- **비변경:** orchestrator phase 수, EvidencePack DB/GA 스키마 breaking, personas 역할 축, 기존 run JSON, SEM/CASE 본문

## [추가할 타입]

```ts
// ClaimEvidenceType += 'CROSS_SOURCE_DIVERGENCE'
reasoningLevel?: 'FACT' | 'OBSERVATION' | 'POSSIBLE_EXPLANATION' | 'HYPOTHESIS' | 'VERIFICATION'

// SemanticLeapType += 
//   'DIVERGENCE_AS_CAUSALITY' | 'DEVICE_RATIO_TO_UX' | 'ENGAGEMENT_WITHOUT_BENCHMARK'
//   | 'TECH_STACK_TO_COMPETITIVE_ADVANTAGE' | 'MAJORITY_AS_EVIDENCE'
//   | 'HYPOTHESIS_PRESENTED_AS_FACT' | 'OBSERVATION_TO_HYPOTHESIS' (필요 시)

// FinalReport additive optional:
crossSourceDivergences?: string[];
observations?: string[];
verificationTasks?: string[]; // 또는 needsFurtherVerification 재사용 + prompt 순서만
```

`semanticLeap.severity`는 기존 `detected`+`type` 유지; 등급이 필요하면 `severity?: 'NONE'|'WEAK'|'MEDIUM'|'HIGH'` **optional additive**.

## [추가할 테스트]

- DIV-001…005 fixture + adjudicator expectations
- cross-source divergence classification
- unknown ≠ 0 / ≠ negative
- GA≠DB signup/active/views → divergence not bug
- device count ≠ UX
- engagementRate without benchmark
- modern stack ≠ competitive advantage
- majority ≠ confidence↑
- revision reacts to HIGH leap (mock)
- UNCHANGED without retainReason addressing leap → consistency FAIL
- 기존 SEM/CASE/v9.1 suite green

## [호출 수 변화]

**없음.** 단계·멤버 수 동일 → 32 calls. 프롬프트/검증 규칙만 강화.

## [Backward Compatibility]

- 기존 JSON에 새 필드 없으면 `—` / default / omit
- `isClaimEvidenceType` 등 파서는 unknown 값 fail-soft 또는 fallback INFERENCE
- SEM/CASE expected schema에 없는 leap type은 DIV fixture에서만 강제
- 구 run Admin 깨짐 없음

## [기존 데이터 영향]

**없음** (재생성·수정 금지)

## [실제 Live Run에서 확인할 항목]

1. GA≠DB를 CROSS_SOURCE_DIVERGENCE/OBSERVATION로 표현하는지
2. tracking failure / signup failure가 HYPOTHESIS+missingEvidence인지
3. mobile count→UX leap 억제
4. engagementRate 단독 평가 자제
5. stack→competitive 억제
6. HIGH leap → Revision REWORD/ADD_CAVEAT/NARROW 또는 정당한 retainReason
7. Chairman에 Divergence ≠ Root Cause 분리
8. v9.1 run과 비교(표현 경계, revision 강제율 아님)

## Approval questions

1. v10 계획 승인 여부?
2. `reasoningLevel`을 Calibration에 **optional**로 둘지, Judge에만 둘지? (권장: Calibration optional + Judge 검증)
3. Chairman `crossSourceDivergences`/`observations`를 **새 optional 배열**로 둘지, 기존 배열+prompt 순서만으로 할지? (권장: additive 배열)
4. Live Gemini run은 구현+테스트 green 후 **승인 시** 실행?

---

# Plan: JuryEvidence 저장 실패 — 진단 후 한 가지 수정

**Status:** 1·2단계 승인 후 진단 완료. 3단계 수정은 로컬 테스트까지. Production 배포 전.

**기준:** `origin/main` `03a7276`, 브랜치 `fix/jury-persistence`.  
**작업 폴더:** `C:\dev\AIsle-jury-persistence-fix`. `C:\dev\AIsle`의 미커밋 변경과 분리.

## 확인된 사실

- ATOMY 읽기 전용 관찰 성공. Vercel 22:31:22, `https://kr.atomy.com/main`, 화면 5개, 190.6초, 로그인 1회 성공, 관찰 오류 없음.
- 화면 심사 성공.
- 그 근거를 `JuryEvidence`로 저장하는 단계 실패. 화면 사유는 `PERSISTENCE_FAILED`.
- 위원 심사는 시작 전 중단. 기존 심사 결과는 그대로.
- Prisma 오류 코드는 로그에 없다. `notePersistenceFailure()`는 `JURY_TEST_DIAGNOSTICS=1`일 때만 작업명, Prisma `code`, 타임아웃 여부, 경과 시간, 오류 유형을 남긴다.

코드 경로는 `startAuditJuryReviewAction` → `runConnectedServiceEvidenceCollection` → `persistProductEvidence`이다. 저장이 throw되고 같은 해시의 기존 행이 없으면 `PERSISTENCE_FAILED`를 반환하고, 그 다음 `startConnectedServiceReview`는 호출되지 않는다. 저장은 Prisma `create`가 아니라 `$queryRaw` / `$executeRaw`이다. 트랜잭션 한도는 이미 15초(`JURY_INTERACTIVE_TRANSACTION`)이다.

`contentHash`가 없어 `HASH_REQUIRED`가 되는 경로도 `PERSISTENCE_FAILED`를 반환하지만 `notePersistenceFailure`를 호출하지 않는다. 플래그만 켜고 줄이 없으면 그 실패는 throw된 Prisma 오류가 아니다.

## 목표

실패한 환경에서 저장 오류의 Prisma 코드와 SQLSTATE를 확인한 뒤, 그 코드에 해당하는 수정 하나만 한다. 사용자에게 보이는 사유는 `PERSISTENCE_FAILED`로 유지한다.

## 1. 실패 환경에서 기존 플래그만 켠다

새 로거를 만들지 않는다. 22:31:22 로그가 나온 Vercel 환경에만 `JURY_TEST_DIAGNOSTICS=1`을 잠시 켠다. Preview와 Production DB는 분리되어 있으므로 Preview에서 켠 결과로 Production 오류 코드를 확정하지 않는다.

같은 「이 결과로 위원 심사하기」를 한 번 누른다. 이 클릭은 이미 저장된 관찰과 화면 심사를 읽는다. 190초 ATOMY 관찰을 다시 실행하지 않는다. 저장이 다시 실패하면 Gemini 위원 심사는 시작되지 않는다.

저장이 성공하면 그 클릭은 `tenantReviewCore`의 Gemini 호출로 넘어간다. 그 경우 즉시 멈추고, 진단 줄을 기대하지 않는다. 성공 경로에는 로그를 추가하지 않는다.

플래그는 `notePersistenceFailure`를 호출하는 다른 Jury 저장에도 적용된다. 기록은 기존 허용 필드뿐이다.

기록한다: 작업명, Prisma `code`, 타임아웃 여부, `elapsedMs`, `limitMs`, 오류 유형.  
기록하지 않는다: 아이디·비밀번호, SQL, 화면 내용, 토큰, 사이트 데이터, `error.message`.

플래그를 켠 뒤에도 줄이 없으면 1단계 결과를 `NO_THROWN_ERROR`로 적고 2단계로 간다. `P2010`만 있고 SQLSTATE가 없으면 2단계로 간다. `P2028` 또는 `P2002`처럼 코드만으로 분기할 수 있으면 2단계를 건너뛰고 3단계로 간다.

확인이 끝나면 플래그를 끈다.

## 2. 코드로 보강하는 진단은 필요할 때만

1단계 로그만으로 분기할 수 없을 때, 실패 테스트를 먼저 넣고 아래만 추가한다. 게이트는 `JURY_TEST_DIAGNOSTICS=1`을 유지한다.

- Prisma `meta.code`가 짧은 SQLSTATE이면 `sqlState`로 남긴다. `meta.message`와 `error.message`는 남기지 않는다.
- `HASH_REQUIRED`도 진단을 남긴다. operation은 `evidence.persist.hash`, `errorClass`는 `HashRequired`이다.
- 공개 사유, INSERT 문, 스키마, 트랜잭션 한도, 판정, 프롬프트, 화면 심사 규칙은 그대로 둔다.

보강 후 실패 환경에서 저장 실패 클릭을 한 번 더 한다. 조건은 1단계와 같다. 저장이 성공하면 Gemini로 넘어가므로 멈춘다.

## 3. 코드가 확인된 뒤 수정은 하나

| 확인된 값 | 의미 | 수정 |
| --- | --- | --- |
| `P2028`이고 `elapsedMs`/`limitMs`가 15초에 닿음 | 트랜잭션 안에서 하는 일이 한도를 넘김 | 저장 트랜잭션 범위만 조정 |
| `P2028`이고 `elapsedMs`/`limitMs`가 비어 있음 | transaction pooler가 interactive transaction을 끊은 경우에 해당 | 풀러와 트랜잭션 방식만 조정. 타임아웃 증가와 같은 수정으로 처리하지 않음 |
| `P2010` + `sqlState` `42703` 또는 `42P01` | raw SQL 기준 컬럼·테이블 불일치. `P2021`/`P2022`는 이 경로의 1차 코드가 아님 | 마이그레이션은 실행하지 않고, 필요한 스키마 변경만 문서화해 별도 승인 |
| `P2002`, 또는 상위 `23505`, 또는 `P2010` + `sqlState` `23505` | 새 `contentHash` 저장 중 중복. 현재 멱등 처리는 상위 `P2002`/`23505`만 재조회함 | 기존 근거 재조회에 `P2010`의 `23505`를 포함 |
| 그 외 연결 오류 | Supabase 또는 Vercel DB 연결 문제 | 저장 방식과 사용자 문구는 유지하고, 서버 진단만 유지 |
| `evidence.persist.hash` | throw 없이 해시가 없어 실패 | 해시 누락 경로만 수정. 판정·프롬프트·화면 심사 규칙은 유지 |
| 코드가 이미 충분하고 로그가 플래그 뒤에만 숨겨져 있음 | 원인 수정이 없음 | 사용자 문구 `PERSISTENCE_FAILED`는 유지하고, 서버 진단 게이트만 조정 |

DB 마이그레이션과 `prisma/schema.prisma` 변경은 스키마 불일치가 확인된 뒤의 별도 승인 대상이다. 핵심 판정, 프롬프트, 화면 심사 규칙은 변경하지 않는다.

## 4. 검증

수정이 정해진 뒤에만 한다.

- 저장 경로 단위 테스트. 실패 테스트를 먼저 작성한다.
- 기존 Jury 회귀 테스트.
- Production 빌드.
- Preview 배포로 코드 경로가 깨지지 않는지만 확인한다. Preview 저장 성공은 Production 원인 해소가 아니다.
- Gemini 위원 심사 시작 확인은 저장 수정이 확인된 뒤의 별도 단계다. 이 클릭은 `tenantReviewCore`의 유료 호출이다. 실행 전에 호출 여부를 보고하고, 승인 후에만 Preview에서 한 번 확인한다.

## 5. Production 반영 전 보고

Production 배포 전에 다음을 보고하고 승인을 받는다.

- 변경 파일과 커밋
- 예상 Production 영향
- DB·마이그레이션 변경 여부
- 추가 유료 호출 여부. 진단용 실패 재시도는 관찰 재실행과 Gemini를 포함하지 않는다. 위원 심사 시작 확인만 Gemini를 호출한다.
- 실패 환경의 진단 결과와 Preview 경로 검증 결과

## 진단 결과 (2026-10-28)

Production `jury.aisleshub.com`, 배포 `dpl_BrcpfyD1BETEK46urJj7cTMF9unS`, 14:44:23Z.

`evidence.persist` / `PrismaClientKnownRequestError` / `P2010` / `sqlState` `23505` / `driverKind` `UniqueConstraintViolation`. 타임아웃 아님. 컬럼·테이블 이름은 드라이버가 주지 않음. 위원 심사는 시작되지 않음.

같은 측정값의 지표 id가 근거 id를 포함하지 않아, 목적이 다른 새 근거가 기존 `JuryNormalizedMetric` 기본키와 충돌한다. 근거 id도 목적을 포함하지 않아 목적만 다른 행이 같은 기본키를 쓴다. 충돌 후 롤백되면 새 목적의 기존 행 재조회는 빈다.

수정은 두 가지가 아니라 저장 멱등 한 가지다.

- 지표 id는 근거 id를 포함한다. 근거 id는 목적을 포함한다. 내용 해시는 그대로다.
- `P2010` 안의 `23505`도 기존 근거 재조회로 처리한다.

스키마, 마이그레이션, 판정, 프롬프트, 화면 심사 규칙은 변경하지 않는다. 이 수정은 아직 Production에 배포하지 않는다. 저장이 성공하면 다음 클릭이 Gemini 위원 심사로 이어진다.

## 승인 질문

1. 1단계를 코드 변경 없이, 22:31:22 로그가 나온 환경의 `JURY_TEST_DIAGNOSTICS=1`과 저장 실패 재시도 한 번으로 시작할까요?
2. 그 로그가 `P2010`이거나 줄이 없을 때만 2단계 진단 보강을 넣을까요?

# Plan: Jury 홈과 콘솔 문구·동선

**Status:** 승인됨. 2026-10-30. 판정, 프롬프트, 화면 심사 규칙, 스키마는 바꾸지 않는다.

홈의 개선 작업 숫자는 열림·전달됨·보류됨·승인 필요의 합계로 맞추고, 상단 안내도 그 합계를 쓴다. 확인이 필요한 결과는 `filter=attention` 결과 목록으로 연결한다. 서비스 카드는 전체 수와 상태별 건수를 보여주고, 심사 근거는 조직 전체 저장 건수라고 적는다. 최근 활동과 감사 이력은 이름·제목을 우선 보여주고 ID는 복사한다. 감사 이력에는 기간 필터를 둔다. 운영 지표는 `/operations`를 허용 경로에 넣어 홈으로 떨어지지 않게 한다. 결과의 영어 원문은 브라우저 번역 안내를 항상 보이게 하고, 미검사와 근거 강도는 다른 기준이라고 적는다. 확인 완료·검증 필요·수정 필요는 저장 전에 되돌릴 수 없음을 확인받는다. 개선 추적의 중단 코드, 자동화 상태, 권한 코드는 한국어 표시로 바꾼다. 초대 취소 API는 없어서 안내만 남긴다. 서비스 목록 표의 열 순서는 바꾸지 않는다.

# Plan: Jury 모바일 메뉴

**Status:** 승인됨. 2026-10-30. 판정, 프롬프트, 화면 심사 규칙, 스키마는 바꾸지 않는다. 데스크톱 가로 메뉴는 유지한다.

너비 720px 이하와 높이가 낮은 가로 화면에서는 상단을 한 줄로 둔다. 왼쪽은 현재 화면 이름, 오른쪽은 44px 이상의 메뉴 버튼이다. 메뉴는 본문을 밀어 내리지 않고 덮으며, 배경·닫기·Esc로 닫힌다. 항목은 줄 전체가 눌린다. 조직 선택, 사용자, 역할, 로그아웃은 패널 아래로 옮긴다. 메뉴 줄은 스크롤에도 남고, 서비스 영역 탭은 그 아래에 붙는다.

# Plan: Jury 모바일 본문

**Status:** 승인됨. 2026-10-30. 구현 반영. 가입 승인과 함께 운영 배포한다. 판정, 프롬프트, 화면 심사 규칙, 스키마는 바꾸지 않는다. 데스크톱 표와 가로 메뉴는 유지한다. 서비스 목록 표의 열 순서는 바꾸지 않는다.

메뉴가 나오는 화면에서 메뉴 줄은 노치와 하단 막대를 피하고, 열린 메뉴는 보이는 화면 높이를 쓴다. 구성원·초대·서비스 권한·가입 관리 표와 결과 목록은 그 화면에서 한 건씩 세로로 보여 준다. 단계, 관리 카드, 페이지 상단 동작도 한 줄로 내린다. 서비스 탭과 콘솔 버튼, 가입 대기 화면의 로그아웃은 44px 이상이다. 서비스 탭 오른쪽 가장자리는 이어진 탭이 있음을 보여 준다.

# Plan: Jury 가입 승인

**Status:** 승인됨. 2026-10-30. 구현 반영. 운영 배포는 따로 확인한다. 판정과 프롬프트는 바꾸지 않는다. 가입 상태 저장을 위한 스키마 추가는 이 계획에 포함된다.

## 목표

직접 가입한 계정은 이메일 인증 후 승인 대기이다. `skidraw4@gmail.com`이 승인하기 전에는 Jury 콘솔과 저장 동작을 쓸 수 없고, 대기 화면만 본다. 거절하면 사유를 저장하고, 그 계정으로 로그인한 뒤에 사유를 보여 준다.

## 상태

계정마다 `PENDING`, `APPROVED`, `REJECTED` 중 하나다. 거절 사유는 비울 수 없고 500자 이하다. 조직 역할과는 별개다. 승인은 조직 만들기를 대신하지 않는다. 승인된 계정은 지금처럼 조직이 없으면 조직 만들기로, 있으면 콘솔로 간다.

## 입장 순서

1. 로그인하지 않은 사람은 지금처럼 소개 화면이다.
2. 이메일이 아직 인증되지 않은 사람은 지금처럼 인증 안내만 본다. 승인 목록에도 올리지 않는다.
3. 인증된 뒤 상태가 `PENDING`이면 대기 화면만 본다. `REJECTED`이면 거절 사유 화면만 본다.
4. `APPROVED`만 콘솔로 간다.

대기·거절 계정은 `/jury/reviews` 같은 주소를 직접 열어도 해당 화면으로 돌아간다. 조직 만들기와 서버 저장도 같은 상태에서 거부한다.

## 기존 계정

이 기능이 들어가기 전에 있던 계정은 `APPROVED`로 둔다. 여기에는 관리자 계정 `skidraw4@gmail.com`도 포함된다. 그래서 지금 콘솔을 쓰는 계정과 가입 관리 계정이 잠기지 않는다.

기능 이후에 생긴 계정은 행이 없으면 대기이다. Jury 가입이 아닌 다른 가입으로 콘솔에 들어오려 해도 승인 목록에 올라간다.

## 초대

조직 초대를 수락하면 그 계정은 `APPROVED`가 된다. 직접 가입 대기열을 거치지 않는다. 이미 거절된 계정이라도 초대를 수락하면 승인으로 바뀌고 사유는 지운다.

## 대기 화면

대기 중임을 알리고, 「다시 확인」으로 승인 여부를 다시 읽는다. 「소개 화면으로」는 세션을 끊은 다음 비로그인 `/jury`로 보낸다. 로그인된 링크 이동은 쓰지 않는다. 로그아웃도 둔다.

거절 화면도 같은 로그아웃과 소개 화면 이동을 두고, 저장된 사유를 보여 준다. 비밀번호가 틀린 로그인에는 사유를 보여 주지 않는다.

## 가입 관리

상단 메뉴 「가입 관리」는 서버가 확인한 세션 이메일이 `skidraw4@gmail.com`일 때만 보인다. 비교는 소문자와 앞뒤 공백을 정리한 값으로 한다. 다른 계정은 화면이 없어도 주소로 승인·거절을 실행할 수 없다.

목록에는 이메일, 신청 시각, 상태가 보인다. 승인할 수 있다. 거절에는 사유가 필요하다. 거절된 계정은 나중에 승인할 수 있고, 그때 사유는 지운다. 같은 이메일로 다시 가입하는 경로는 만들지 않는다.

대기 행이 새로 생기면 기존 메일 발송으로 `skidraw4@gmail.com`에 한 번 알린다. 페이지를 열 때마다 다시 보내지 않는다.

## 데이터

공용 `User`에 넣지 않고 Jury 전용 가입 상태 표를 추가한다. 사용자 id, 상태, 거절 사유, 결정 시각, 결정한 사용자 id를 둔다. 마이그레이션으로 기존 사용자에게 `APPROVED` 행을 만든다. 코드보다 마이그레이션을 먼저 적용해야 한다.

## 테스트

실패하는 테스트부터 작성한다. 기존 계정은 승인, 신규 계정은 대기, 초대 수락은 승인, 거절은 사유가 없으면 실패, 관리자 이메일이 아니면 결정 실패, 대기·거절은 콘솔 저장을 거부하는 경우를 포함한다.

## 하지 않는 것

판정, 프롬프트, 화면 심사 규칙은 바꾸지 않는다. 조직 소유자 역할로 가입을 승인하지 않는다. 승인만으로 조직을 만들지 않는다. Production 배포는 이 계획의 구현 승인과 별도로 확인한 뒤에 한다.

# Plan: Jury 위원회 토론 이미지

**Status:** 승인됨. 2026-11-02. 첨부 시트를 10개 장면으로 나눠 결과 화면 배너에 쓴다. 장면 선택은 저장된 토론 신호만 보고, 최종 판정 코드는 입력으로 받지 않는다. 판정, 프롬프트, 스키마, 프로덕션 DB, 배포는 포함하지 않는다.

# Plan: Jury 위원회 UI

**Status:** 승인됨. 2026-11-02. 밝은 테마는 콘솔·로그인·소개까지, 메뉴는 지금 구조, 상세 토론은 위원 의견 탭, 진행 중은 `RUNNING`만. 판정, 프롬프트, 스키마, 프로덕션 DB, 배포는 이 계획에 포함하지 않는다.

## 목표

Jury를 근거를 두고 토론하는 AI 위원회로 읽히게 한다. 밝은 배경, 딥 네이비 글자, 차분한 블루·틸을 공통 토큰으로 쓴다. 결과는 긍정 녹색, 조건부 노랑·주황, 부정 빨강, 검토 중 블루로 구분한다. 카드와 여백으로 핵심과 부가 정보를 나눈다. 기본 문구는 한국어다. 영문은 브랜드명, 모델명, 이미 저장된 영어 원문에만 둔다.

## 화면 대응

새 주소를 만들지 않는다. 지금 경로를 유지한다.

| 개편 항목 | 지금 화면 | 적용 |
| --- | --- | --- |
| 메인 | `/` | 카드로 전체 심사, 완료, 진행 중, 최근 결과, 최근 활동을 보여 준다. 심사 요청 버튼은 `/evidence`로 간다. |
| 심사 요청 | `/evidence` | 지금 입력과 저장은 유지하고, 묶음·안내·필수 표시·제출 전 확인만 정리한다. |
| 심사 목록 | `/reviews` | 목적, 요청·완료 시각, 상태, 결론, 요약을 목록으로 보여 준다. 지금 필터를 유지한다. |
| 심사 결과 | `/reviews/[id]` 요약 | 위쪽은 빈 토론 영역, 그 아래 결론, 한 문장 요약, 검토 관점, 토론 핵심, 위원 의견으로 가는 링크. |
| 상세 토론 | 같은 결과의 위원 의견 탭 | 위원 의견, 주장, 근거, 다른 의견, 결론을 지금 데이터로 구분한다. |
| 사례 | `/reviews` | 별도 사례 목록이나 목업을 만들지 않는다. |
| 계정·관리 | 로그인, 가입, 대기, 초대, 설정, 조직, 서비스 | 같은 토큰을 씌운다. 이용량·결제 화면은 만들지 않는다. |

심사 진행 중은 심사 요청이 실제로 진행 중인 건만 센다. 개선 작업의 남은 건수와 섞지 않는다.

## 디자인 시스템

`jury.module.css` 토큰과 지금 버튼, 배지, 입력, 카드, 표, 빈 화면, 알림을 밝게 맞춘다. 화면마다 새 스타일을 만들지 않는다. 상단 메뉴와 모바일 메뉴는 유지한다. 사이드 메뉴는 추가하지 않는다.

토론 이미지는 자리만 둔다. 이미지가 없어도 결론과 설명이 보인다. 장면 선택 규칙은 나중에 설계하고, 이번 작업에서 결과를 그림으로 단정하지 않는다.

## 순서

1. 공통 토큰과 버튼·배지·카드
2. 심사 결과 요약과 위원 의견 탭
3. 홈과 결과 목록
4. 심사 요청 묶음과 제출 전 확인
5. 로그인, 가입, 대기, 설정, 조직, 서비스
6. PC와 모바일에서 같은 정보인지 확인

실패하는 화면 계약 테스트부터 작성한다. 결론 값은 지금 표시 모델에서만 온다.

## 하지 않는 것

판정, 프롬프트, 스키마, 프로덕션 DB, 배포, 이미지 생성, 목업 심사, 새 URL, 사이드 메뉴.

## 승인 질문

1. 밝은 테마를 콘솔과 로그인·소개 화면까지 적용할까요?
2. 사이드 메뉴 없이 지금 상단 메뉴와 모바일 메뉴를 유지할까요?
3. 상세 토론을 새 주소가 아니라 결과 화면의 위원 의견 탭에 둘까요?
4. 진행 중 건수는 진행 중인 심사 요청만 셀까요?

# Plan: Jury 위원회 UI 마감

**Status:** 승인됨. 2026-11-02. 사용자 지시: 전체 점검 후 개선안대로 수정하고 배포한다. 위 UI 계획의 "배포하지 않는다"는 이 마감 작업에서만 해제한다.

## 범위

화면을 새로 배치하지 않는다. 이미 적용된 토큰, 메뉴, 결과 구조, 진행 중 집계는 유지한다. 아래만 맞춘다.

- 소개 화면과 공유 설명의 안내 문구를 한국어로 바꾼다. 브랜드명 AIsles Jury, AIsles Studio, Google은 유지한다.
- 밝은 배경에서 흐린 글자색을 읽히는 색으로 바꾼다. 소개 단계 색, 로그인 흐름의 에이전트 색, 구성원 삭제 확인, 매뉴얼 링크 폴백, 완료 단계 알약.
- 현재 단계 알약은 공통 틸 `#0e7490`을 쓴다.
- 조직 표가 콘솔 토큰 밖에서도 밝은 표면을 쓰도록 폴백을 맞춘다.
- Jury 껍데기가 있을 때 문서 배경도 `#f4f7fb`로 두어 스크롤 밖이 어둡게 비치지 않게 한다.

판정, 프롬프트, 스키마, 프로덕션 DB, 새 주소, 사이드 메뉴는 바꾸지 않는다. 수정 후 이 작업 폴더에서 프로덕션 배포한다.

# Plan: Jury 메뉴 설명 이미지

**Status:** 승인됨. 2026-11-02. 사용자 지시: 이미지가 필요한 부분은 제작해서 적용하고 이 개선안으로 작업한다. 배포는 이 승인에 포함되지 않는다.

## 판단

페이지가 어려운 이유는 요소가 많아서가 아니다. 카드와 표만 있어서 단순해 보이지만, 그 메뉴가 심사 과정에서 무슨 역할인지는 제목만으로 안 보인다. 상단 이미지는 지금 데이터를 그리는 그림이 아니라, 이 페이지의 역할을 알려 주는 그림일 때 맞다.

결과 화면의 토론 그림과는 역할이 다르다.

| | 결과 상세의 토론 그림 | 메뉴 설명 그림 |
| --- | --- | --- |
| 하는 일 | 그 심사의 저장된 토론 상황 | 이 메뉴가 무슨 화면인지 |
| 바뀌는 기준 | 저장된 토론 신호 | 페이지마다 고정 |
| 없어도 | 결론은 그대로 읽힘 | 제목과 설명 문장으로 읽힘 |

## 넣는 곳

상단 메뉴 일곱 곳의 목록 화면에만 둔다. 주소는 늘리지 않는다.

| 메뉴 | 경로 | 그림이 보여줄 역할 | 옆 문장 |
| --- | --- | --- | --- |
| 홈 | `/` | 오늘 할 일과 최근 심사를 모아 보는 현황판 | 오늘 할 일과 최근 심사를 보는 화면입니다. |
| 심사 요청 | `/evidence` | 근거 자료를 모아 심사를 요청하는 자리 | 심사에 쓸 근거를 만들고 심사를 요청하는 화면입니다. |
| 결과 | `/reviews` | 끝난 심사들의 결론을 나란히 보는 목록 | 끝난 심사의 결론과 요약을 비교하는 화면입니다. |
| 서비스 | `/services` | 심사가 바라보는 서비스 연결 | 심사가 바라보는 서비스 연결을 보는 화면입니다. |
| 개선 | `/improvements` | 심사에서 나온 고칠 일을 진행 상태로 정리 | 심사에서 나온 개선 작업의 진행을 보는 화면입니다. |
| 감사 이력 | `/audit` | 누가 언제 무엇을 했는지 적힌 기록장 | 누가 언제 무엇을 했는지 보는 화면입니다. |
| 관리 | `/settings` | 조직, 구성원, 연결을 정리하는 자리 | 조직, 구성원, 연결을 관리하는 화면입니다. |

결과 한 건(`/reviews/[id]`)에는 설명 그림을 넣지 않는다. 그 상단은 지금 토론 그림과 최종 결론이 맡는다. 변경 검사, 재심사, 전달 같은 결과 하위 단계에도 넣지 않는다. 운영 지표, 자동화, 에이전트, 탐색, 조직 하위 화면, 가입 관리에도 넣지 않는다.

## 그림 조건

- 일곱 장은 한 제품으로 보이게 밝은 배경, 딥 네이비, 틸을 공유한다. 장면은 페이지마다 달라야 한다. 결과 상세의 회의실 다섯 사람을 줄여 모든 메뉴에 반복하지 않는다.
- 그림은 건수, 결론, 수용·확인·반려를 그리지 않는다. 홈의 「진행 중 2건」과 그림이 어긋나지 않게, 역할만 그린다.
- 제목 줄 옆에 둔다. 높이는 72px을 넘기지 않는다. 휴대폰에서는 제목 위에 두되, 그림 칸은 96px을 넘기지 않아 본문이 한 화면 아래로 밀리지 않게 한다.
- 그림 옆이나 바로 아래에 위 표의 한국어 한 줄을 보인다. 작은 그림만으로 설명하지 않는다.
- 이미지 로드에 실패하거나 파일이 없어도 문장, 제목, 본문은 그대로 보인다.
- 대체 텍스트는 문장과 같게 한다. 장식용으로 비우지 않는다.

## 구현

1. 실패하는 화면 계약 테스트를 먼저 쓴다. 일곱 경로에 설명 그림과 문장이 있고, 결과 상세에는 이 컴포넌트가 없으며, 문장에 결론 코드와 건수 단정이 없는지를 본다.
2. `PageHeader`가 있는 일곱 목록에만 공통 안내 컴포넌트를 붙인다. 기존 제목, 설명, 표, 버튼, 집계는 유지한다.
3. 안내 이미지는 가로 640, 세로 360으로 맞춘 뒤 화면에서는 72px 높이에 맞춘다. 파일은 `public/jury/guides/`에 둔다.
4. 빌드, 타입체크, 관련 테스트를 돌린다. 로컬에서 일곱 화면과 결과 한 건, 390px 너비를 확인한다.

## 하지 않는 것

판정, 프롬프트, 스키마, 프로덕션 DB, 배포, 새 URL, 사이드 메뉴, 메뉴 이름 변경, 표 열 재설계, 결과 상세의 토론 그림 교체. 승인 전에는 이미지 파일을 만들지 않는다.

# Plan: Jury 메뉴 설명 이미지 모바일 배치

**Status:** 승인됨. 2026-11-02. 사용자 지시: 승인하고 수정한 뒤 배포까지 진행한다.

## 판단

휴대폰에서 설명 그림이 제목 옆에 남아, 글이 좁은 칸에서 줄바꿈되고 그림 아래에 빈 칸이 생긴다. 서비스 화면은 그림 위쪽이 제목이 아니라 그 위의 작은 글에 맞춰진다.

## 배치

- 기준은 콘솔과 같다. 너비 720px 이하, 그리고 높이 500px 이하이면서 너비 932px 이하.
- 그 화면에서는 그림, 제목, 한 줄 설명, 기존 설명 순으로 세로로 쌓고 왼쪽 정렬한다.
- 그림 높이는 72px을 유지한다. 가로로 늘리지 않는다. 칸은 96px을 넘기지 않는다.
- 넓은 화면은 제목 왼쪽에 72px로 둔다.
- 일곱 목록이 같은 규칙을 쓴다. 문장, 그림 파일, 결과 상세의 토론 그림은 바꾸지 않는다.

## 하지 않는 것

판정, 프롬프트, 스키마, 프로덕션 DB, 새 URL, 사이드 메뉴, 이미지 재제작.

# Plan: Jury 읽기 순서와 다음 행동

**Status:** 승인됨. 2026-11-02. 사용자 지시: 제안한 순서대로 진행하고, 이어서 배포까지 진행한다.

## 판단

홈의 건수와 결과의 「확인 필요」 필터는 이미 다음 행동을 보여 준다. 남은 어려움은 두 가지다.

저장된 영어 요약과 내부 코드가 홈, 결과, 활동에 그대로 보인다. `statusSummary`는 영어 문장이고, 그 안에 `SEMANTICALLY_AMBIGUOUS` 같은 판정 코드가 섞인다. 서비스 목록은 390px에서 배지가 세로로 쌓이지만 칸 이름이 없다. 화면에는 「준비 완료」, 「검증 필요」, 「2」, 「완료」, 「10일 전」만 보여 연결 상태인지 최근 결론인지 구분되지 않는다. 결과 목록은 이미 `data-label`로 칸 이름을 반복한다. 서비스 목록은 그 패턴이 없다.

말은 이미 있는 한국어 사전으로 바꾼다. 없는 문장을 모델로 만들거나 저장된 요약을 다시 쓰지 않는다.

## 순서

한 번에 모든 메뉴를 다시 그리지 않는다. 아래 순서대로 하고, 앞 단계의 화면 계약 테스트가 통과한 뒤에 다음으로 간다.

### 1. 결과와 활동을 한국어로 읽기

보이는 첫 문장은 저장된 결론 코드의 기존 안내다. `ACCEPT`, `VERIFY`, `REWORD`는 `DECISION_GUIDANCE`의 문장을 쓴다. 영어 `statusSummary`와 그 안의 코드는 「원문 보기」 안에만 둔다.

적용 위치는 홈의 최근 심사 결과, 결과 목록의 한 줄 결론, 결과 상세의 요약 첫 줄이다. 결론 배지와 건수는 유지한다.

활동과 감사 이력의 필터·상태도 같은 방식이다. `auditActionLabel`에 없는 이벤트만 사전에 한국어를 추가한다. 원래 코드는 탭하면 펼쳐지는 「원래 값」에 둔다. 마우스 호버로만 보이게 두지 않는다.

홈의 최근 활동은 모바일에서 3건만 펼치고 나머지는 「더 보기」다. 한 줄은 「누가 · 무엇을 · 언제」다.

### 2. 모바일에서 상태의 이름을 붙이기

기준은 콘솔과 같다. 너비 720px 이하, 그리고 높이 500px 이하이면서 너비 932px 이하. 서비스 목록의 390px 화면도 여기에 포함된다.

서비스 목록은 결과 목록과 같이 카드가 되고, 각 값 위에 칸 이름을 반복한다. 카드 순서는 서비스 이름, 연결 상태, 다음 행동, 그다음 나머지 상태다. 나머지 상태는 「다른 상태」로 접는다. 삭제 버튼은 지금처럼 확인 절차를 유지한다.

서비스 상세의 `개요·연결 설정·관찰 결과·심사·개선·기록`은 좁은 화면에서 줄바꿈되거나, 현재 탭 이름으로 고르는 목록이 된다. 화면 밖으로 밀려 선택되지 않은 탭이 사라지지 않게 한다.

결과 목록은 상태, 결론, 권장 조치를 긴 식별자와 영어 요약보다 위에 둔다. 요약은 접는다.

개선 목록은 제목을 두 줄 이상 보여 주고, 카드 또는 「상세」 버튼으로 들어간다. 이미 저장된 중단 이유가 있으면 「막힌 이유」와 「다음 행동」을 목록에 한 줄씩 둔다. `STOPPED_GATE`와 긴 ID, 원시 시각은 「기술 정보」로 접는다. 화면의 말은 기존 사전을 쓴다. 예: 변경 검토에서 중단됨.

감사 이력은 모바일에서 날짜·검색·활동 필터를 접는다. 기록 카드는 「누가 · 무엇을 · 언제」다.

관리 첫 화면은 같은 링크를 「조직·접근」과 「운영·자동화」 두 묶음으로만 나눈다. 카드 설명은 한 줄 부제로 줄인다. 자동화는 현재 상태와 다음 조치를 한 문장으로 보여 준다.

### 3. 심사 요청에서 다음 단계로 이어 주기

주소는 늘리지 않는다. 직접 입력한 근거와 연결에서 모은 근거는 카드마다 가능한 작업 하나와 그 버튼만 보여 준다. 입력 근거는 심사 요청으로, 연결 수집 근거는 해당 서비스의 심사 시작으로 간다.

휴대폰의 입력 폼은 기간, 지표, 제출 확인의 세 구간으로 접힌다. 제출 버튼은 그 폼의 마지막에 둔다.

지표 이름은 이미 있는 한국어 이름을 쓴다. `totalViews`는 전체 조회 수, `commentCount`는 전체 댓글 수다. 각 항목 아래 예는 한 줄이다. 「측정되지 않음」을 고르면 값 칸은 비활성으로 두고 0을 넣지 않는다. 사용 가능이면서 값이 0이면 숫자 0으로 보여 준다.

### 4. 관리 문구만 보강

초대 화면은 만료 시각과 「이 화면에서는 취소할 수 없음」을 입력 옆에도 보여 준다. 초대를 취소하는 동작은 접근 권한을 바꾸므로 이 계획에 넣지 않는다.

조직 만들기에는 새 조직이 지금 조직의 심사와 서비스를 옮기지 않는다는 한 줄을 둔다. 서비스 추가는 지금 입력을 연결 방식, 이름, GitHub 순서로 번호만 붙인다. 가입 관리는 대기 없음 안내를 유지한다. 신청이 있을 때는 승인·거절과 사유가 390px에서도 버튼 가까이 보이게 한다.

보안 화면에서 바꿀 수 없는 항목은 「읽는 화면」이라고 적고, 변경이 있는 관리 화면으로 연결한다. 서비스 권한은 저장 뒤 바뀐 서비스의 결과를 그 자리에서 보여 준다.

## 구현

1. 실패하는 화면 계약 테스트를 먼저 쓴다. 홈과 결과의 첫 요약은 영어 원문과 `SEMANTICALLY_AMBIGUOUS`를 그대로 보이지 않는다. 서비스 목록의 모바일 칸은 이름, 연결 상태, 다음 행동 순이며 칸 이름이 있다. 측정되지 않음은 0과 다른 표시다.
2. 1단계의 문구부터 맞춘 뒤 2, 3, 4 순서로 간다.
3. 390px과 넓은 화면에서 홈, 서비스 목록, 결과 목록, 심사 요청, 감사 이력을 확인한다.

## 하지 않는 것

판정, 프롬프트, 저장된 요약의 재작성, 모델 번역, 스키마, 프로덕션 DB, 배포, 새 URL, 사이드 메뉴, 진행 중 정의 변경, 초대 취소, 확인 없는 삭제. 메뉴 설명 그림과 결과 상세의 토론 그림은 그대로 둔다.

# Plan: Jury 기본 화면의 한국어와 짧은 흐름

**Status:** 승인됨. 2026-11-02. 사용자 지시: 승인한다. 구현은 이 순서대로 하고, 배포는 포함하지 않는다. 검수 기준은 PC 1920×1032와 모바일 390×844.

## 판단

상태 집계, 확인 필요 링크, 심사 입력 안내, 모바일 결과의 항목명은 반영되어 있다. 남은 문제는 기본 화면에 아직 영어와 내부 코드가 보이고, 휴대폰에서 입력과 탭이 길다는 점이다.

한국어는 이미 있는 안내와 사전만 쓴다. 저장된 영어 문장을 모델로 번역하거나 다시 쓰지 않는다.

## 순서

### 1. 한국어를 기본으로, 원문은 접기

결과 목록, 결과 상세, 요약 모달, 서비스 심사의 영어 안내는 없앤다. 지금 문구는 마우스 오른쪽 클릭으로 브라우저 번역을 하라는 내용이라 휴대폰과 맞지 않는다.

보이는 첫 문장은 저장된 결론의 기존 한국어 안내로 둔다. 영어 문장, 주장, 토론 원문은 「원문 보기」를 열었을 때만 보인다. 요약 모달의 본문도 같다. 모달의 주요 버튼은 「심사 상세로 이동」으로 둔다.

### 2. 기본 화면에서 코드와 식별자 빼기

홈의 최근 활동은 「누가 · 무엇을 · 언제」만 보인다. `ACCEPT`는 확인 완료, `SEMANTICALLY_AMBIGUOUS`는 의미 확인 필요로 보인다. 복사용 ID와 원래 코드는 닫혀 있는 「기술 정보」에만 둔다. 마우스 올리면 보이는 속성만으로 코드를 설명하지 않는다.

개선 상세의 긴 ID, ISO 시각, 파일 경로는 「기술 정보」로 접는다. 기본 화면의 상태는 승인됨, 의미 확인 필요, 변경 검토에서 중단됨처럼 기존 사전을 쓴다. 같은 상태 문장을 두 번 반복하지 않는다.

멈춘 개선에는 「개선 목록에서 작업 이어가기」 링크를 둔다. 주소는 지금 개선 목록이다. 새 실행 버튼은 만들지 않는다.

감사 이력의 활동 필터도 한국어만 보여 준다. 사전에 없는 이벤트는 기본 화면에 「기타 활동」으로 두고, 원래 값은 「기술 정보」에 둔다. 모바일에서도 그 칸을 탭하면 펼쳐진다.

### 3. 휴대폰에서 길이와 탭을 줄이기

심사 요청은 너비 720px 이하에서 기간, 지표, 제출 확인 중 기간만 펼친다. 위에 「1 기간 · 2 지표 · 3 제출」로 지금 위치를 보여 준다. 아래 근거 목록은 5건만 보이고 나머지는 「더 보기」다. 넓은 화면은 지금처럼 펼쳐 둔다.

서비스 상세 탭은 같은 좁은 화면에서 가로 스크롤을 쓰지 않는다. 지금 탭 이름으로 고르는 목록을 보여 주고, 선택하면 지금 주소의 탭만 바뀐다. 옆 탭이 화면 밖에 남지 않게 한다.

서비스 목록은 넓은 화면에서도 이름, 연결 상태, 다음 행동, 현재 결론만 한 화면에 둔다. 나머지 열은 「다른 상태」로 접어 가로 스크롤을 없앤다. 좁은 화면의 카드는 「연결 상태: 연결됨」처럼 이름과 값을 한 줄에 붙인다.

홈, 심사 요청, 서비스, 개선, 관리에서 페이지 역할 문장이 안내 그림 아래와 본문에 반복되면 본문 쪽 반복만 뺀다. 역할과 다른 다음 행동 문장은 한 번만 남긴다.

## 구현

1. 실패하는 화면 계약 테스트를 먼저 쓴다. 결과 화면에 우클릭 번역 안내가 없고, 홈 활동의 기본 줄에 `ACCEPT`와 복사 버튼이 없으며, 좁은 화면의 서비스 탭은 선택 목록이다.
2. 1, 2, 3 순서로 맞춘다.
3. 390px과 1920px에서 홈, 심사 요청, 결과, 서비스 목록과 상세, 개선 상세, 감사 이력을 확인한다.

## 하지 않는 것

판정, 프롬프트, 저장된 요약의 재작성, 모델 번역, 스키마, 프로덕션 DB, 배포, 새 URL, 사이드 메뉴, 초대 취소, 초대 재발송, 확인 없는 삭제. 메뉴 설명 그림과 결과 상세의 토론 그림은 그대로 둔다.

# Plan: Jury 이용 흐름 연결

**Status:** 승인됨. 2026-11-03. 로컬 구현을 마쳤다. 운영 DB에 마이그레이션을 적용하지 않았고, 배포하지 않았다.

## 지금 있는 것

메뉴와 주소는 그대로 둔다. 홈 `/`, 심사 요청 `/evidence`, 결과 `/reviews`, 서비스 `/services`, 개선 `/improvements`, 감사 이력 `/audit`, 관리 `/settings`. 새 사이드바나 새 주소는 만들지 않는다.

랜딩은 이미 있다. 문구는 「검증하고, 개선하고, 다시 심사해요」이고, 흐름은 근거·심사·개선·재심사 네 칸이다. 위원회 그림은 결과 상세에서만 쓰고, 저장된 토론 신호로 고른다.

홈은 서비스 없음, 연결 없음, 진행 중 심사, 심사 없음, 남은 개선, 최근 결과 순으로 다음 행동을 고른다. 진행 중 건수는 RUNNING만 센다.

서비스 연결은 이름, 연결 방식, 식별 정보, GitHub 별도 경로다. 서비스 유형·설명 칸은 없고, 연결이 심사를 시작하지 않는다. 심사는 서비스 화면의 「이 결과로 위원 심사하기」또는 심사 요청 화면의 근거 입력으로 들어간다.

판정은 그대로 둔다. ACCEPT는 확인 완료, VERIFY는 검증 필요, REWORD는 수정 필요, RUNNING은 진행 중이다. 지시서의 「추가 확인 필요」「개선 필요」로 이름을 바꾸지 않는다.

개선 과제는 심사 결과에 연결되어 있다. 상태는 OPEN, HANDED_OFF, GATED, NEEDS_APPROVAL, DONE, STOPPED다. AI가 제안하는 우선순위는 작업 유형으로만 보여 준다. VERIFICATION은 「높음 · 근거 보완」, REWORD는 「보통 · 표현 수정」이다. 사용자가 남기는 우선순위·변경 내용·완료일·주소·메모는 별도 빈 칸이며 심사 판정이 읽지 않는다.

재검증과 이전 결과 비교는 결과 상세의 이력 탭에 있다. 비교할 수 없으면 「비교 불가」로 두고, 좋아졌다고 단정하지 않는다.

최초 로그인 안내를 저장할 사용자 칸은 없다. 관리 화면에 PDF 이용 안내만 있다. Pretendard는 이미지 생성용 굵은 글꼴만 있고, Jury 화면 글꼴로는 불러오지 않는다.

## 이번에 할 일

지금 화면과 주소를 잇고, 개선 작업에 사용자 기록 칸만 더한다. 마이그레이션 파일은 두되 운영 DB에는 적용하지 않는다.

1. 랜딩. 제목은 「서비스 검증이 필요하신가요?」로 두고, 다섯 전문가의 다른 관점·근거·토론·개선 방향을 한 문단으로 적는다. 버튼은 회원가입으로 가는 「검증 시작하기」와, 같은 페이지의 이용 과정으로 가는 「이용 방법 알아보기」다. 위원회 그림은 이미 있는 와이드 이미지를 쓰되 말풍선을 실제 발언처럼 설명하지 않는다. 가치 세 칸과 흐름 한 줄(서비스 연결 → 심사 요청 → AI 위원회 심사 → 결과 확인 → 개선 및 재검증)을 둔다. 결과 예시는 「예시」라고 적고, 실제 결과 문구를 만들지 않는다.
2. 최초 안내. 로그인 사용자에게만, 이 브라우저에 닫기 기록이 없을 때 다섯 단계를 보여 준다. 건너뛰면 그 브라우저에만 기억한다. 관리의 이용 안내 옆에서 다시 열 수 있다. 다른 기기까지 기억하려면 사용자 칸이 필요하므로 이번 범위 밖이다.
3. 홈. 다음 행동 순서는 유지한다. 서비스가 없으면 「아직 연결된 서비스가 없습니다」와 「서비스 연결하기」를 보여 준다. 심사나 개선이 있으면 그 목록으로 잇는다.
4. 서비스 연결. 입력 칸은 지금 지원하는 것만 둔다. 연결 완료 문구와 「심사 요청하기」를 두고, 연결이 심사 시작이 아님을 한 문장으로 적는다. 심사 요청은 그 서비스의 기존 화면으로 간다.
5. 심사 요청과 진행. 새 심사 엔진을 만들지 않는다. 이미 고른 서비스 정보를 다시 받지 않는다. 진행 화면은 저장된 상태만 보여 주고, 끝나지 않은 토론을 진행 중인 대화처럼 그리지 않는다.
6. 결과. 서비스, 결론, 한국어 안내, 검토 관점, 발견, 근거, 개선 제안, 상세 토론 순으로 이미 있는 블록을 읽게 한다. 위원 의견은 접어 둔다. 결과에서 개선 목록으로, 개선 상세에서 이미 있는 재검증과 이력 탭 비교로 잇는다.
7. 개선 목록의 상태 이름은 저장값을 바꾸지 않고 보여 주기만 한다. OPEN은 개선 예정, DONE은 개선 완료, GATED는 보류, 나머지 전달·승인·중단은 지금 사전을 유지한다. 이 이름을 심사 진행 중(RUNNING)과 섞지 않는다.

## 승인된 기록 칸

사용자 우선순위, 실제 변경 내용, 완료일, 참고 주소, 메모는 `JuryImprovementTask`의 빈 칸으로 저장한다. 심사 판정은 이 칸을 읽지 않는다. 상태 저장값은 바꾸지 않고, 목록에서만 OPEN을 개선 예정, DONE을 개선 완료, GATED를 보류로 보여 준다.

## 하지 않는 것

상태를 지시서의 다섯 단계로 저장하지 않는다. 재검증은 새 요청 시스템이 아니라 지금 심사 요청을 다시 쓴다. 비교에 없는 개선 효과를 추정하지 않는다. 글꼴 파일을 새로 받지 않는다. 판정, 프롬프트, 운영 DB 적용, 배포, URL, 사이드바는 바꾸지 않는다. 다른 기기까지 최초 안내를 기억하지 않는다.

## 구현 순서

승인 뒤에만 한다. 실패하는 화면 계약 테스트를 먼저 쓰고, 랜딩, 최초 안내, 홈, 연결 완료, 결과에서 개선으로 가는 링크 순서로 맞춘다. 타입 검사와 관련 테스트를 돌린다. 로그인 세션이 없으면 콘솔 화면은 확인하지 못했다고 적는다.

# Plan: 랜딩 이용 과정 그림

**Status:** 승인됨. 2026-11-03. 사용자 지시: 필요한 이미지를 만들어 추가하고 배포한다.

이용 과정 네 칸에만 그림을 둔다. 원본은 640×360이고, 화면에서는 높이를 120px로 맞춘다. PC와 휴대폰이 같은 파일을 쓴다. 그림 안에는 글자, 말풍선, 건수, 결론을 넣지 않는다. 히어로, 메뉴 설명 그림 7장, 결과 토론 그림 10장은 바꾸지 않는다. 운영 DB 마이그레이션은 적용하지 않는다.

# Plan: 랜딩 2차 히어로와 다섯 위원

**Status:** 승인됨. 2026-11-03. 로컬 랜딩에 이미지 10장을 적용했다. 운영 배포와 DB 마이그레이션은 하지 않았다.

# Plan: 랜딩 캐릭터 일관성

**Status:** 승인됨. 2026-11-03. 사용자 지시서대로 히어로는 유지하고, 초상 5장과 이용 과정 02–04를 다시 만든다. 초상이 히어로와 같은 사람으로 확인된 뒤에만 이용 과정 그림을 만든다. 서비스 연결 그림은 기존 노트북 장면을 유지한다. 운영 배포와 DB 변경은 하지 않는다.

## 지금 있는 다섯 명

결과 화면의 위원 의견은 A부터 E까지다. 표시 이름은 `committeeRoleLabel` 그대로 쓴다.

| 위원 | 역할 | 한 줄 |
| --- | --- | --- |
| A | UX/UI | 화면 구조, 정보 위계, 입력과 버튼, 모바일 배치를 본다. |
| B | 트렌드·유입 | 검색 노출, 첫 화면 메시지, 들어올 때의 동선을 본다. |
| C | 경쟁 서비스 | 핵심 가치가 전달되는지, 기능 흐름에 막힘이 있는지를 본다. |
| D | 기술·성능 | 접근성, 반응형, 성능, 오류, 보안 노출을 본다. |
| E | 커뮤니티·성장 | 다시 찾아오게 하는 흐름과 빈 화면의 다음 행동을 본다. |

사람 이름은 없다. 새로 만들지 않는다. 엔진 안의 F(신뢰·근거)와 Chairman(종합)은 다섯 명 소개에 넣지 않는다. 공개 위원은 A–E다.

## 화면

순서는 히어로, 핵심 가치, 다섯 위원 소개, 이용 과정, 마지막 로그인 안내, 푸터다. 심사 결과 예시 칸은 뺀다. 그 자리에 다른 칸을 넣지 않는다.

히어로 카피, 검증 시작하기, 이용 방법 알아보기, 로그인, 계정 만들기는 유지한다. 히어로 그림 아래 문장은 「서로 다른 전문 관점을 가진 5명의 AI 심사위원이 근거를 바탕으로 검토하고 토론합니다.」로 바꾼다.

소개 칸 제목은 「5명의 전문가 AI가 함께 심사합니다.」다. 카드에는 초상, 위원 기호, 역할명, 한 줄을 둔다. PC에서는 다섯 칸, 좁은 화면에서는 세로로 쌓되 초상은 96px을 넘기지 않는다.

이용 과정 그림은 높이 120px을 유지한다. 글자는 카드 문장으로만 보여 주고 그림 안에는 넣지 않는다.

## 이미지 10장

모두 `public/jury/landing/`에 둔다. 결과 상세가 쓰는 `/jury/committee/06-focused-debate.webp`는 바꾸지 않는다.

1. `hero-committee.webp` 1280×720. 다섯 명이 같은 밝은 회의실에서 각자 자료를 본다. 가운데 한 명이 회의를 주도하지 않는다. 얼굴은 가운데에 둔다. 글자, 말풍선, 점수는 없다.
2. `reviewer-a.webp`부터 `reviewer-e.webp`. 히어로와 같은 다섯 사람의 정면 초상. 512×512. 복장과 머리 모양을 히어로와 맞춘다.
3. 이용 과정 네 장. 640×360. 히어로와 같은 화풍이다.
   - `process-connect.webp`: 한 사람이 노트북으로 서비스를 등록한다. 화면 글자는 없다.
   - `process-request.webp`: 같은 다섯 명이 등록된 자료를 각자 다른 자세로 보기 시작한다.
   - `process-result.webp`: 같은 다섯 명의 의견이 모인 빈 보고서와 도형을 확인한다. 결론 문구는 없다.
   - `process-recheck.webp`: 개선 전후를 나란히 비교한다. 과제 문장은 없다.

그림에 없는 기능은 그리지 않는다. 자동 수정, 에이전트 실행, 점수, 법령 문서는 넣지 않는다.

## 하지 않는 것

판정, 프롬프트, 콘솔 화면, URL, 글꼴 파일 추가, 운영 DB, 배포. Pretendard는 지금처럼 페이지 글꼴로 불러오지 않는다.

# Plan: 연결되지 않은 GA4·DB 의견

**Status:** 승인됨. 로컬 반영. 저장 결과, 운영 DB, 배포는 바꾸지 않는다.

## 판단

제안은 맞다. 연결되지 않은 GA4와 데이터베이스를 매번 문제처럼 말하는 것은 심사 결과가 아니다. 그 자료가 없어서 수치 분석을 못 했다는 한계다. 위원 의견마다 반복하지 않고, 아래에 한 번만 안내하는 편이 맞다.

다만 저장된 위원 문장을 단어로 잘라 숨기지는 않는다. 한 문단에 화면 문제와 GA4·DB 언급이 같이 있다. 문장을 지우면 실제 화면 의견까지 빠진다.

데이터베이스는 고객이 고르는 연결 방식이 아니다. GA4만 연결 방식(`GA4_VIEWER`)이 있다. 데이터베이스 수치는 심사 자료 안의 DB 집계다. 그래서 “연결됨”은 그 심사 자료에 그 출처의 값이 있는지로 본다.

## 적용

1. 위원 의견 아래에 고정 안내를 둔다. GA4 값이 없으면 GA4를, DB 집계 값이 없으면 데이터베이스를 안내한다. 둘 다 있으면 안내를 보여 주지 않는다. 수나 결론은 만들지 않는다.
2. 이후 심사부터, 값이 없는 출처는 제품 문제로 쓰지 말라고 프롬프트에 한 줄을 더한다. 판정 코드, 주장 보정, 점수는 바꾸지 않는다.
3. 이미 저장된 의견은 고치지 않는다. 예전 결과에는 그 문장이 남아 있고, 안내만 추가로 보인다.

## 하지 않는 것

저장된 의견을 다시 쓰거나 키워드로 삭제하지 않는다. 없는 연결을 만든 것처럼 말하지 않는다. 운영 DB와 배포는 이 승인에 포함하지 않는다.

# Plan: Jury 공통 레이아웃과 메뉴 UI 통일

**Status:** 승인됨. 로컬 반영. 운영 DB와 배포는 하지 않는다.

## 범위

공통 헤더, 사이드바 그룹, 심사 요청 폼의 겉모양, 대시보드 빈 상태, 나머지 콘솔 화면의 카드·버튼·입력 스타일. API, DB, 인증, 권한, 심사 엔진, 프롬프트, 저장된 심사 결과는 바꾸지 않는다. 운영 DB 쓰기와 운영 배포는 하지 않는다.

## 헤더

데스크톱에서는 모든 콘솔 메뉴가 같은 상단 줄을 쓴다. 왼쪽에는 현재 페이지 제목을 두지 않고, 조직과 사용자만 둔다. 페이지 제목은 본문에 남긴다.

- 조직 선택, 조직 만들기, 조직 관리를 하나의 조직 메뉴로 묶는다. 이동 주소는 지금과 같다. 조직 전환은 기존 `switchJuryOrganization`, 만들기는 `/organization/create`, 관리는 `/settings`다.
- 사용자 이름, 역할, 로그아웃을 하나의 사용자 메뉴로 묶는다. 로그아웃 동작은 기존 `LogoutButton`이다.
- 헤더 높이와 본문과의 간격은 메뉴마다 같다. 헤더는 본문 위에 있고 카드를 덮지 않는다.

모바일에서는 지금처럼 상단 헤더를 숨기고, 메뉴 오버레이 안의 계정 영역에 조직 선택과 사용자, 로그아웃을 둔다. 이 계정 영역 문자열에는 `조직 관리`를 넣지 않는다. `조직 관리` 글자는 데스크톱 헤더에만 남긴다. 모바일에서 조직 설정은 기존 메뉴 `관리`로 간다.

## 사이드바

네이비 배경은 유지한다. 메뉴 주소와 표시 이름은 바꾸지 않는다. 테스트가 고정한 이름은 `홈`, `심사 요청`, `결과`, `서비스`, `개선`, `감사 이력`, `관리`다. 가입 관리 권한이 있을 때만 `가입 관리`를 덧붙인다.

그룹 제목만 추가한다.

- 대시보드: 홈
- 심사 업무: 심사 요청, 결과
- 개선 관리: 개선, 감사 이력
- 서비스 관리: 서비스, 관리

위원회 토론은 결과 화면 안의 내용이지 별도 주소가 없다. 새 메뉴를 만들지 않는다. 비교는 홈과 결과의 기존 비교이고, 감사 이력을 다른 기능으로 바꾸지 않는다.

## 심사 요청

`submitTenantEvidenceIntake`와 입력 이름 `periodStart`, `periodEnd`, 지표 행, 기존 검증 문구는 유지한다. fieldset은 접근성용으로 남기되 브라우저 기본 테두리는 없앤다.

- 제목과 설명을 페이지 헤더 계층으로 둔다.
- 서비스, 기간, 지표, 추가 설명을 카드로 나눈다.
- 시작일과 종료일은 한 줄에 둔다. 좁은 화면에서는 세로로 쌓는다.
- 필수와 선택 표시는 유지한다.
- 제출 버튼은 카드 맨 아래 오른쪽에 둔다.

## 대시보드 빈 상태

점수 링과 78/100은 넣지 않는다. 원에는 저장된 남은 문제 수만 둔다.

- 이전 심사가 없으면 비교 칸에 최초 심사 안내를 보여 준다. 추이 선은 점이 2개 미만이면 그리지 않는다.
- 저장된 종합 의견 문장이 없으면 빈 상태를 보여 준다. 판정 안내 문장을 종합 의견인 것처럼 채우지 않는다.
- 개선 과제가 없으면 `개선 과제가 없어요`를 보여 준다.
- 이전·현재 비교 칩은 저장된 비교 항목이 있을 때만 보여 준다.

## 공통 스타일

콘솔의 제목, 카드 모서리 18px, 버튼, 입력, 상태 배지, 아이콘 16px, 본문 여백을 같은 값으로 맞춘다. 1440px 이상에서는 본문이 사이드바를 뺀 너비를 쓴다. 모바일 쿼리의 기존 규칙은 앞에 그대로 두고, 새 모바일 규칙은 그 블록 끝에만 추가한다.

결과, 서비스, 개선, 감사 이력, 관리 화면은 데이터와 폼 동작을 유지한 채 이 카드·헤더·버튼 스타일을 입힌다.

## 우측 하단

코드에서 클릭하면 도움말이 열리는 우측 하단 요소는 이용 흐름 안내뿐이다. 일러스트 캐릭터 위젯은 없다. 이번 작업에서는 그 안내를 약 25% 줄이고, 오른쪽 아래로 붙여 입력과 제출 버튼을 가리지 않게 한다. 모바일에서는 더 작게 두고 본문 하단 여백 안에 넣는다. 건너뛰기와 다시 열기는 유지한다.

## 검증

실패하는 테스트를 먼저 추가한다. 메뉴 이름, 모바일 계정 영역에 `조직 관리`가 없는 것, 빈 비교·빈 의견·빈 과제 문구, 심사 요청 입력 이름을 고정한다. 그다음 구현하고 `tsc`, 관련 회귀 테스트, 로컬 화면 확인을 한다. 로그인 세션이 없으면 로그인 화면까지만 확인하고, 로그인된 메뉴 화면은 이어서 본다.

# Plan: Jury 확정 디자인 시스템 전체 적용

**Status:** 승인됨. 로컬 반영. 운영 DB와 배포는 하지 않는다.

## 판단

첨부 시안은 색, 카드, 사이드바, 헤더, 표의 기준이다. 시안의 72점, B등급, +12, 진행 중 4건 같은 숫자는 예시라서 저장값으로 만들지 않는다. 그 칸에는 이미 있는 건수, 판정, 남은 문제 수, 확신도만 둔다. 값이 없으면 빈 상태를 보여 준다.

메뉴 이름과 주소는 유지한다. API, DB, 인증, 심사 엔진, 프롬프트, 판정 코드는 바꾸지 않는다. 운영 DB 쓰기와 운영 배포는 하지 않는다.

## 토큰

`.wrap`의 공통 변수만 바꾼다. 화면마다 색을 다시 적지 않는다.

- 사이드바 `#1B2342`, 배경 `#F3F5FA`, 카드 `#FFFFFF`, 보조면 `#E9EDFA`
- 주요 버튼 `#6258E8`, 성공 `#168A78`, 경고 `#E89A35`, 위험 `#DC5656`
- 본문 글자는 진한 네이비, 보조 글자는 블루그레이
- 카드 모서리 18px, 버튼과 입력은 같은 높이와 모서리, 아이콘 16px

## 화면

공통 껍데기는 지금 사이드바, 조직 메뉴, 사용자 메뉴를 유지하고 위 색만 맞춘다.

- 대시보드: 시안의 상단 요약 칸, 최근 심사, 남은 문제 추이, 개선 과제, 위원회 의견, 서비스 목록, 오른쪽 이용 흐름. 요약 숫자는 저장된 심사 수, 남은 문제 수, 서비스 수, 남은 개선 수다.
- 심사 요청: 1 대상, 2 기간, 3 지표, 4 추가 설명. 입력 이름과 제출은 유지한다.
- 결과: 기존 탭(종합, 위원 의견, 토론, 쟁점, 개선 권고)을 흰 카드로 정리한다. 종합 점수와 등급 문자는 넣지 않는다.
- 개선: 기존 목록의 우선순위, 상태, 일시를 시안 표 스타일로 둔다. 상태 의미는 바꾸지 않는다.
- 감사 이력: 기존 활동 표를 같은 표 스타일로 둔다. 행은 추가하지 않는다.
- 서비스: 기존 연결 목록, 상태, 다음 행동, 추가 버튼을 같은 표와 배지로 둔다.
- 관리와 가입: 기존 조직, 멤버, 초대, 권한, 보안, 가입 신청 화면의 카드와 빈 상태만 맞춘다.

## 검증

토큰이 시안 색과 같은지, 72/100과 B등급 문자가 콘솔에 없는지를 테스트로 고정한다. 그다음 `tsc`와 기존 내비게이션, 대시보드 테스트를 돌리고 로컬 화면을 본다.

# Plan: Jury 홈 대시보드를 심사위원회 화면으로

**Status:** 구현 후 운영 배포함. `dpl_5H39KPPKoGKM4ydKNG3e5UJx5apy`. 메뉴 목록을 홈과 같은 카드·헤더로 맞췄다. 결과 상세와 서비스 상세는 유지. 엔진과 DB는 바꾸지 않았다.

홈은 현황 네 칸, 다섯 위원 카드, 최근 결과, 저장된 발견, 심사 시작으로 읽힌다. 결과가 없는 요청은 저장된 상태만 카드로 보여 준다.

# Plan: Jury 결과 상세 보고서 디자인

**Status:** 구현 후 운영 배포함. `dpl_C5v6GrRvGKyq3mKgSATn7pcopYeH`. 저장값과 색 토큰은 유지하고 카드와 위계만 다듬었다. 엔진과 DB는 바꾸지 않았다.

판정은 본문에서 크게 두고 우측은 짧은 이동 목록으로 둔다. 위원은 역할 표식이 있는 카드, 발견 문제는 표 대신 카드, 토론 문장은 번호 카드로 둔다.

# Plan: Jury 결과 상세를 심사 보고서로 읽기

**Status:** 구현 후 운영 배포함. `dpl_99YrAN9HWBGjKVQJEX4cY6RLi5S3`. 저장값만 보여 주고 엔진과 DB는 바꾸지 않는다.

결과 요약에 판정, 안내, 근거 강도, 위원 수, 문제 수, 관찰됨과 미검증을 둔다. 저장된 위원만 역할 카드로 보여주고, 토론이 비어 있으면 기록이 없다는 뜻으로 적는다. 영어 원문은 번역하지 않고 저장된 원문으로 표시한다.

# Plan: Jury 토론 가시화, 제안 근거, 결과 흐름

**Status:** 승인 후 반영하고 운영 배포함. `dpl_BAQwFW1nYezieWPfVLjEUrp1kJEM`. 표시 순서만 바꿨다. 점수, 위원 연결, 메뉴, 색, API, DB는 유지한다.

표시만 바꾼다. 저장값의 순서와 문구를 유지하고, 점수, 위원 연결, 메뉴, 색, API, DB, 심사 로직, 배포는 유지한다.

1. 위원 의견 탭에서 저장된 순서대로 의견 차이, 주요 쟁점, 토론 후 수정한 위원, 위원 카드를 쌓는다. 요약 탭은 두 목록을 한 원문으로 합치지 않고 건수와 위원 의견 링크로 잇는다.
2. 개선 제안 한 줄 안에서 문제, 근거 문장, 우선순위, 절차, 이견을 칸 라벨로 나눈다. 근거 있음과 미검증 판정은 유지한다.
3. 요약 탭은 결론 다음에 토론 요약을 두고, 그다음 기존 제안과 다음 행동으로 이어진다. 우측 요약과 고정 요약은 유지한다.

검증은 위 순서를 고정하는 테스트를 먼저 추가한 뒤 `tsc`와 기존 결과 화면 테스트를 돌리고, PC와 모바일에서 요약 탭과 위원 의견 탭을 확인한다.

# Plan: Jury 개선 제안과 위원 의견 연결

**Status:** 2차 지시로 확인함. 저장된 제안에 위원 ID가 없어 바로가기를 만들지 않는다.

개선 제안은 문제와 이견 문장만 저장한다. 위원 의견의 문제 목록도 별도 문장이다. 토론 중 제안 검토는 결과 화면에 저장되지 않는다. 문장이 비슷하다고 위원을 정하지 않는다.

# Plan: Jury 결과 상세의 본문과 우측 요약

**Status:** 1차 구현 지시로 승인됨. 저장값의 배치만 바꾼다. 점수, 메뉴, 색, API, DB, 배포는 유지한다.

결과 상세는 본문과 우측 요약으로 나눈다. 우측에는 판정, 근거 강도, 저장된 위원 수, 위원 의견 링크만 둔다. 위원 카드는 저장된 의견이 있을 때만 펼쳐지고, 홈의 최신 심사도 같은 기준을 따른다.

# Plan: Jury 서비스 연결 안내와 심사 요청 문구

**Status:** 승인 후 반영. 문구 테스트는 통과했다. 미리보기 DB가 없는 온보딩 저장 테스트는 기존처럼 막혀 있다.

서비스 연결 첫 문장에서 개발용 어댑터 설명을 뺀다. 고를 수 있는 연결 방식의 설명을 선택 칸 아래에 두고, GitHub는 버튼 아래의 별도 문장으로 둔다. 서비스 확인 표와 기술 정보 요약에서 어댑터 이름을 빼고, 접근 범위가 없으면 한글로 안내한다. 연결로 모은 자료의 심사 안내는 짧게 하고 버튼을 문장 밖으로 낸다. 심사 경로, 칸 수, 판정, 점수, API, DB는 유지한다.

# Plan: Jury 심사 요청 근거 목록의 우측 칸

**Status:** 승인 후 반영. 390px에서 설명 두 문장은 208px 칸 안에 여러 줄로 있고, 심사 요청 버튼은 한 줄이다. 표 너비는 961px이다.

자세히 · 심사 칸은 208px 안에 설명을 줄바꿈한다. 요약과 심사 요청 버튼은 한 줄을 유지하고, 입력칸은 칸 너비에 맞춘다. 앞의 다섯 칸은 한 줄과 말줄임이다.

# Plan: Jury 심사 요청 근거 목록 표

**Status:** 제안 확인 후 수정 요청으로 승인됨. 이 목록만 바꾸고 배포한다. 운영 배포 `dpl_4jSKMJABEmt1CWMkyAkHSG3BJfFW`.

심사 요청의 근거 목록은 최소 960px이고 가로로 스크롤한다. 칸은 서비스 140, 분석 목적 200, 분석 기간 160, 지표 수 72, 최근 결과 180, 자세히 · 심사 208이다. 글자 중간에서 끊지 않는다. 다른 표의 쌓기 규칙은 유지한다.

# Plan: Jury 모바일 메뉴 버튼 대비

**Status:** 제안 확인 후 수정 요청으로 승인됨. 모바일 메뉴 버튼만 바꾼다.

버튼 배경은 `#6258E8`, 글자는 `#ffffff`로 고정한다. 키보드 초점은 흰색 2px 테두리다. 크기 44px와 문구 메뉴, 닫기는 유지한다. 다른 버튼과 데스크톱 사이드바는 바꾸지 않는다.

# Plan: Jury 심사 요청 측정값 안내

**Status:** 제안 확인 후 수정 요청으로 승인됨. 저장 규칙과 지표 값은 바꾸지 않는다.

지표 목록 위에는 포함할 항목만 상태를 고르고, 사용 가능일 때 센 개수를 숫자로 넣는다는 두 문장만 둔다. 각 줄은 항목, 측정값, 상태다. 측정값 칸에는 예와 단위를 붙이고, 사용 가능이 아니면 입력을 받지 않는다. 사용 가능일 때는 0 이상의 정수만 안내한다. 조회 수는 회, 그 외 개수는 건이다.

# Plan: Jury 대시보드 남은 문제 추이

**Status:** 제안 확인 후 수정 요청으로 승인됨. 심사 기준별 선은 만들지 않는다. 문제 수는 그래프가 그리는 기록 수를 그대로 보여 준다.

최근 완료 심사 10개만 한 줄로 표시한다. 그래프 아래 날짜 나열은 없애고, 표시된 횟수만 `최근 N회`로 적는다. 점 위 안내는 `시각 · 문제 N건`이며, 마우스, 키보드 초점, 터치에서 같은 문구가 나온다.

# Plan: Jury 결과 목록 결론 칸

**Status:** 작업 지시로 승인됨. 목록의 결론 칸은 결론 배지와 출처 배지만 보여 준다. 경고 문장과 권장 조치 링크는 목록에서 빼며, 상세 화면의 권장 조치는 유지한다. 운영 배포 `dpl_BmQo5HakPZANh3oZ1hYxySYdoNGs`.

# Plan: Jury 결과 목록 표 열 너비

**Status:** 작업 지시로 승인됨. 결과 데이터, API, 판정 문구는 바꾸지 않는다. 운영 배포 `dpl_D7GY3StdVm5Rw1YTGyZCrqfeQru1`.

결과 표만 일곱 열로 고정한다. 상태 9%, 결론 11%, 한 줄 결론 28%, 상세보기 9%, 완료일 12%, 심사 유형 10%, 심사 근거·기간 21%. 상세보기 버튼은 한 줄 결론과 분리한다. 한 줄 결론은 최대 두 줄 뒤 말줄임. 좁은 화면은 열을 줄이지 않고 표 영역을 가로로 스크롤한다.

# Plan: Jury 결과 목록의 한 줄 결론

**Status:** 승인됨. 구현 후 운영 배포한다.

결과 표의 한 줄 결론에는 결론 이름을 붙이지 않고 안내 문장만 보여 준다. 그 칸은 최대 두 줄이다. 상태, 결론, 완료일, 심사 유형은 한 줄을 유지한다. 심사 근거 · 기간은 이름 한 줄과 그 아래 기간을 유지한다. 판정 코드와 안내 문장 원문은 바꾸지 않는다.

# Plan: Jury 상단 조직·계정 메뉴

**Status:** 승인됨. 구현 후 운영 배포한다.

닫힌 조직 버튼은 아이콘과 조직 이름만 보여 준다. 닫힌 계정 버튼은 아바타와 이름만 보여 주고 역할 배지는 넣지 않는다. 조직 메뉴는 현재 조직, 다른 조직 전환, 조직 만들기, 조직 관리 순서로 정리한다. 계정 메뉴는 이름 아래 역할을 한 줄 띄워 보여주고 로그아웃만 둔다. 전환과 로그아웃은 기존 동작을 유지한다. 모바일 계정 칸에는 조직 관리를 넣지 않는다.

# Plan: Jury 시각적 완성도

**Status:** 승인됨. 로컬 반영. 운영 DB 쓰기와 운영 배포는 하지 않는다.

## 현재 상태

공통 토큰과 Lucide, `StatusBadge`, `Button`은 이미 있다. 다만 카드는 거의 모두 흰 배경이고, 사이드바 아이콘은 16px 단색이며, 헤더는 조직명과 사용자명을 텍스트 버튼으로만 보여 준다. 배지는 색이 있지만 카드와 아이콘 컨테이너의 깊이, 그림자, 영역별 배경이 시안보다 약하다.

## 하지 않는 것

시안의 72점, B등급, +12, 가짜 알림 배지, 존재하지 않는 PDF 내보내기와 GitHub 연동 버튼은 만들지 않는다. 알림 저장소가 없으므로 종 아이콘을 넣지 않는다. 메뉴 이름, 주소, API, DB, 인증, 심사 엔진, 프롬프트, 판정 코드는 유지한다. 종합 점수는 계속 비어 있고, "진행 중"은 RUNNING만 뜻한다.

## 구현

공통 클래스만 바꾼다. 페이지마다 색을 다시 적지 않는다.

1. `.wrap`에 연한 보라, 파랑, 초록, 주황, 빨강 배경 토큰을 추가한다. 기본 팔레트는 유지한다.
2. 아이콘 컨테이너(40px, 둥근 모서리, 연한 배경, 진한 아이콘)를 공통 클래스로 둔다. 사이드바 아이콘은 네이비 위 밝은 선으로 두고, 본문 카드 아이콘만 컬러 컨테이너를 쓴다.
3. 헤더는 기존 조직 전환과 로그아웃에 연결한다. 조직은 드롭다운, 사용자는 이니셜 원형 아바타와 이름, 역할 배지, 프로필 메뉴로 구분한다. 모바일 계정 칸에는 "조직 관리" 문자를 넣지 않는다.
4. 대시보드 요약 칸 네 개는 저장된 심사, 남은 문제, 서비스, 남은 개선 수를 유지하고, 칸마다 다른 연한 배경과 아이콘 컨테이너를 준다. 최근 심사, 추이, 과제, 의견 카드는 그림자와 여백을 맞추고 흰 카드만 반복되지 않게 한 칸만 포인트 배경을 쓴다.
5. 주요 버튼은 채워진 보라, 보조 버튼은 흰 배경과 테두리, 위험 버튼은 빨간 계열. 배지는 완료 초록, 진행 중 파랑, 개선 필요 주황, 오류 빨강, 대기 회색의 연한 배경과 기존 아이콘을 유지한다.
6. 사이드바는 네이비를 유지하고, 활성 메뉴는 보라 배경, 호버를 넣고, 하단에 약한 그라데이션을 둔다. 로고 글자는 그대로 두고 작은 마크만 추가한다.
7. 심사 요청, 결과, 개선, 감사 이력, 서비스, 관리, 가입 관리는 같은 카드, 표, 버튼, 배지 클래스를 쓴다. 결과 화면 이미지 크기 제한은 유지한다.

## 검증

실패하는 스타일 테스트를 먼저 추가한다. 아이콘 컨테이너, 헤더 아바타, 요약 칸 배경, 72/100과 B등급 부재를 고정한다. 그다음 콘솔, 내비게이션, 대시보드 테스트와 `tsc`를 돌리고, 1440px에서 대시보드와 대표 메뉴 화면을 시안과 비교한다.

# Plan: jury.aisleshub.com 소유 확인 meta 태그

**Status:** 구현 후 운영 배포함. `dpl_6Qw7MyxsYjzBKa7sJJZN2XNHrxTq`. Jury 호스트 첫 페이지에만 `jury-site-verification` meta를 넣었다. 허브 메타데이터와 소유 확인 엔진은 바꾸지 않았다. 이 줄은 배포 뒤에 적은 로컬 기록이다.

Jury 호스트(`juryHostOpenGraphMetadata`가 있을 때)의 레이아웃 메타데이터 `other`에 한 번 보여 준 확인 값을 넣는다. 확인 버튼은 기존 `지금 확인` 서버 액션을 그대로 쓴다.

# Plan: 심사 요청 측정값과 단위 간격

**Status:** 구현 후 운영 배포함. `dpl_HuDaEiQtk25MRyBCiG74afrBKC52`. 721px 이상에서 측정값 칸은 최대 14rem이고 단위는 입력칸에서 0.5rem 옆에 있다. 모바일 배치와 입력 검증은 유지. 이 줄은 배포 뒤에 적은 로컬 기록이다.

# Plan: 서비스와 연결 분리

**Status:** 운영 반영 완료. 마이그레이션 `20261110170000_jury_service_link`만 적용했고 `20261026160000`은 그대로 두었다. 배포 `dpl_4vJiz2rvRqGQzzqxKC6kdjw9tddB`.

# Plan: 서비스 상세 연결 화면 정리

**Status:** 로컬 UI만 수정. 운영 DB와 운영 배포는 하지 않는다.

연결 생성·삭제 동작은 유지하고, 서비스 상세의 연결 카드와 입력 폼만 기존 버튼·카드 스타일로 맞춘다.

`JuryService`를 추가하고 기존 연결마다 서비스를 하나씩 붙인다. `connectionId`와 GitHub 저장소 심사는 유지한다. 화면 심사는 같은 서비스의 `SCREEN` 연결만 사용한다.

# Plan: 심사 요청 근거 표 헤더 높이

**Status:** 구현 후 운영 배포함. `dpl_2K6tFVoa9EWpjsyysF5kMXDERh29`. 근거 표 헤더만 44px로 되돌렸다. 본문 칸과 마지막 칸 줄바꿈은 유지. 이 줄은 배포 뒤에 적은 로컬 기록이다.

# Plan: 랜딩과 결과 화면을 첨부 시안 구조로 맞추기

**Status:** 운영 배포 완료. `dpl_Crdg21wnhdnGKmHsY4P1JkDbWykR`. DB 마이그레이션은 하지 않았다. 이 줄은 배포 뒤에 적은 로컬 기록이다.

## 대상

첨부 시안은 두 화면이다.

1. 비로그인 랜딩. `src/components/jury/JuryLanding.tsx`와 `jury-landing.module.css`.
2. 심사 결과 상세의 요약 영역. `src/app/(jury)/jury/reviews/[reviewId]/page.tsx`와 `review-tabs-ui.tsx`. 콘솔 사이드바 메뉴 문구는 유지한다.

데이터 모델, API, 서버 액션, 인증, 라우트, `compositeScore = null`, 판정 문구, 위원 역할명(A UX/UI, B 트렌드·유입, C 경쟁 서비스, D 기술·성능, E 커뮤니티·성장)은 바꾸지 않는다. 시안의 78/100, 16분, 7개, "AI 영어학습 앱" 문장은 예시 카피이므로 저장값으로 넣지 않는다.

## 랜딩

시안 순서를 그대로 둔다.

- 상단: 워드마크, 같은 페이지 앵커(소개, 특별한 이유, 이용 방법), 기존 매뉴얼 링크, 로그인, 가입 CTA. 요금제 페이지는 없으므로 만들지 않는다.
- 히어로: 왼쪽 제목·설명·두 버튼·세 개의 가치 칩, 오른쪽은 기존 `hero-committee.webp`. 이미지 파일은 교체하지 않고, 기존 다섯 역할명을 시안의 콜아웃 자리에 배치한다.
- 특별한 이유: 아이콘이 있는 4칸 카드.
- 이용 방법: 시안의 3단. 기존 4단계(연결, 요청, 결과, 개선)는 3단 문장 안에 유지한다.
- 하단 CTA.

"현재 논의 중인 주제 LIVE" 캐러셀은 공개된 실시간 심사 목록이 없다. 없는 서비스 이름과 LIVE 상태를 만들지 않으므로 이 블록은 넣지 않는다.

## 결과 요약

기존 탭 URL(`요약`, `위원 의견`, `심사 근거`, `이력`)과 본문 데이터 연결을 유지하고, 요약 탭의 겉모양만 시안 밀도로 바꾼다.

- 제목은 저장된 심사 목적, 보조 줄은 심사 ID와 시각.
- 지표 칸은 저장된 판정, 근거 강도, 개선 제안 수, 참여 위원 수만 쓴다. 종합 점수 칸은 두지 않는다.
- 하이라이트는 저장된 쟁점·의견 차이가 있을 때만 그 문장을 보여 준다.
- 위원 카드는 저장된 의견과 기존 역할명.
- 개선 권고는 저장된 제안. 3건이 넘으면 상위 3건과 전체 목록 링크.
- 결론 문장은 기존 판정 안내 문구.

다운로드·공유 버튼은 결과 내보내기 기능이 아직 없으므로 추가하지 않는다. 매뉴얼 다운로드는 기존 링크만 유지한다.

## 검증

스타일 테스트를 먼저 추가한다. 랜딩 섹션 순서, 결과 화면에 78/100과 토론 시간 문장이 없는지, 기존 탭 라벨과 역할명을 고정한다. 그다음 랜딩·결과 관련 테스트와 720px·1440px 화면을 확인한다.

# Plan: 랜딩을 최초 시안의 틸 위원회 장면으로 맞추기

**Status:** 운영 배포 완료. `dpl_Dzr4zEge5C9LpgqwXC4jtYACzwYy`. DB 마이그레이션은 하지 않았다.

# Plan: 랜딩 배경을 짙은 청회색으로

**Status:** 운영 배포 완료. `dpl_trFtKH4ddktyvGfqscuBypKp8kcj`. DB 마이그레이션은 하지 않았다.

로그인 전 화면만 바꾼다. 페이지 배경은 `#D5DDE6`, 제목은 `#0E1726`, 주요 버튼은 `#0C4F56`이다. 논의 주제 구간은 `#C3CED9`이다. 아래 안내 영역은 `#1B2838`이고 그 안의 버튼은 밝은 회색이다.

랜딩만 고친다. 배경은 밝은 회색, 본문 글자는 딥네이비, 주요 버튼은 `#0A6E76`이다. 콘솔의 `#6258E8`은 그대로 둔다.

히어로는 다섯 명의 로봇 위원이 저울이 있는 원탁에 앉은 장면이다. 명찰은 각 위원의 가슴 쪽 점과 연결한다. 랜딩 명찰만 기획·전략, UX·디자인, 기술·구현, 시장·비즈니스, 리스크·윤리로 적는다. 콘솔 역할명은 바꾸지 않는다.

히어로 아래에는 예시 토론 카드 네 장을 가로로 흐르게 둔다. 각 카드에 예시라고 적고, 실제 심사 목록처럼 보이지 않게 한다. 상세 페이지로 연결하지 않는다.

순서는 소개, 논의 주제, 특별한 이유, 이용 방법, 시작 안내다. 가입·로그인·매뉴얼 링크와 이용 흐름 문장은 유지한다.

# Plan: 이후 Jury 심사 문장을 처음부터 한글로

**Status:** 운영 배포 완료. `dpl_FWLShrEruJvLdvtR7YMGA3o8tzAU`. 저장된 심사 결과는 다시 쓰지 않는다.

Jury 모드 지침에만 산문 언어를 넣는다. 사람이 읽는 의견, 토론, 요약, 의견 차이, 쟁점, 개선 제안은 초고부터 한국어로 작성하고, 영어 초고를 번역하지 않는다. `UNCHANGED`, `SUPPORTED` 같은 고정 코드는 영문으로 둔다. 위원 역할 원문과 근거 묶음 형식은 해시가 고정되어 있으므로 바꾸지 않는다.

# Plan: 저장된 심사 리포트

**Status:** 운영 배포 완료. `dpl_FWLShrEruJvLdvtR7YMGA3o8tzAU`. DB 마이그레이션은 하지 않았다.

왼쪽 메뉴는 홈, 심사 요청, 결과, 서비스, 개선, 감사 이력, 관리 그대로다. 리포트는 메뉴가 아니다.

들어가는 곳은 세 곳이다. 홈의 최근 심사에서 제목은 심사 상세로 두고, 그 옆에 리포트만 추가한다. 심사가 없으면 링크도 없다. 발견 사항 링크는 상세의 해당 문제로 유지한다. 결과 목록은 상세보기 옆에 리포트를 둔다. 열 너비는 유지한다. 심사 요약 헤더의 판정 옆에 리포트 보기를 둔다. 주소는 `/reviews/{id}/report`이고, 기존 심사 주소 검사에 이 경로만 허용한다.

화면은 읽기 전용이다. 새 심사를 돌리지 않고, 점수를 만들지 않으며, 개선 작업 만들기와 재심사 버튼은 넣지 않는다. 헤더는 서비스 이름, 주장 또는 목적, 심사 ID, 완료 시각, 판정, 근거 강도, 인쇄 버튼이다. 인쇄는 브라우저 인쇄이고 서버 PDF는 만들지 않는다. 인쇄할 때는 메뉴, 상단 바, 돌아가기와 인쇄 버튼을 숨긴다.

본문은 네 덩어리다. 최종 판정은 기존 안내 문장과 문제 수, 근거 강도, 주장 확인 현황, 참여 위원 수만 보여 준다. 다섯 위원은 UX/UI, 트렌드·유입, 경쟁 서비스, 기술·성능, 커뮤니티·성장 순서로 의견, 근거, 문제점을 펼쳐 보여 주고, 토론 후 수정된 경우만 표시한다. 의견 차이와 쟁점이 둘 다 없으면 「저장된 토론 요약이 없습니다」라고 적는다. 그다음은 저장된 개선 제안의 절차, 우선순위, 기대 효과, 이견과 권장 조치다. 문장은 저장된 그대로다. 보안으로 숨긴 위원 의견은 그대로 숨긴다. 근거 원자료, 감사 이력, 에이전트 작업은 기존 탭에 둔다.

# Plan: 리포트를 심사 보고서 형태로

**Status:** 운영 배포 완료. `dpl_8emvTtoV9hxnaKvpXuw7qEwyNitJ`. DB 마이그레이션은 실행하지 않았다.

주소와 들어가는 곳은 유지한다. 왼쪽 메뉴도 유지한다. 시안의 예시 서비스명, 예시 문장, 막대 점수는 넣지 않는다.

순서는 보고서 헤더, 최종 판정과 저장된 지표, 위원별 의견, 쟁점과 의견 차이, 발견 문제와 근거, 개선 권고, 종합 의견이다. 저장된 우선순위 높음·중간·낮음은 화면에서만 A 필수 개선, B 권장 개선, C 추가 검토로 묶는다. 위원 의견은 핵심 문장을 먼저 보이고 근거와 문제는 펼친다. 토론 요약이 없으면 기존 빈 문장을 유지한다. 오른쪽에는 저장된 개선 항목과 기존 권장 조치만 둔다.

인쇄와 PDF 저장은 브라우저 인쇄다. 서버에서 PDF 파일을 만들지 않는다. 인쇄할 때 메뉴, 상단 바, 전환 버튼은 숨기고 카드가 페이지 중간에서 갈라지지 않게 한다. 출처가 목업이나 픽스처면 기존 출처 표시를 그대로 보여 준다.

# Plan: Jury 관리자 BO

**Status:** 운영 배포 완료. `dpl_AGiEMLMfWNhfEeshqT31J8jppsNh`. 빌드에서 마이그레이션은 실행하지 않았다. 관리자 테이블은 배포 전에 운영 DB에 적용했다. 허브 `/admin` 페이지는 그대로 둔다. Jury 주소는 `jury.aisleshub.com/admin`이며 기존 호스트 재작성으로 `/jury/admin`에 연결한다.

가입 승인 테이블과 `decideSignupGate`는 바꾸지 않는다. 세션의 가입 보류도 그대로다. 기존 `/jury/signups`의 이메일 담당자 판별도 유지한다.

새 관리자 여부는 `JuryOperator.userId`만 본다. 최초 행은 Supabase Auth와 `User.id`가 같은 `488be3d9-aaf6-45ec-8966-b07315570b13`이다. 화면에서 이메일 문자열로 권한을 판단하지 않는다.

이용권과 입금은 새 테이블이다. 입금 확인과 이용권 생성은 한 트랜잭션이고, 같은 입금으로 이용권을 두 번 만들지 않는다. 이용권 행과 무료 횟수 행이 없는 조직은 지금처럼 가입 승인만으로 이용한다. 행이 있으면 승인 완료와 함께 무료 잔여 또는 유효한 이용권이 있어야 한다.

관리자 변경은 `JuryAdminAudit`에 남긴다. 새 테이블은 RLS를 켜고 공개 정책은 두지 않는다. Service Role Key는 브라우저로 보내지 않는다. 왼쪽 제품 메뉴에는 항목을 추가하지 않는다.

# Plan: 관리자 운영 데스크 화면

**Status:** 운영 배포 완료. `dpl_9A6kzwq5whV1CTftddJ1Xiabzrju`. 데이터, 주소, 권한, 가입 승인 로직, 제품 메뉴는 바꾸지 않았다. 빌드에서 마이그레이션은 실행하지 않았다.

관리자 화면만 보고서와 같은 밝은 회색, 흰 카드, 딥네이비, 딥틸로 다듬는다. 왼쪽 목록은 관리자 화면 안에만 두고 현재 항목을 표시한다. 상단에는 운영 제목, 관리자 이메일, 회원 콘솔로 돌아가는 링크를 둔다. 대시보드는 오늘 처리할 일을 앞에 둔다. 가입 승인과 입금은 대기 건을 고른 뒤 처리한다. 거절, 불일치, 취소는 한 번 더 확인한다. 이용권 수동 조정은 행에서 연다. 작업 이력은 바뀐 값을 한글로 보여 준다.

# Plan: 사용자 매뉴얼 v1.3

**Status:** 운영 배포 완료. `dpl_ERZ9ifhN3RT6JF5p3BpVg2L1pSnm`. 이용자 PDF만 고쳤다. 심사 엔진, 메뉴, 주소, 데이터베이스는 바꾸지 않았다. 빌드에서 마이그레이션은 실행하지 않았다.

서비스가 내려 주는 매뉴얼은 `public/jury/manual/aisles-jury-user-manual-v1.2.pdf`다. 화면은 그 뒤에 검증 리포트, 처음부터 한글로 저장되는 심사 문장, 화면 접근 연결이 추가됐다. 버전을 1.3으로 올리고 같은 생성 스크립트로 PDF를 다시 만든다. 이전 PDF 파일은 남겨 둔다.

리포트는 왼쪽 메뉴가 아니다. 홈의 최근 심사 결과, 결과 목록의 상세보기, 결과 상세의 리포트 보기에서 연다. 점수를 만들지 않고, 새로 심사하거나 개선 작업을 만드는 버튼은 적지 않는다. 우선순위 높음·중간·낮음은 화면 표기인 A 필수 개선, B 권장 개선, C 추가 검토로만 안내한다.

앞으로의 심사 문장은 처음부터 한글이다. 이미 저장된 결과는 바꾸지 않는다. 결과 상세의 원문 보기는 유지하고, 한글 번역 보기는 없다고 적는다.

서비스 대표 URL과 화면 접속 URL, GitHub 저장소 연결과 화면 접근 연결을 구분한다. 운영 데스크의 입금·이용권은 이용자 매뉴얼에 넣지 않는다. 가입 관리 메뉴는 가입 승인 담당 계정에만 보인다고 고친다.

# Plan: 화면 접근 계정 대화상자

**Status:** 운영 배포 완료. `dpl_A11QP2ZLiS4KYU5wFSMmwsfiKjuZ`. 동의, 계정 저장, 관찰 실행의 서버 동작과 단계 순서는 바꾸지 않았다. 빌드에서 마이그레이션은 실행하지 않았다.

화면 접근 연결의 **계정 등록**과 **다시 연결**은 연결 설정 탭 하단으로 이동하지 않고, 그 자리에서 대화상자를 연다. 제목은 읽기 전용 계정 연결이다. 안에는 기존 ① 범위, ② 계정, ③ 관찰만 두고, 지금 단계의 입력만 펼친다. 끝난 단계는 한 줄 요약이다.

관찰이 실행 중일 때는 바깥 클릭, Esc, 닫기로 대화상자를 닫지 않는다. 끝나면 결과와 관찰 결과 보기를 대화상자 안에 그대로 보여 주고, 그때 닫을 수 있다. 계정 저장이 성공하면 기존 재검증으로 카드의 계정 미등록이 계정 등록됨으로 바뀐다. 연결 설정 탭의 같은 폼은 탭을 직접 연 사람을 위해 남겨 둔다.

# Plan: 화면 접근 후 화면 심사로 진행

**Status:** 운영 배포 완료. `dpl_8tHsdujNQbh63TeSyyWjF8MvNGPE`. 스키마 변경 없음. 빌드에서 마이그레이션은 실행하지 않았다.

`skidraw4-max`의 화면 접근 연결은 접속 URL, 현재 동의, 로그인 설정, 유효한 계정이 있는데 상태가 `DRAFT`라 목록에 「연결 필요」로 남고, 서비스 개요의 다음 할 일은 GitHub 서비스 확인이다. 관찰 결과는 0건이고 화면 심사는 0건이다. 화면 심사 엔진은 이미 관찰 경로가 있으면 포함하고 없으면 메뉴를 찾는다. 그 동작은 유지한다.

## 구현

1. 접속 URL, 현재 버전 동의(해시가 맞는 범위), https 로그인 주소, 만료되지 않은 계정이 있고 상태가 `DRAFT` 또는 `DISCOVERY_PENDING`이면 `CONNECTED`로 올린다. `DISCONNECTED`와 `ERROR`는 바꾸지 않는다. 승인된 읽기 범위가 없으면 `{ resource: 'screen', mode: 'READ' }` 하나만 만든다. `credentialRef`가 비어 있을 때만 저장된 계정 포인터를 넣는다. 연결 쓰기 권한이 있는 사용자가 콘솔을 열 때 같은 조직 행만 처리한다. 비밀번호와 암호문은 읽지 않는다.
2. 그렇게 준비된 화면 연결은 개요와 서비스 목록의 다음 할 일을 「화면 심사 시작」으로 둔다. 측정이 끝난 화면 심사(`DONE`이고 통과·문제 있음·일부 확인)가 있으면 「위원 심사」로 둔다. 관찰 성공을 기다리지 않는다. 관찰 경로가 있으면 기존 화면 심사가 포함하고, 없으면 메뉴를 찾는다.
3. 관찰 결과 탭은 화면 접근 연결의 최근 관찰을 보여 준다. 없으면 「화면 심사에서 이어서 확인합니다」와 화면 심사 탭 링크만 둔다.
4. 로그인 설정이 없을 때의 화면 심사 문구는 로그인 주소가 없다고 말한다. 관찰을 먼저 성공시키라는 문장은 빼다.
5. 화면 심사 실행은 이미 관찰 기록으로 저장된다. 성공한 기록은 기존처럼 관찰 성공으로 인정한다. 연결됨과 읽기 범위가 생기면 위원 심사의 근거 수집이 연결 승인에서 멈추지 않는다. 별도의 ③ 관찰은 요구하지 않는다.

## 검증

순수 함수 테스트로 활성화 조건, 다음 할 일, 빈 관찰 문구, 로그인 문구를 확인한다. 운영 배포 후 마이그레이션 로그가 없는지 확인한다.

# Plan: 서비스 진행 순서

**Status:** 운영 배포 완료. `dpl_9R4qGJWPTbs8pdkrRVAKsFRmJ5JG`. 스키마 변경 없음. 빌드에서 마이그레이션은 실행하지 않았다.

화면 접근이 준비된 서비스의 순서는 접속 URL, 범위와 계정, 화면 심사, 그 결과로 위원 심사다. 관찰은 선택이다. 있으면 화면 심사가 그 경로를 포함하고, 없으면 메뉴를 찾는다. 기본 경로는 화면 심사에서 한 번 로그인한다.

## 구현

1. 화면 접근 카드의 주 버튼이 다음 단계다. 계정이 없으면 계정 등록, 준비가 되면 화면 심사 시작, 측정이 끝나면 위원 심사다. 다시 연결은 보조 버튼이다. 다음 할 일 문장은 카드 바로 아래에 두고, 화면 연결이 준비되면 개요의 다음 할 일은 다시 보여 주지 않는다. GitHub만 있는 서비스는 기존 서비스 확인을 유지한다.
2. 계정 대화상자는 범위와 계정에서 끝난다. 저장 후에는 「계정과 로그인 주소를 저장했어요. 화면 심사를 시작하세요」와 화면 심사 링크를 보여 준다. 범위, 계정, 로그인 주소가 있으면 ③ 관찰을 현재 단계로 열지 않고, 접힌 「미리 관찰하기」로만 둔다.
3. 탭 순서는 개요, 연결 설정, 화면 심사, 관찰 결과, 심사·개선, 기록이다.
4. 화면 연결이 준비된 연결 설정 탭은 화면 계정 준비와 화면 심사 링크를 보여 준다. GitHub 서비스 확인은 접힌 저장소 확인이다.
5. 관찰 결과 탭은 화면 연결의 관찰만 보여 준다. 화면 연결이 있으면 「아직 수집한 심사 근거가 없어요」 카드를 빼다. 배지는 화면 연결의 관찰 성공 여부로 정한다.
6. 심사·개선 탭의 기본 행동은 위원 심사다. 화면 심사가 끝나기 전에는 화면 심사로 보낸다. 서비스 확인, 근거 수집, 심사 실행은 접힌 고급 항목이다.
7. 왼쪽 메뉴 이름은 그대로 둔다. 심사 요청은 준비된 화면 심사를 입력 폼 위에 보여 준다.

판단 코드, 점수, 엔진, 프롬프트, API, 메뉴, URL, DB는 바꾸지 않는다.

# Plan: 진행 순서 다듬기

**Status:** 운영 배포 완료. `dpl_EjL8oTDzwGyck24EiHVCr8mH5t4g`. 스키마 변경 없음. 빌드에서 마이그레이션은 실행하지 않았다.

## 구현

1. 범위, 계정, 로그인 주소가 저장된 대화상자에서는 화면 심사 링크를 ③ 관찰 제목 위에 둔다. 관찰은 그 아래 접힌 「미리 관찰하기」다.
2. 화면 연결이 준비된 심사·개선 탭은 비어 있는 심사, 개선, 에이전트 문단을 빼다. 진행 중이거나 내용이 있으면 보여 준다. 고급 항목은 유지한다.
3. 소개 페이지의 이용 방법 문구만 화면 접근 연결, 화면 심사, 위원 심사 순서로 바꾼다. 소개 페이지의 색과 배치, 흐르는 주제 카드는 유지한다.
4. 로그인 버튼만 콘솔 주요 버튼과 같은 `#6258E8`로 둔다. 가입, 초대, Google 버튼과 리포트 청록은 유지한다.
5. 모바일 제목은 `/jury/organization`으로 조직을 찾고, 메뉴에 없는 `/jury` 경로는 「AIsles Jury」로 둔다. `/organization`을 새 주소로 등록하지 않는다.

판단 코드, 점수, 엔진, 프롬프트, API, 메뉴, URL, DB는 바꾸지 않는다.

# Plan: 이용권 1차

**Status:** 운영 배포 완료. `dpl_H5vA8scSYRWzHtqnphBdfPTX2WFJ`. 이용권 마이그레이션은 운영 데이터베이스에 적용했다. 빌드에서는 마이그레이션을 실행하지 않았다.

1차는 이용권을 위원 심사 실행에 연결하고, 사용자에게 잔여 횟수와 계좌입금 상태를 보여 주는 작업이다. 소개 문구, 알림, 조직 전환, 초대 메일, 카드 결제, 2단계 인증, 탈퇴, 데이터 내보내기, 제품 안 문의, 상태 페이지는 이 범위에 넣지 않는다.

## 차감 단위

차감 대상은 위원 심사 한 건이다. 진입점은 `connectedServiceReview`가 심사 요청 행을 새로 만들거나, 실패·오래된 진행 중 행을 다시 잡을 때다. 화면 심사, 관찰, 근거 수집, 이미 끝난 결과의 재조회는 횟수를 쓰지 않는다.

같은 심사 요청은 한 번만 차감한다. 새로고침, 결과 조회, 동시에 여러 번 누름은 기존 요청 행의 잠금을 그대로 쓴다. 실패하면 사용 횟수는 올리지 않는다. 그 요청을 다시 실행해 성공하면 그때 한 번 올린다. 성공한 결과를 다시 열면 올리지 않는다.

## 계산

관리자 화면과 사용자 화면은 같은 함수를 쓴다.

- 무료 횟수 행도 없고 이용권도 없으면 지금과 같이 제한 없음이다. 화면에는 「제한 없음」이라고 보여 준다. 운영 중인 조직이 배포만으로 막히지 않게 한다.
- 무료 횟수 행이 있거나 이용권이 있으면 그 조직은 횟수 제한이다.
- 쓸 수 있는 횟수는 무료 잔여를 먼저 보고, 그다음 이용 기간 안의 이용권 한 장을 본다. 이용권은 지금 관리자 목록과 같이 종료일이 가장 늦은 이용 중 한 장이다. 여러 장을 더하지 않는다.
- 잔여는 제공 횟수에서 확정 사용과 진행 중 보류를 뺀 값이다. 0 미만은 0으로 보여 주고, 새 심사는 거절한다.
- 가입 승인만으로 제품 전체를 막지 않는다. 제한은 위원 심사를 잡는 트랜잭션 안에서만 본다. 홈, 연결, 화면 심사, 결과 조회는 횟수가 없어도 열린다.

## 서버 처리

위원 심사 트랜잭션 안에서 연결 행을 잠근 뒤 다음 순서로 처리한다.

1. 끝난 결과를 다시 여는 경우면 횟수를 보지 않고 반환한다.
2. 이미 진행 중이고 그 요청의 보류가 있으면 보류를 추가하지 않고 진행 중으로 반환한다.
3. 새로 잡거나 실패 건을 다시 잡을 때는 잔여를 확인한다. 부족하면 심사 요청 행을 만들지 않고 `PASS_REQUIRED`를 반환한다.
4. 잔여가 있으면 그 심사 요청에 보류 한 건을 남긴다. 요청당 보류는 하나다.
5. 심사가 성공해 결과가 저장될 때 보류를 확정으로 바꾸고, 무료 사용 또는 이용권 사용을 1 올린다. 결과 저장과 같은 트랜잭션이다.
6. 심사가 실패하면 보류를 해제한다. 사용 횟수는 그대로다.

무료 사용 횟수를 저장할 열이 없고, 요청별 보류를 남길 테이블이 없다. 그래서 스키마가 바뀐다. 빌드는 마이그레이션을 실행하지 않는다. 운영 데이터베이스 반영은 구현 승인과 따로 확인한 뒤에만 한다.

## 화면

왼쪽 메뉴 이름은 바꾸지 않는다. 이용권은 관리 안의 화면으로 두고, 홈과 심사 요청에 현재 잔여를 한 줄로 보여 준다.

관리 화면에는 제한 없음 또는 현재 이용권, 무료 잔여, 이용권 잔여, 만료일, 입금 신청 상태(확인 대기, 입금 확인, 불일치, 취소), 신청 이력을 보여 준다. 입금 신청은 소유자와 관리자만 한다. 보기 전용은 잔여만 본다.

금액, 심사 횟수, 기간, 계좌는 사용자가 입력하지 않는다. 아래 상품 중 하나를 고른다. 입금 확인과 이용권 발급은 지금 관리자 처리를 유지한다.

## 상품 제안

계좌는 확정이다. 우리은행 1002-239-651264, 예금주 함종두. 로그인 후 이용권 화면에만 보여 준다. 입금할 금액은 상품 금액과 같고, 세금계산서는 1차에서 발행하지 않는다.

가격은 확정이다. 위원 심사 한 건은 다섯 위원의 리포트이므로 모델 원가가 아니라 리포트 가치로 매겼다. 큰 상품일수록 1회 금액이 낮아진다.

- 체험: 0원, 위원 심사 3회, 달력 기간 없음. 입금 신청이 아니다. 신규 가입을 승인할 때 운영자가 무료 횟수로 부여한다. 지금 스키마의 입금 금액은 1원 이상만 허용한다.
- 라이트: 90,000원, 5회, 30일. 1회 18,000원.
- 스탠다드: 240,000원, 20회, 30일. 1회 12,000원. 기본으로 보여 줄 상품.
- 시즌: 540,000원, 60회, 90일. 1회 9,000원.

이용권은 한 장만 계산한다. 확인 대기 신청이 있으면 새 신청을 받지 않는다. 이용 중이고 만료가 7일보다 남았으면 새 신청을 받지 않는다. 만료 7일 전부터 받은 신청은 현재 이용권 종료 시각에 시작한다.

횟수가 부족하면 위원 심사 버튼 자리에 관리의 이용권 화면으로 가는 안내를 둔다. 브라우저 알림창은 쓰지 않는다.

## 검증

실패하는 테스트를 먼저 둔다. 제한 없음은 통과, 잔여 0은 요청 행 없이 거절, 같은 요청의 동시 실행은 보류 하나, 성공은 사용 1, 실패는 사용 그대로, 성공 결과 재조회는 추가 차감 없음, 실패 후 성공은 사용 1이다. 관리자 목록과 사용자 잔여가 같은 함수 결과인지 확인한다.

# Plan: 요금제 변경과 횟수 충전

**Status:** 운영 배포 완료. `dpl_8LEC4xD3RrQMpz5perpuTXVaJJHo`. 요금제 변경 마이그레이션은 운영 데이터베이스에 적용했다. 빌드에서는 마이그레이션을 실행하지 않았다.

이용권은 한 장만 계산한다. 확인 대기 신청도 한 건만 받는다. 금액, 횟수, 기간은 서버 상품에서만 정한다. 환불, 카드 결제, 일할 계산, 세금계산서, 사용자가 횟수를 직접 입력하는 기능은 넣지 않는다.

## 신청 종류

- 상품: 이용 중인 유료 이용권이 없으면 상품 정액으로 새 이용권을 만든다. 같은 상품의 갱신은 지금처럼 만료 7일 전부터이고, 시작은 현재 만료 시각이다.
- 업그레이드: 더 높은 상품의 차액이다. 라이트에서 스탠다드는 150,000원, 라이트에서 시즌은 450,000원, 스탠다드에서 시즌은 300,000원. 관리자 확인이 현재 이용권의 상품과 제공 횟수를 새 상품 값으로 바꾸고, 이미 쓴 횟수와 보류는 남긴다. 기간은 확인 시각부터 새 상품 기간을 다시 준다. 만료가 많이 남아도 신청할 수 있다.
- 예약: 더 낮은 상품의 정액이다. 지금 이용권은 만료까지 유지하고, 다음 이용권은 현재 만료 시각에 시작한다. 만료 7일보다 많이 남아도 신청할 수 있다.
- 충전: 현재 상품의 1회 금액과 같다. 라이트 5회 90,000원, 스탠다드 10회 120,000원, 시즌 20회 180,000원. 제공 횟수만 더하고 만료일은 그대로다. 만료 7일 이내면 받지 않는다.

제한 없음 조직과 체험만 있는 조직에는 업그레이드, 예약, 충전을 열지 않는다. 예약된 미래 이용권이 있거나 상품을 알 수 없는 이용권에는 세 신청을 받지 않는다. 다른 상품을 상품 갱신으로 저장하지 않는다.

## 저장과 승인

입금에 종류와 대상 이용권을 두고, 이용권에 상품 아이디를 둔다. 기존 입금의 종류는 상품이고, 기존 이용권의 상품은 연결된 입금에서 채운다. 업그레이드와 충전 확인은 대상 이용권을 수정한다. 상품과 예약 확인은 이용권 한 장을 만든다. 불일치와 취소는 이용권을 바꾸지 않는다. 이미 처리된 입금을 다시 확인해도 한 번만 적용한다. 빌드는 마이그레이션을 실행하지 않는다.

## 검증

실패하는 테스트를 먼저 둔다. 차액과 제공 횟수, 사용 횟수 유지, 충전은 기간을 늘리지 않음, 예약은 현재 잔여에 더하지 않음, 만료 7일 이내 충전 거절, 미래 이용권과 확인 대기 차단, 확인 시각부터 업그레이드 기간을 다시 계산하는 경우를 본다.

# Plan: 분야 위원

**Status:** 운영 배포 완료. `dpl_9ewru3HWvpKvxZuKjgUsNQDjaXwC`. 분야 위원 마이그레이션은 운영 데이터베이스에 적용했다. 빌드에서는 마이그레이션을 실행하지 않았다.

기존 다섯 위원과 검증위원, 종합위원, 점수, 보정, 토론 규칙은 유지한다. 고객이 프롬프트를 직접 쓰게 하지 않는다. 분야는 코드에 있는 목록에서 하나만 고른다.

## 적용 단위

조직에 기본 분야를 두고, 서비스 연결이 그 값을 덮어쓸 수 있다. 연결 값이 없으면 조직 기본값을 쓴다. 둘 다 없으면 지금처럼 다섯 위원만 심사한다. 연결은 조직 기본값을 쓰지 않겠다고 비울 수 있다. 소유자와 관리자만 바꾸고, 보기 전용은 현재 분야만 본다. 왼쪽 메뉴 이름은 바꾸지 않는다. 설정은 관리와 서비스 연결 화면에 둔다.

심사 요청에는 그때 고른 분야 아이디를 저장한다. 나중에 목록 문장이 바뀌어도 이미 끝난 심사의 분야 표시는 당시 값을 유지한다.

## 심사 방식

분야 위원은 여섯 번째 점수가 아니다. 독립 의견 한 번만 추가하고, 토론·보정·수정 단계는 기존 다섯 위원만 돈다. 종합위원은 그 의견을 분야 참고로 보되 근거로 승격하지 않는다. 분야를 고르지 않은 심사는 모델 호출 32회를 유지한다. 분야를 고른 심사는 호출 33회다. 기본 페르소나 원문은 그대로 두고, 분야 문장은 별도 추가문으로만 붙인다.

1차 목록은 커머스, 교육, 의료, 금융, 지역 서비스, 콘텐츠 여섯 개로 제안한다. 각 항목은 볼 내용과 단정하지 말 내용을 고정 문장으로 둔다. 새 분야는 코드 변경으로만 늘린다.

## 진행 순서

한 번에 구현하되, 테스트가 실패하는 순서대로 넣는다. 운영 마이그레이션과 배포는 구현 승인과 따로 확인한 뒤에만 한다. 빌드는 마이그레이션을 실행하지 않는다.

1. 분야 목록과 선택 규칙을 순수 함수로 둔다. 목록에 없는 값은 거절한다. 연결 값이 있으면 그 값을 쓰고, 없으면 조직 기본값을 쓴다. 연결이 비우기를 선택하면 조직 기본값도 쓰지 않는다. 둘 다 없으면 분야 위원은 없다.
2. 조직 기본값, 연결의 덮어쓰기 또는 비우기, 심사 요청에 저장할 분야 아이디를 스키마에 추가한다. 기존 행은 비어 있어 지금 심사와 같다.
3. 관리 화면과 서비스 연결 화면에 분야 선택만 추가한다. 왼쪽 메뉴 이름, 주소, 위원 심사 버튼 문구는 바꾸지 않는다.
4. 분야가 있을 때만 독립 의견 호출을 한 번 추가한다. 토론, 보정, 수정, 다섯 위원의 점수는 기존 순서를 유지한다. 종합위원 입력에는 분야 의견을 참고로만 붙인다. 기본 페르소나 원문의 해시와 분야 없는 심사의 32회 호출은 유지한다.
5. 결과 화면에는 분야 의견을 다섯 위원 점수와 분리해서 보여 준다. 저장된 분야 아이디가 없으면 이 블록을 그리지 않는다.

## 검증

실패하는 테스트를 먼저 둔다. 분야가 없으면 호출 32회와 기존 페르소나 원문이 유지되는지, 분야가 있으면 독립 의견만 한 번 늘고 다섯 위원의 점수 단계는 그대로인지, 연결 설정이 조직 기본값보다 앞서는지를 본다. 고객이 보낸 문장은 분야 값으로 저장하지 않는지도 본다.

## 넣지 않는 것

고객 작성 프롬프트, 분야를 여러 개 고르는 기능, 기존 위원 교체, 요금 변경, 새 메뉴는 이 범위에 넣지 않는다.

# Plan: Jury 이용약관

**Status:** 운영 배포 완료. `dpl_FaaQTUx9dPwmXWrQhPBCRpcbWuwD`. 허브 footer는 이전 구성이고, Jury footer는 랜딩과 로그인 후 화면에 있다. 데이터베이스 변경은 없다.

커뮤니티 이용약관은 유지한다. Jury 이용약관과 Jury 개인정보 안내는 `/jury/legal/terms`, `/jury/legal/privacy`에 둔다. 금액과 횟수는 이용권 코드의 현재 값을 표시한다. 허브 footer에는 Jury 이용약관 링크만 추가한다. Jury footer는 로그인, 가입, 콘솔 하단에 두고 약관, 개인정보 안내, 고객지원, 사업자 정보만 보여 준다. 입금 계좌는 footer에 넣지 않는다. 가입은 약관 동의가 있어야 진행되고, 이용권 신청은 제공 시작 후 청약철회 제한 확인이 서버에서 있어야 저장된다.

# Plan: 서비스 분야 선택 정리

**Status:** 운영 배포 완료. `dpl_Ghc2yMbLU2D6HTUYWpBjU4eT7kqa`. 데이터베이스 변경은 없다.

서비스 개요의 분야 카드에서 저장한 선택을 다시 바꾸거나, 그 서비스만 사용 안 함으로 돌린다. 사용 안 함은 기존 비우기 값이다. 조직 기본값은 다른 서비스에 남는다. 항목은 이름, 보는 점, 단정하지 않는 점을 줄로 나눈다. 관리 화면의 조직 기본값도 같은 정렬을 쓰고, 첫 항목은 사용 안 함이다. 문장 직접 입력, 메뉴, 점수, 호출 수는 바꾸지 않는다.

# Plan: 서비스 버튼 위치와 실패 알림

**Status:** 운영 배포 완료. `dpl_6KajQjNvvmWKprTSVXW5HswSn5Hi`. 데이터베이스 변경은 없다.

화면 심사 시작과 위원 심사 이동은 화면 심사 제목으로 보낸다. 계정 등록과 다시 연결의 페이지 이동은 화면 접근 연결의 계정 단계로 보낸다. 계정 창이 열리는 버튼은 그대로 둔다. 관찰 실행은 화면 접근 연결의 관찰 단계로 보낸다. 도착 지점은 탭 막대에 가리지 않게 여백을 둔다. 동의, 계정, 관찰이 필요한 실패 알림에는 그 단계로 가는 링크를 둔다. 탭 이름 클릭과 성공 알림은 끌어내리지 않는다.

# Plan: 관리 화면에서 분야 설정 제거

**Status:** 운영 배포 완료. `dpl_DaRYLpepZj56yRuJRs7Md5W7Ns5o`. 데이터베이스 변경은 없다.

분야 저장은 서비스 개요에만 둔다. 관리 화면은 조직 기본값을 고르는 칸을 보여 주지 않는다. 서비스 카드의 「관리에서 바꿔요」 안내도 뺀다. 이미 저장된 조직 기본값은 서비스에서 조직 기본값을 고른 연결에 그대로 적용된다.

# Plan: 로그인 전 화면과 이용권 화면의 상품 금액

**Status:** 운영 배포 완료. `dpl_4SXRw5t8De15w19o5NSoxHRSXZ5Y`. 데이터베이스 변경은 없다.

로그인 전 화면은 이용 방법 다음, 아래쪽 시작 구역 앞에 이용권 구역을 둔다. 위쪽 메뉴의 이용 방법 다음에 이용권 링크를 둔다. 상품 이름, 금액, 위원 심사 횟수, 기간은 이용권 코드의 현재 값을 쓴다. 가입 후 무료 3회, 화면 심사와 관찰은 횟수를 쓰지 않는다는 안내와 계좌이체 안내를 둔다. 시작 버튼은 무료로 시작하기만 둔다. 입금 계좌, 차액, 횟수 충전 금액은 넣지 않는다.

이용권 화면은 현재 이용 다음, 입금 계좌 앞에 같은 상품 표를 항상 둔다. 횟수 제한이 없는 조직에는 신청하면 그 상품의 횟수와 기간으로 바뀐다는 문장을 표 위에 둔다. 이용 중인 조직에는 표가 정가이고 신청에서 고른 금액이 입금 금액이라는 안내를 둔다. 관리 첫 화면의 이용권 카드 문구는 바꾸지 않는다. 신청 종류와 저장 동작은 바꾸지 않는다.

# Plan: 이용권 사용 기간 제거

**Status:** 운영 배포 완료. dpl_AaYDmxZaiRyQsg6bDnBKUPz6Cdmr. 데이터베이스는 종료 시각을 비울 수 있게 바꿨고, 남은 횟수가 있는 만료 이용권은 다시 이용 중으로 되돌렸다. 운영 데이터에는 해당 이용권이 없었다.

위원 심사 상품은 금액과 횟수만 남긴다. 라이트 90,000원 5회, 스탠다드 240,000원 20회, 시즌 540,000원 60회. 시즌은 더 긴 기간이 아니라 횟수가 많은 상품이다. 입금이 확인되면 횟수가 생기고, 남은 횟수는 날짜로 사라지지 않는다. 화면 심사와 관찰은 횟수를 쓰지 않는다. 횟수 제한이 없는 조직은 그대로다. 그 조직이 이용권을 신청하고 입금이 확인되면 그때부터 그 상품의 횟수만 적용된다.

## 만료를 쓰지 않는 방법

이용 가능 여부는 상태가 취소가 아니고, 시작 시각이 지났고, 남은 횟수가 있는지로 본다. 종료 시각은 더 이상 막지 않는다. 종료 시각 컬럼은 비울 수 있게 바꾸고, 새 신청과 새 이용권은 종료 시각을 비운다. 이미 저장된 종료 시각은 기록으로 남기되 차감에는 쓰지 않는다.

기간 때문에 `EXPIRED`가 된 이용권 중 남은 횟수가 있는 행만 `ACTIVE`로 되돌린다. 제공 횟수, 사용 횟수, 금액, 취소된 이용권은 바꾸지 않는다. 횟수 제한이 없는 조직에는 이용권이나 무료 횟수 행을 만들지 않는다.

시작 시각이 아직 오지 않은 기존 예약 이용권은 그 시작 시각까지 기다린다. 그 이용권도 시작된 뒤에는 종료 시각으로 끊지 않는다. 새로 낮은 상품 예약은 받지 않는다.

## 신청 규칙

확인 대기 신청이 있거나 시작 전 이용권이 있으면 새 신청을 받지 않는다. 만료 7일 제한은 없앤다.

- 남은 횟수가 없을 때 상품을 사면 그 상품의 전체 금액으로 새 이용권을 만든다. 사용 횟수는 0부터 시작한다.
- 같은 상품을 남은 횟수가 있을 때 다시 사면 전체 금액을 받고, 그 상품의 전체 횟수를 현재 이용권에 더한다. 이미 사용한 횟수는 유지한다.
- 상위 상품은 차액만 받는다. 상품과 총 횟수를 새 상품 값으로 바꾸고, 이미 사용한 횟수와 진행 중인 차감은 유지한다. 기간은 다시 계산하지 않는다. 새 총 횟수보다 이미 사용한 횟수가 많으면 거절한다.
- 횟수 충전은 지금 금액과 횟수를 유지한다. 라이트 5회 90,000원, 스탠다드 10회 120,000원, 시즌 20회 180,000원. 현재 총 횟수만 더하고, 남은 기간과 관계없이 신청할 수 있다.
- 남은 횟수가 있는 동안 낮은 상품으로는 바꾸지 않는다. 횟수를 다 쓴 뒤에 원하는 상품을 전체 금액으로 산다.

## 화면과 약관

로그인 전 이용권 구역, 이용권 화면의 상품 표, 약관 제6조에서 기간 열과 일수 문장을 뺀다. 현재 이용 요약의 만료일도 뺀다. 신청 이력은 기간 범위 대신 신청 시각, 상품, 금액, 횟수, 상태를 보여 준다. 약관 제7조는 위 신청 규칙으로 다시 쓴다. 제9조의 반환 제외는 이미 사용한 횟수로 두고, 이미 지난 기간은 빼지 않는다. 제15조는 금액과 횟수를 불리하게 바꾸는 경우에만 기존 이용권에 소급하지 않는다고 고친다. 이번 변경은 남은 횟수를 유지하므로 이미 확인된 이용권에도 적용한다.

운영자 입금 등록 화면의 이용 종료일은 뺀다. 이용 시작일은 남긴다. 운영 지표의 곧 만료되는 이용권 수는 세지 않는다.

## 테스트

실패하는 테스트를 먼저 둔다. 종료 시각이 지난 이용권의 남은 횟수로 심사 차감이 되는지, 새 신청의 종료 시각이 비는지, 상위 상품이 기간을 만들지 않는지, 충전은 종료 시각과 무관하게 되는지, 같은 상품 재구매가 횟수를 더하는지, 남은 횟수가 있으면 낮은 상품이 없는지, 횟수를 다 쓴 뒤의 새 상품은 사용 횟수 0인지, 취소된 이용권은 되돌리지 않는지를 본다.

## 넣지 않는 것

상품 금액과 횟수, 차액, 충전 금액, 무료 3회, 계좌, 심사 점수, 메뉴 이름은 바꾸지 않는다. 화면 문구만 지우고 종료 시각으로 계속 막는 방식은 쓰지 않는다.

# Plan: 개선 항목을 코딩 도구로 넘기기

**Status:** 계획 수립. 구현 전. 데이터베이스 변경은 없다.

개선 제안이 저장된 뒤, 사용자가 고른 한 건을 Cursor, Claude Code, Codex가 읽을 수 있는 작업 지시서로 내려받는다. 수정은 사용자 컴퓨터의 그 도구가 한다. Jury 서버는 고객 저장소를 고치지 않는다.

## 지금 상태

심사 결과의 개선 제안은 문제, 근거, 절차, 우선순위, 기대 효과, 확인 방법, 이견을 저장한다. 결과 화면에서 「개선 작업 만들기」를 누르면 개선 작업이 생긴다. 「에이전트에 전달」은 Cursor라는 이름의 대기 실행만 저장한다. 파일을 고치거나 프로세스를 띄우지 않는다.

Cursor CLI를 띄우는 코드는 따로 있다. 환경 변수가 켜져 있고, 허용 목록의 로컬 연습 저장소일 때만 동작한다. 고객이 연결한 사이트 주소나 읽기 전용 계정으로는 동작하지 않는다. 도구 이름에는 Cursor, Claude Code, 수동, 기타가 있고 Codex는 없다.

연결된 서비스는 심사할 화면과 자료다. 고칠 소스 저장소는 그 연결과 별개다.

## 이번 범위

개선 작업 상세에서 도구를 고르면 그 작업 한 건의 지시서를 만든다. 도구는 Cursor, Claude Code, Codex 셋이다. 지시서는 화면에서 복사하거나 파일로 받는다. 각 도구에서 사용자가 직접 연다.

- Cursor: 받은 지시서를 저장소에서 Cursor에 붙여 넣는다.
- Claude Code: 같은 지시서를 Claude Code 세션의 첫 요청으로 쓴다.
- Codex: 같은 지시서를 Codex 세션의 첫 요청으로 쓴다.

지시서에 적는 내용은 저장된 개선 제안과 개선 작업에서만 가져온다. 문제, 근거, 목적, 절차, 확인 방법, 하지 말 것을 넣는다. 근거가 없는 제안은 「미검증」이라고 적고, 확인된 결함처럼 쓰지 않는다. 수정하지 않기로 한 항목이 있으면 그것도 적는다. 점수, 위원 식별자, 읽기 전용 계정, 주소의 비밀번호, 토큰은 넣지 않는다.

사용자가 도구에서 수정을 끝낸 뒤의 기록은 지금 있는 개선 작업 기록 칸을 쓴다. 실제 변경, 참고 주소, 완료일을 남긴다. 재심사는 기존 재심사 동작으로 따로 시작한다. 지시서를 받는 순간 심사를 돌리지 않는다.

도구 선택과 지시서 내용은 저장하지 않고, 열 때마다 저장된 개선 작업에서 다시 만든다. 그래서 데이터베이스 변경은 없다. Codex를 실행 종류로 저장하는 일도 이번 범위 밖이다.

## 화면

개선 상세에 「코딩 도구로 넘기기」를 둔다. 개선 작업이 있고, 그 작업을 작성할 수 있는 사람만 본다. 도구 세 개 중 하나를 고르고, 지시서를 복사하거나 파일로 받는다. 메뉴 이름과 주소는 바꾸지 않는다. 결과 목록과 홈에는 이 버튼을 넣지 않는다.

안내 문장은 이 뜻으로 고정한다. 「선택한 도구가 사용자 컴퓨터의 저장소에서 수정합니다. Jury는 저장소를 직접 고치지 않습니다.」

## 테스트

실패하는 테스트를 먼저 둔다. 저장된 제안의 문제와 확인 방법이 지시서에 들어가는지, 미검증 제안이 확인된 결함으로 쓰이지 않는지, 비밀번호와 토큰 모양이 지시서에서 빠지는지, 수정하지 않기로 한 항목이 들어가는지, 도구 세 개의 파일 이름이 서로 다른지, 열람자는 버튼을 만들지 못하는지를 본다.

## 넣지 않는 것

Jury 서버에서 Cursor, Claude Code, Codex를 실행하지 않는다. 고객 저장소 주소나 쓰기 토큰을 저장하지 않는다. 풀 리퀘스트를 만들거나 합치지 않는다. 읽기 전용 계정 정보를 지시서에 넣지 않는다. 허용 목록의 연습 저장소용 Cursor 실행 코드는 이번 흐름에 연결하지 않는다. 심사 점수, 메뉴 이름, 이용권 규칙은 바꾸지 않는다.

## 다음 단계

이번 범위가 운영에 반영된 뒤에, 사용자가 자기 컴퓨터에서만 도구를 실행하는 연결을 따로 검토한다. 그 단계에서도 대상은 사용자가 고른 저장소이고, 실행 전과 결과 확인은 사람이 한다. 그 검토 전에는 서버가 파일을 고치는 코드를 추가하지 않는다.

# Plan: 공개 API에 열린 커뮤니티 테이블 잠그기

**Status:** 적용 완료. 프리뷰와 운영 모두 RLS가 켜졌고, anon과 authenticated 권한은 없다. 앱 배포는 없다.

프리뷰 `aisles-jury-preview`의 `GameScore`, `PostStance`, `PostViewDaily`, `CommentNotifyThrottle`는 RLS가 꺼져 있고 `anon`과 `authenticated`가 조회·추가·수정·삭제·비우기를 할 수 있다. 저장된 행은 0건이다. 운영 `AIsle`의 같은 네 테이블도 RLS가 꺼져 있지만, 공개 역할 권한은 없다.

앱은 이 테이블을 Prisma로만 읽고 쓴다. 접속 역할은 `postgres`이고 RLS를 우회한다. 브라우저 Supabase 클라이언트는 세션 확인만 하고 이 테이블을 직접 조회하지 않는다.

## 이번 범위

네 테이블에 RLS를 켠다. 정책은 만들지 않는다. 그래서 RLS를 우회하지 않는 역할은 행을 보지 못한다. `anon`과 `authenticated`의 테이블 권한을 모두 거둔다. `service_role`과 `postgres` 권한은 유지한다.

같은 SQL을 프리뷰와 운영에 적용한다. 운영은 이미 공개 권한이 없으므로 권한 회수는 변화가 없고, RLS만 켜진다. 앱 코드와 다른 테이블은 바꾸지 않는다.

## 테스트

실패하는 테스트를 먼저 둔다. 마이그레이션이 네 테이블의 RLS를 켜고 `anon`, `authenticated` 권한을 거두는지, `service_role`이나 다른 테이블은 건드리지 않는지, 허용 정책을 만들지 않는지를 본다.

## 넣지 않는 것

`JuryService`와 이미 RLS가 켜진 테이블, 정책 추가, 행 삭제, 앱 화면은 이번 범위가 아니다.

