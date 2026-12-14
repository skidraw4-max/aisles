import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { reviewCompletionMessage, reviewCompletionSender } from './review-completion-notice';

test('a finished review mail contains only the result link', () => {
  const message = reviewCompletionMessage('https://www.aisleshub.com/jury/reviews/review-a');
  assert.ok(message);
  assert.equal(message.subject, '심사 결과가 준비됐어요');
  assert.match(message.text, /https:\/\/www\.aisleshub\.com\/jury\/reviews\/review-a/);
  assert.match(message.html, /href="https:\/\/www\.aisleshub\.com\/jury\/reviews\/review-a"/);
  const body = `${message.subject}\n${message.text}\n${message.html}`;
  assert.doesNotMatch(body, /제안|근거|우선순위|점수|등급/);
  assert.equal(reviewCompletionMessage('https://www.aisleshub.com/jury/reviews/review-a?next=/admin'), null);
  assert.equal(reviewCompletionMessage('http://www.aisleshub.com/jury/reviews/review-a'), null);
  assert.equal(reviewCompletionSender('help@aisleshub.com'), 'AIsles Jury <help@aisleshub.com>');
  assert.equal(reviewCompletionSender('help@aisleshub.com\nBcc: x'), null);
});

test('completion mail is sent after a new stored review and does not change the outcome', () => {
  const connected = readFileSync('src/lib/jury-product/connected-service-review.ts', 'utf8');
  const tenant = readFileSync('src/lib/jury-product/tenant-review.ts', 'utf8');
  for (const source of [connected, tenant]) {
    assert.match(source, /sendReviewCompletionNotice\(/);
    assert.match(source, /\.catch\(\(\) => undefined\)/);
  }
  const sender = readFileSync('src/lib/jury-product/review-completion-notice.ts', 'utf8');
  assert.match(sender, /reused/);
  assert.match(sender, /getLegalContactEmail\(\)/);
});
