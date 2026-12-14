import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('support mail offers the four inquiry kinds on the public address', () => {
  const page = readFileSync('src/app/(root)/support/page.tsx', 'utf8');
  const inquiry = page.slice(page.indexOf('문의 종류'));
  for (const label of ['가입 승인', '입금', '심사 결과', '연결 오류']) {
    assert.match(inquiry, new RegExp(`subject=${encodeURIComponent(label)}`));
  }
  assert.match(page, /getLegalContactEmail\(\)/);
  assert.match(page, /자주 묻는 질문/);
});
