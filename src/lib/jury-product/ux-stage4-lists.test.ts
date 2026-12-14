import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const ui = readFileSync('src/app/(jury)/jury/ui.tsx', 'utf8');
const svc = readFileSync('src/app/(jury)/jury/service-onboarding-ui.tsx', 'utf8');

test('improvements list shows 문제/우선순위/상태/최근 활동 with details folded', () => {
  for (const h of ['<th>문제</th>', '<th>우선순위</th>', '<th>최근 활동</th>', '세부 정보·작업']) assert.ok(ui.includes(h), h);
  assert.ok(!ui.includes('<th>완료 기준</th>'));
});

test('reviews list shows evidence period and a Korean one-line conclusion', () => {
  assert.ok(ui.includes('<th>심사 근거 · 기간</th>'));
  assert.ok(ui.includes('<th>한 줄 결론</th>'));
  const cell = ui.slice(ui.indexOf('<th>한 줄 결론</th>'), ui.indexOf('export function ReviewDetailBody'));
  assert.match(cell, /DECISION_GUIDANCE\[row\.expectedDecision\]/);
  assert.equal(cell.includes('${decisionLabel} · ${DECISION_GUIDANCE'), false);
  const css = readFileSync('src/app/(jury)/jury/jury.module.css', 'utf8');
  const preview = css.slice(css.indexOf('.summaryPreview {'), css.indexOf('.summaryDialog'));
  assert.match(preview, /-webkit-line-clamp:\s*2/);
  const conclusionCell = ui.slice(ui.indexOf('data-label="결론"'), ui.indexOf('data-label="한 줄 결론"'));
  assert.match(conclusionCell, /decisionLabel/);
  assert.match(conclusionCell, /display\.source\.label/);
  assert.equal(conclusionCell.includes('권장 조치'), false);
  assert.equal(conclusionCell.includes('DISPLAY_FLAG_LABELS'), false);
  assert.ok(ui.includes('<th>상세보기</th>'));
  const cols = ui.slice(ui.indexOf('<colgroup>'), ui.indexOf('</colgroup>'));
  for (const width of ["'9%'", "'11%'", "'28%'", "'9%'", "'12%'", "'10%'", "'21%'"]) {
    assert.ok(cols.includes(`width: ${width}`), width);
  }
});

test('evidence is a table and service overview has one status', () => {
  assert.ok(ui.includes('<th>자세히 · 심사</th>'));
  assert.ok(!svc.includes('<h3>활성화</h3>'));
  const list = ui.slice(ui.indexOf('styles.tableScroll'), ui.indexOf('</EvidenceList>'));
  assert.match(list, /styles\.evidenceTable/);
  for (const width of ['140', '200', '160', '72', '180', '208']) {
    assert.ok(list.includes(`width: ${width}`), width);
  }
  const css = readFileSync('src/app/(jury)/jury/jury.module.css', 'utf8');
  assert.match(css, /\.table\.evidenceTable\s*\{[^}]*display:\s*table/);
  assert.match(css, /\.table\.evidenceTable\s*\{[^}]*min-width:\s*960px/);
  assert.match(css, /\.table\.evidenceTable th,\s*\.table\.evidenceTable td\s*\{[^}]*overflow-wrap:\s*normal/);
  assert.match(css, /\.table\.evidenceTable td:nth-child\(6\)\s*\{[^}]*overflow:\s*hidden/);
  assert.match(css, /\.table\.evidenceTable td:nth-child\(6\)\s*\{[^}]*white-space:\s*normal/);
  assert.match(css, /\.table\.evidenceTable td:nth-child\(6\) summary,\s*\.table\.evidenceTable td:nth-child\(6\) button,\s*\.table\.evidenceTable td:nth-child\(6\) a\s*\{[^}]*white-space:\s*nowrap/);
  const shared = css.slice(css.indexOf('.table.evidenceTable th,'), css.indexOf('.table.evidenceTable td:nth-child(6)'));
  const header = css.slice(css.indexOf('.table.evidenceTable thead th'), css.indexOf('.stepPill'));
  assert.ok(css.indexOf('.table.evidenceTable thead th') > css.indexOf('.table.evidenceTable th,'));
  assert.match(shared, /height:\s*auto/);
  assert.match(header, /height:\s*44px/);
  assert.match(css, /\.table\.reviewsTable th,\s*\.table\.reviewsTable td\s*\{[^}]*padding:\s*18px 10px/);
});
