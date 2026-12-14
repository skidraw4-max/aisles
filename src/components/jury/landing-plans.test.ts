import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file: string) => readFileSync(file, 'utf8');

test('the landing shows plan prices between the steps and the closing start', () => {
  const landing = read('src/components/jury/JuryLanding.tsx');
  const how = landing.indexOf('id="how"');
  const plans = landing.indexOf('id="plans"');
  const start = landing.indexOf('id="start"');
  assert.ok(how > 0 && plans > how && start > plans);
  assert.match(landing, /<a href="#how">이용 방법<\/a>\s*<a href="#plans">이용권<\/a>/);
  assert.match(landing, /REVIEW_PLANS/);
  assert.match(landing, /formatKrw\(plan\.amountKrw\)/);
  assert.match(landing, /TRIAL_FREE_REVIEWS/);
  assert.match(landing, /무료로 시작하기/);
  assert.match(landing, /무료 위원 심사 3회로 시작/);
  assert.match(landing, /가입 후 무료 위원 심사는/);
  assert.ok(landing.indexOf('가입 후 무료 위원 심사는') < landing.indexOf('REVIEW_PLANS.map'));
  assert.match(landing, /날짜로 만료되지 않음/);
  assert.match(landing, /계좌이체만/);
  assert.match(landing, /화면 심사·관찰은 횟수를 쓰지 않음/);
  assert.equal(landing.includes('1002-239'), false);
  assert.equal(landing.includes('DEPOSIT_ACCOUNT'), false);
  assert.equal(landing.includes('TOPUP'), false);
  assert.equal(landing.includes('확인 시각부터'), false);
  assert.equal(landing.includes('periodDays'), false);
  assert.match(landing, /href="#how">이용 방법/);
});

test('the billing page lists plan prices after current use and before the account', () => {
  const billing = read('src/app/(jury)/jury/billing/page.tsx');
  const current = billing.indexOf('<h2>현재 이용</h2>');
  const plans = billing.indexOf('<h2>상품</h2>');
  const account = billing.indexOf('<h2>입금 계좌</h2>');
  const apply = billing.indexOf('<h2>신청</h2>');
  assert.ok(current > 0 && plans > current && account > plans && apply > account);
  assert.match(billing, /REVIEW_PLANS\.map/);
  assert.match(billing, /formatKrw\(row\.amountKrw\)/);
  assert.match(billing, /지금은 위원 심사 횟수에 제한이 없어요/);
  assert.match(billing, /신청에서 고른 금액이 입금할 금액이에요/);
  assert.match(billing, /상위 상품/);
  assert.match(billing, /depositStatusSummary/);
  assert.match(billing, /확인 대기는 입금을 확인하기 전이에요/);
  assert.doesNotMatch(billing, /카드 결제|startCardCheckout/);
  assert.equal(billing.includes('TOPUP_PACKS'), false);
  assert.equal(billing.includes('확인 시각부터'), false);
  assert.equal(billing.includes('periodDays'), false);
  assert.equal(read('src/app/(jury)/jury/legal/terms/page.tsx').includes('확인 시각부터'), false);
  assert.match(read('src/app/(jury)/jury/ui.tsx'), /이용권<\/strong><span>잔여 심사와 입금<\/span>/);
});
