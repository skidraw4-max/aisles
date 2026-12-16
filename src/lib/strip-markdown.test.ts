import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stripMarkdownMarkers } from './strip-markdown';

test('stripMarkdownMarkers removes headings and bold/italic markers', () => {
  assert.equal(stripMarkdownMarkers('## 배경'), '배경');
  assert.equal(stripMarkdownMarkers('### 요약 문장'), '요약 문장');
  assert.equal(stripMarkdownMarkers('이것은 **강조** 입니다'), '이것은 강조 입니다');
  assert.equal(stripMarkdownMarkers('이건 *기울임* 과 __굵게__'), '이건 기울임 과 굵게');
});

test('stripMarkdownMarkers keeps plain text and collapses leftover spaces', () => {
  assert.equal(stripMarkdownMarkers('평범한 문장'), '평범한 문장');
  assert.equal(stripMarkdownMarkers('  ##   앞뒤  '), '앞뒤');
  assert.equal(stripMarkdownMarkers(''), '');
});

test('stripMarkdownMarkers is safe on non-strings', () => {
  assert.equal(stripMarkdownMarkers(null), '');
  assert.equal(stripMarkdownMarkers(undefined), '');
});
