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
