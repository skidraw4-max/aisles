import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DASHBOARD_STAT_HREFS, dashboardStatAriaLabel } from './dashboard-stat-hrefs';

test('dashboard stat cards link to product nav screens', () => {
  assert.equal(DASHBOARD_STAT_HREFS.connectedServices, '/services');
  assert.equal(DASHBOARD_STAT_HREFS.evidence, '/evidence');
  assert.equal(DASHBOARD_STAT_HREFS.inFlightReviews, '/reviews');
  assert.equal(DASHBOARD_STAT_HREFS.openImprovements, '/improvements');
});

test('dashboard stat aria labels describe count and destination', () => {
  assert.equal(
    dashboardStatAriaLabel('connectedServices', '2', '연결된 서비스'),
    '연결된 서비스 2개, 서비스 목록으로 이동',
  );
  assert.equal(
    dashboardStatAriaLabel('evidence', '집계 불가', '심사 근거'),
    '심사 근거 집계 불가, 심사 요청으로 이동',
  );
});

test('home dashboard KPIs and CTA share homeNextAction destinations', () => {
  const cycle = readFileSync('src/app/(jury)/jury/improvement-cycle.tsx', 'utf8');
  assert.match(cycle, /전체 심사 요청/);
  assert.match(cycle, /진행 중 심사/);
  assert.match(cycle, /완료된 심사/);
  assert.match(cycle, /검증 필요/);
  assert.match(cycle, /homeNextAction\(board\)/);
  assert.match(cycle, /juryHref\(next\.href\)/);
  assert.match(cycle, /filter: 'attention'/);
  assert.match(cycle, /juryHref\('\/reviews'\)/);
  assert.doesNotMatch(cycle, /DashboardStatCard/);
  assert.doesNotMatch(cycle, /juryHref\(start\.href\)/);
});
