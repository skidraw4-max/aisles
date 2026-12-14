import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getLegalContactEmail, LEGAL_LAST_REVISED } from './legal-site';

test('legal contact email defaults to help@aisleshub.com when env is unset', () => {
  const previous = process.env.NEXT_PUBLIC_LEGAL_CONTACT_EMAIL;
  delete process.env.NEXT_PUBLIC_LEGAL_CONTACT_EMAIL;
  try {
    assert.equal(getLegalContactEmail(), 'help@aisleshub.com');
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_LEGAL_CONTACT_EMAIL;
    else process.env.NEXT_PUBLIC_LEGAL_CONTACT_EMAIL = previous;
  }
});

test('LEGAL_LAST_REVISED is 2026년 12월 11일', () => {
  assert.equal(LEGAL_LAST_REVISED, '2026년 12월 11일');
});
