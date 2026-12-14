import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(process.cwd(), "src/app/(jury)/jury/jury.module.css"), "utf8");

function token(name: string): string {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`));
  assert.ok(m, `token --${name} must be defined`);
  return m[1];
}

function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// The console moved from the dark theme to the light document palette. The file name stays for history.
test("I-082 text/accent pairs meet WCAG AA (4.5:1) on every console surface", () => {
  const surfaces = ["jury-bg", "jury-surface-1", "jury-surface-2", "jury-surface-3"];
  const fgs = ["jury-text", "jury-text-muted", "jury-text-subtle", "jury-accent"];
  for (const s of surfaces) {
    for (const f of fgs) {
      const r = contrast(token(f), token(s));
      assert.ok(r >= 4.5, `${f} on ${s} = ${r.toFixed(2)}`);
    }
  }
  assert.ok(contrast(token("jury-surface-1"), token("jury-accent")) >= 4.5, "light text on accent button");
});

test("I-082 light surfaces: cards sit above the page, tables and hovers sit below it", () => {
  const lum = (t: string) => luminance(token(t));
  assert.ok(lum("jury-surface-1") > lum("jury-bg"));
  assert.ok(lum("jury-bg") > lum("jury-surface-2"));
  assert.ok(lum("jury-surface-2") >= lum("jury-surface-3") - 0.001);
});
