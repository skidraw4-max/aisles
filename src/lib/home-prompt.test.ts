import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultUiLabelMap } from './ui-config-defaults';
import { HOME_PROMPT_UPLOAD_HREF, homePromptCard } from './home-prompt';

const D = defaultUiLabelMap();

test('defaults provide an enabled prompt card for the LOUNGE upload', () => {
  const card = homePromptCard(D);
  assert.ok(card);
  assert.equal(card!.href, '/upload?category=LOUNGE');
  assert.equal(HOME_PROMPT_UPLOAD_HREF, '/upload?category=LOUNGE');
  assert.ok(card!.title.length > 0);
  assert.ok(card!.body.length > 0);
  assert.ok(card!.ctaLabel.length > 0);
});

test('operator can disable the card with home.prompt.enabled = 0', () => {
  assert.equal(homePromptCard({ ...D, 'home.prompt.enabled': '0' }), null);
  assert.equal(homePromptCard({ ...D, 'home.prompt.enabled': ' 0 ' }), null);
});

test('operator can edit the copy via ui config and values are trimmed', () => {
  const card = homePromptCard({
    ...D,
    'home.prompt.title': '  이번 주 주제  ',
    'home.prompt.body': ' 요즘 쓰는 프롬프트는? ',
    'home.prompt.cta': ' 답하러 가기 ',
  });
  assert.deepEqual(card, {
    title: '이번 주 주제',
    body: '요즘 쓰는 프롬프트는?',
    ctaLabel: '답하러 가기',
    href: '/upload?category=LOUNGE',
  });
});

test('empty body hides the card; missing title/cta fall back to defaults', () => {
  assert.equal(homePromptCard({ ...D, 'home.prompt.body': '   ' }), null);
  const card = homePromptCard({ ...D, 'home.prompt.title': '', 'home.prompt.cta': '' });
  assert.ok(card);
  assert.equal(card!.title, D['home.prompt.title']);
  assert.equal(card!.ctaLabel, D['home.prompt.cta']);
});

test('missing keys (empty map) fall back to defaults and stay enabled', () => {
  assert.ok(homePromptCard({}));
});
