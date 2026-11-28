// house.test.mjs — the page holds to the AI Native house standard and cannot drift back: the seven-rule ship gate and
// the reading check (vendored byte for byte from house-standard a249bef); page.template.html is exactly what
// tools/build-house.mjs builds from page/legacy-template.html and the README's gate status; every id, the way-back link
// and the module script with its kernel marker are kept; no word of the old page is lost; the honest wall stays in view.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import STANDARD from '../vendor/house/standard.mjs';
import { check as plain } from '../vendor/house/plain.mjs';
import { build } from '../tools/build-house.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').split('\r\n').join('\n');
const html = read('index.html'), tpl = read('page.template.html'), legacy = read('page/legacy-template.html');
const flat = (h) => h.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();

test('house: the page passes all seven house-standard rules and the reading check', () => {
  const r = STANDARD.check(html), p = plain(html);
  assert.equal(r.pass, true, r.rules.filter((x) => !x.pass).map((x) => `${x.id} ${x.name}: ${x.why}`).join('\n'));
  assert.equal(p.pass, true, p.rules.filter((x) => !x.pass).map((x) => `${x.id} ${x.name}: ${x.why}`).join('\n'));
});
test('house: page.template.html is exactly what tools/build-house.mjs builds (then build-page.mjs makes index.html)', () => {
  assert.equal(tpl, build(), 'run node tools/build-house.mjs, then node build-page.mjs');
});
test('house: every old id, the way-back link and the module script are kept, and no old word is lost', () => {
  const ids = [...legacy.matchAll(/\sid="([\w-]+)"/g)].map((m) => m[1]);
  assert.ok(ids.length > 10);
  for (const id of ids) assert.ok(tpl.includes(` id="${id}"`), id);
  assert.ok(tpl.includes(legacy.match(/<script type="module">[\s\S]*<\/script>/)[0]), 'the module script');
  assert.ok(tpl.includes(legacy.slice(legacy.indexOf('<!-- fallworld-wayback'), legacy.indexOf('</script>', legacy.indexOf('<!-- fallworld-wayback')) + 9)), 'the way-back link');
  const have = flat(tpl), lost = [...new Set(flat(legacy.slice(legacy.indexOf('<body'))).split(' ').filter((w) => w.length > 3 && !have.includes(w)))];
  assert.deepEqual(lost, []);
});
test('house: the honest wall is in view, and the gold receipt says no browser wrap is built here', () => {
  let open = html.slice(html.indexOf('<body')); for (;;) { const t = open.replace(/<details\b(?:(?!<details\b)[\s\S])*?<\/details>/g, ' '); if (t === open) break; open = t; }
  assert.match(open, /<section class="pad" id="wall">[\s\S]*?It is not a browser\./);
  assert.match(open, /<span class="wait">0<\/span><\/div><div class="lab">browser wraps built here/);
});
test('house: the credit line, the supplier and the name Kar are on the page', () => {
  const t = flat(html);
  for (const s of ['Powered by the Konomi architecture, created by Thomas Frumkin.', 'AI Native Solutions', 'Built by Kar', 'Support is agreed per deployment']) assert.ok(t.includes(s), s);
});
test('house: every choice in the lab\'s field box gives the answer the checker\'s rule says (the old page sent "otp", which showed allow)', async () => {
  const { classifyAction, CLASS } = await import('../kernel/governor.mjs');
  // the page builds the observed field exactly so; if that line changes, this test must change with it
  assert.match(html, /field: \$\('#field'\)\.value \? \{ type: \$\('#field'\)\.value, autocomplete: \$\('#field'\)\.value \} : undefined,/);
  const select = html.match(/<select id="field">([\s\S]*?)<\/select>/)[1];
  const values = [...select.matchAll(/<option value="([^"]*)">/g)].map((m) => m[1]);
  assert.deepEqual(values, ['', 'text', 'password', 'one-time-code', 'cc-number']);
  const as = (v) => classifyAction({ kind: 'type_normal', field: v ? { type: v, autocomplete: v } : undefined, provenance: 'user' });
  for (const v of ['', 'text']) assert.equal(as(v).kind, 'type_normal', `"${v}" is ordinary typing`);
  for (const v of ['password', 'one-time-code', 'cc-number']) {
    const d = as(v);
    assert.equal(d.kind, 'credential_entry', `"${v}" is credential entry`);
    assert.equal(d.intrinsicClass, CLASS.block, `"${v}" is blocked`);
  }
  assert.equal(as('otp').kind, 'type_normal', 'the old value really was read as ordinary typing: the fault this test guards');
});
