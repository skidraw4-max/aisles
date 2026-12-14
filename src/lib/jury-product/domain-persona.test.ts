import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { buildStubEvidencePack } from '../ai-review-board/evidence-pack';
import { createMockReviewBoardLlm } from '../ai-review-board/mock-llm';
import { runReviewBoardPipeline } from '../ai-review-board/orchestrator';
import { EXPECTED_PIPELINE_LLM_CALLS } from '../ai-review-board/claim-calibration';
import {
  DOMAIN_CONNECTION_NOTES,
  DOMAIN_PERSONAS,
  DOMAIN_SETTING_NOTES,
  domainCurrentServiceText,
  domainInheritText,
  domainNounEnding,
  domainServiceOffText,
  domainTenantOffText,
  planDomainChoice,
  resolveDomainPersona,
} from './domain-persona';

const read = (file: string) => readFileSync(path.resolve(process.cwd(), file), 'utf8');

test('a connection choice overrides the organization and clear removes both', () => {
  assert.equal(DOMAIN_PERSONAS.length, 6);
  assert.equal(resolveDomainPersona({
    tenantPersonaId: 'commerce',
    connectionMode: 'INHERIT',
    connectionPersonaId: null,
  })?.id, 'commerce');
  assert.equal(resolveDomainPersona({
    tenantPersonaId: 'commerce',
    connectionMode: 'SET',
    connectionPersonaId: 'education',
  })?.id, 'education');
  assert.equal(resolveDomainPersona({
    tenantPersonaId: 'commerce',
    connectionMode: 'CLEAR',
    connectionPersonaId: 'education',
  }), null);
  assert.equal(resolveDomainPersona({
    tenantPersonaId: 'custom prompt',
    connectionMode: 'INHERIT',
    connectionPersonaId: null,
  }), null);
  assert.equal(planDomainChoice({ scope: 'tenant', choice: '  의료 문장  ' }).ok, false);
  assert.equal(planDomainChoice({ scope: 'connection', choice: 'finance' }).ok, true);
  assert.deepEqual(planDomainChoice({ scope: 'connection', choice: 'clear' }), {
    ok: true,
    scope: 'connection',
    mode: 'CLEAR',
    personaId: null,
  });
});

test('a saved service field can be changed or turned off with a name and a description', () => {
  const form = read('src/app/(jury)/jury/domain-persona-choices.tsx');
  assert.equal(read('src/app/(jury)/jury/domain-persona-form.tsx').includes('saveDomainPersona'), true);
  assert.equal(form.includes('이 서비스만 비우기'), false);
  assert.equal(form.includes('domainChoiceName'), true);
  assert.equal(form.includes('domainChoiceText'), true);
  assert.equal(form.includes('domainChoiceNote'), true);
  assert.equal(form.includes("value: 'clear'"), true);
  assert.equal(form.includes("value: 'inherit'"), true);
  assert.equal(domainNounEnding('커머스'), '예요');
  assert.equal(domainNounEnding('교육'), '이에요');
  assert.equal(domainCurrentServiceText('커머스'), '현재 이 서비스는 커머스예요.');
  assert.equal(domainCurrentServiceText('교육'), '현재 이 서비스는 교육이에요.');
  assert.equal(domainCurrentServiceText(null), '현재 이 서비스는 사용 안 함이에요.');
  assert.equal(domainServiceOffText(), '이 서비스는 다섯 위원만 심사해요.');
  assert.equal(domainInheritText('커머스'), '관리에 저장된 분야를 따라요. 현재는 커머스예요.');
  assert.equal(domainInheritText('없음'), '관리에 저장된 분야를 따라요. 현재는 없어요.');
  assert.equal(domainTenantOffText(), '서비스에서 따로 고르지 않은 연결은 다섯 위원만 심사해요.');
});

test('the management page does not offer a domain choice', () => {
  const settings = read('src/app/(jury)/jury/settings/page.tsx');
  assert.equal(settings.includes('DomainPersonaForm'), false);
  assert.equal(settings.includes('loadDomainChoice'), false);
  assert.equal(read('src/app/(jury)/jury/domain-persona-choices.tsx').includes('관리</a>에서 바꿔요'), false);
});

test('the setting screens explain the domain member before the choices', () => {
  const settings = read('src/app/(jury)/jury/domain-persona-choices.tsx');
  assert.ok(settings.includes('DOMAIN_SETTING_NOTES'));
  assert.ok(settings.includes('DOMAIN_CONNECTION_NOTES'));
  assert.ok(settings.includes('persona.looksAt'));
  assert.ok(settings.includes('persona.avoids'));
  const copy = read('src/lib/jury-product/domain-persona.ts');
  for (const note of [...DOMAIN_SETTING_NOTES, ...DOMAIN_CONNECTION_NOTES]) assert.ok(copy.includes(note));
  for (const persona of DOMAIN_PERSONAS) {
    assert.ok(copy.includes(persona.looksAt));
    assert.ok(copy.includes(persona.avoids));
  }
  const review = read('src/lib/ai-review-board/orchestrator.ts');
  const domainAt = review.indexOf('domainOpinion');
  const debateAt = review.indexOf("run.status = 'debate'");
  assert.ok(domainAt > 0 && debateAt > domainAt);
  assert.equal(read('src/lib/ai-review-board/claim-calibration.ts').includes('EXPECTED_PIPELINE_LLM_CALLS = 32'), true);
});

test('a domain opinion adds one call and leaves the five analysts in place', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'domain-persona-'));
  try {
    const run = await runReviewBoardPipeline({
      rootDir: root,
      llm: createMockReviewBoardLlm(),
      evidence: { ...buildStubEvidencePack(), reviewMode: 'jury' },
      domainPersona: DOMAIN_PERSONAS[0],
      maxCalls: 40,
      runId: 'domain-run',
    });
    assert.equal(run.status, 'completed');
    assert.equal(run.independent.length, 5);
    assert.equal(run.budget.usedCalls, EXPECTED_PIPELINE_LLM_CALLS + 1);
    assert.equal(run.domainOpinion?.name, '커머스');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
