# 홈 운영 루틴 (활기 유지)

홈이 "멈춰 있는 느낌"이 나지 않도록 운영자가 주기적으로 할 일과, 이미 자동으로 돌고 있는 것을 정리한다.

## 이미 자동으로 공급되는 콘텐츠 (GitHub Actions → `/api/cron/*`)
| 워크플로 | 주기 | 내용 |
|---|---|---|
| `external-cron-news-chain.yml` | 3시간마다 | GeekNews·Hacker News·Lobsters·Techmeme·The Verge·AI Breakfast·MIT News·YouTube 동기화 |
| `news-digest-kst.yml` | 매일 KST 오전/저녁 | 뉴스 다이제스트 메일 |
| `ai-fortune-weekly-kst.yml` | 매주 월요일 KST | AI FORTUNE 주간 리포트 |
| `ugc-weekly-digest-kst.yml` | 매주 월요일 KST | UGC 주간 다이제스트 |

→ 신규 "자동 시리즈 게시"는 만들지 않는다. 뉴스·운세는 이미 주기적으로 올라온다. 부족한 것은 **사람 참여(댓글·직접 글)** 이므로 아래 운영 루틴으로 유도한다.

## 매주 (월요일, 5분)
1. **이번 주 질문 교체** — 관리자 UI 설정(`ui_config`)의 키를 수정한다. 코드 배포 불필요(최대 5분 내 반영).
   - `home.prompt.body` : 이번 주 질문 문구
   - `home.prompt.title` / `home.prompt.cta` : 필요 시 제목·버튼 문구
   - `home.prompt.enabled` : `0` 이면 카드 숨김, `1` 이면 노출
   - 카드는 홈 전체 탭과 AI 트렌드(LOUNGE) 복도 상단에 노출되고, 버튼은 `/upload?category=LOUNGE`로 이동한다.
2. **LAUNCH 배너 점검** — `/admin/launch-banners`에서 `featuredOnHome` 글을 확인한다.
   - 만료(`launchBannerUntil`) 지난 글은 해제하고, 최근 1~2주 내 신규 LAUNCH 글 2~3개로 교체한다.
   - 변경하면 홈 캐시(`home-page`)가 자동 무효화된다.
3. **지난주 질문에 운영자 댓글 1~2개** — 첫 댓글이 있으면 읽기만 하던 방문자의 참여율이 오른다.

## 매일 (선택, 2분)
- 홈 상단 "최근 24시간 · 새 글 N개 · 새 댓글 M개" 띠가 0에 가까우면, 인기/댓글순 탭에서 반응이 있는 글에 답글을 단다.

## 지표로 확인할 것 (GA4/DB)
- 홈 → 글쓰기(`/upload?category=LOUNGE`) 이동 수 (질문 카드 CTA 효과)
- 댓글 수/일, 정렬 탭(인기·댓글순) 사용 비율
- 재방문율(7일) — 변화가 없으면 Phase 3의 알림 배지(미구현) 도입을 검토한다.

## 후속 후보 (이번 범위 밖)
- 내 글에 새 댓글이 달리면 헤더 배지 표시 (알림 모델 필요)
- 질문 카드 주간 자동 교체(질문 풀 + 크론) — 수동 운영이 부담될 때
- 인라인 글쓰기 에디터
