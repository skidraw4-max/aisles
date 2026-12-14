import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONNECTED_EVIDENCE_REVIEW_NOTICE, evidenceReviewPath } from './evidence-review-path';
import { TENANT_INTAKE_PURPOSE } from './tenant-evidence-intake';

test('I-029: declared intake evidence keeps the evidence-card review form', () => {
  assert.equal(evidenceReviewPath({ purpose: TENANT_INTAKE_PURPOSE }), 'TENANT_INTAKE');
});

test('I-029: connected-collection evidence uses the service-page path (no claim input)', () => {
  assert.equal(evidenceReviewPath({ purpose: 'observe' }), 'CONNECTED_SERVICE');
  assert.equal(evidenceReviewPath({ purpose: '가입 수 확인' }), 'CONNECTED_SERVICE');
  assert.equal(evidenceReviewPath({ purpose: '' }), 'CONNECTED_SERVICE');
  assert.match(CONNECTED_EVIDENCE_REVIEW_NOTICE, /서비스 화면/);
});

test('I-029 (t449u): connected evidence points to the service page and keeps claim checks on declared intake', () => {
  assert.equal(CONNECTED_EVIDENCE_REVIEW_NOTICE, '이 자료는 서비스 화면에서 심사해요. 주장 검증은 직접 입력한 자료에서만 할 수 있어요.');
});
