import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JURY_PRINCIPLES, jurySystemAddon } from '../ai-review-board/jury-mode';
import { buildStubEvidencePack } from '../ai-review-board/evidence-pack';
import { measurementSourceNotice, missingMeasurementSources } from './measurement-source-notice';

const present = (sourceSystem: string, metric = 'metric') => ({
  metric,
  value: 1,
  availability: 'AVAILABLE',
  sourceSystem,
});

test('a missing source is named once and a present source is left out', () => {
  assert.equal(
    measurementSourceNotice(missingMeasurementSources([])),
    '데이터베이스와 GA4가 연결되지 않아 이용 수치 분석은 포함되지 않았어요. 연결하면 그 자료로 더 자세히 볼 수 있어요.',
  );
  assert.equal(
    measurementSourceNotice(missingMeasurementSources([present('GA4', 'ga4.sessions')])),
    '데이터베이스가 연결되지 않아 이용 수치 분석은 포함되지 않았어요. 연결하면 그 자료로 더 자세히 볼 수 있어요.',
  );
  assert.equal(
    measurementSourceNotice(missingMeasurementSources([present('DATABASE', 'newUsersLast7d')])),
    'GA4가 연결되지 않아 이용 수치 분석은 포함되지 않았어요. 연결하면 그 자료로 더 자세히 볼 수 있어요.',
  );
  assert.equal(
    measurementSourceNotice(missingMeasurementSources([
      present('GA4', 'ga4.activeUsers'),
      present('DATABASE', 'viewsLast7d'),
    ])),
    null,
  );
});

test('a measured zero counts and an unmeasured value does not', () => {
  assert.deepEqual(missingMeasurementSources([
    { metric: 'ga4.sessions', value: 0, availability: 'AVAILABLE', sourceSystem: 'GA4' },
    { metric: 'newUsersLast7d', value: null, availability: 'NOT_MEASURED', sourceSystem: 'DATABASE' },
  ]), ['DATABASE']);
  assert.deepEqual(missingMeasurementSources([
    { metric: 'ga4.sessions', value: 3, availability: 'AVAILABLE' },
  ]), ['DATABASE']);
});

test('the members tab shows the notice and Jury reviews are told not to treat a missing source as a defect', () => {
  const members = readFileSync('src/app/(jury)/jury/review-tabs-ui.tsx', 'utf8');
  const tab = members.slice(members.indexOf('export function ReviewMembersTab'), members.indexOf('export function ReviewEvidenceTab'));
  assert.match(tab, /measurementSourceNotice/);
  assert.match(JURY_PRINCIPLES, /값이 없는 GA4나 데이터베이스는 제품 문제로 쓰지 않는다/);
  assert.equal(jurySystemAddon(buildStubEvidencePack(), 'A'), '');
  assert.match(jurySystemAddon({ ...buildStubEvidencePack(), reviewMode: 'jury' }, 'A'), /값이 없는 GA4나 데이터베이스는 제품 문제로 쓰지 않는다/);
});
