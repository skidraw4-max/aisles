import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AD_EMPTY_COLLAPSE_MS, adSlotLooksFilled } from './ad-slot-fill';

test('AD_EMPTY_COLLAPSE_MS is a positive bounded wait', () => {
  assert.ok(AD_EMPTY_COLLAPSE_MS >= 2000 && AD_EMPTY_COLLAPSE_MS <= 10000);
});

test('adSlotLooksFilled: null root is empty', () => {
  assert.equal(adSlotLooksFilled(null), false);
});
