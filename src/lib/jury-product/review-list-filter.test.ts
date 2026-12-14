import assert from 'node:assert/strict';
import test from 'node:test';
import { readReviewListSelection, reviewMatchesSelection } from './review-list-filter';

const row = {
  connectionId: 'svc-1',
  periodStart: '2026-10-01',
  periodEnd: '2026-10-07',
  needsAttention: true,
};

test('review filters keep attention separate from service and period', () => {
  assert.deepEqual(readReviewListSelection({ filter: 'attention', service: 'svc-1', period: '2026-10-01|2026-10-07' }), {
    attention: true,
    serviceId: 'svc-1',
    period: '2026-10-01|2026-10-07',
  });
  assert.equal(readReviewListSelection({ filter: 'svc-1' }).attention, false);
  assert.equal(readReviewListSelection({ filter: '' }).serviceId, '');
});

test('a review row must match every selected filter', () => {
  const all = { attention: false, serviceId: '', period: '' };
  assert.equal(reviewMatchesSelection(row, all), true);
  assert.equal(reviewMatchesSelection(row, { ...all, serviceId: 'svc-1' }), true);
  assert.equal(reviewMatchesSelection(row, { ...all, serviceId: 'other' }), false);
  assert.equal(reviewMatchesSelection(row, { ...all, period: '2026-10-01|2026-10-07' }), true);
  assert.equal(reviewMatchesSelection(row, { ...all, period: '2026-10-01|2026-10-08' }), false);
  assert.equal(reviewMatchesSelection({ ...row, needsAttention: false }, { ...all, attention: true }), false);
  assert.equal(reviewMatchesSelection(row, { attention: true, serviceId: 'svc-1', period: '2026-10-01|2026-10-07' }), true);
});
