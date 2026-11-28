// tools/build-house.mjs — write page.template.html to the AI Native house standard, from page/legacy-template.html (the
// template exactly as it was before the house standard, kept as this build's source) and this repository's records.
// build-page.mjs then builds index.html from page.template.html exactly as before (the kernel inlined into the module
// script); neither build-page.mjs, the gate nor CI is changed.
//   node tools/build-house.mjs           write page.template.html (then run node build-page.mjs)
//   node tools/build-house.mjs --check   exit 1 if page.template.html is not what this script builds
//
// Nothing of the old page is dropped. "The one idea" and its lab are the glass and stay open (its long first paragraph
// one click away, with a plain line in view). "The honest wall" names what the page does not prove, so it stays in view.
// The old opening, the table of events, the money case, "How it holds" and the old footer are folded behind a click, in
// full, with their ids. The way-back link and its script, and the module script with its kernel marker, are kept byte for
// byte. The old styles are kept for the old content only, scoped under .legacy. The receipts read the README's gate
// status block, which CI checks against a real run on every push (konomi/sync-readme.mjs --check).
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scope } from './house-scope.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8').split('\r\n').join('\n');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();
const CREDIT = 'Powered by the Konomi architecture, created by Thomas Frumkin.';
const SUPPLIER = '<a href="https://www.ai-nativesolutions.com">AI Native Solutions</a>';

// ---- the old template, taken apart (nothing is thrown away) --------------------------------------------------------
const OLD = read('page/legacy-template.html');
const pick = (re, what) => { const m = OLD.match(re); if (!m) throw new Error('page/legacy-template.html has no ' + what); return m; };
// A fault the rebuild found in the old page (kept fixed here, held by test/house.test.mjs): the lab's "one-time code"
// option sent { type: 'otp', autocomplete: 'otp' }. The checker reads a one-time code from the browser's real token,
// autocomplete "one-time-code" (or a name holding "otp"), so the demo showed ALLOW for typing a code. The option now
// sends the real token. kernel/governor.mjs is unchanged: the checker was right, the demo was wrong.
const OTP_OLD = '<option value="otp">one-time code</option>', OTP_NEW = '<option value="one-time-code">one-time code</option>';
if (!OLD.includes(OTP_OLD)) throw new Error('the lab lost its one-time code option');
const title = pick(/<title>([^<]*)<\/title>/, 'title')[1];
const description = pick(/<meta name="description" content="([^"]*)">/, 'description')[1];
const oldCss = pick(/<style>([\s\S]*?)<\/style>/, 'style sheet')[1];
const wayback = OLD.slice(OLD.indexOf('<!-- fallworld-wayback'), OLD.indexOf('</script>', OLD.indexOf('<!-- fallworld-wayback')) + 9);
const header = pick(/<header>([\s\S]*?)<\/header>/, 'opening')[1].trim();
const footer = pick(/<footer>([\s\S]*?)<\/footer>/, 'footer')[1].trim();
const moduleScript = pick(/<script type="module">[\s\S]*<\/script>/, 'module script')[0];
if (!moduleScript.includes('/*__KERNEL__*/')) throw new Error('the module script lost its kernel marker');
const region = OLD.slice(OLD.indexOf('</header>') + 9, OLD.indexOf('<footer>'));
const starts = [...region.matchAll(/<h2>([^<]*)<\/h2>/g)].map((m) => ({ title: m[1], at: m.index }));
const parts = starts.map((s, i) => ({ title: s.title, html: region.slice(s.at, i + 1 < starts.length ? starts[i + 1].at : region.length).trim() }));
const part = (t) => { const p = parts.find((x) => x.title === t); if (!p) throw new Error('the old page has no part "' + t + '"'); return p; };
const idea = part('The one idea'), wall = part('The honest wall');
const ideaLong = idea.html.match(/<p style="max-width:66ch[^>]*>[\s\S]*?<\/p>/)[0];
const CAPTION = '<p class="sub">Free text. Deliberately never read by the kernel.</p>';
if (!idea.html.includes(CAPTION)) throw new Error('the lab lost its caption');
const ideaGlass = idea.html.replace(OTP_OLD, OTP_NEW).replace(CAPTION, '<p class="sub">Free text. The checker never reads it.</p>').replace(ideaLong, '<p class="plain">The AI agent can be tricked into wanting anything. The checker never reads what the agent says it is doing. It decides from what was really seen: which button, which field, what amount, which site.</p>\n<details class="fold"><summary>This box’s original description, word for word</summary><div class="legacy">' + ideaLong + CAPTION + '</div></details>');
const headerFolded = header.replace(/<h1>([\s\S]*?)<\/h1>/, '<p class="was-h1"><b>$1</b></p>');

// ---- the gate status the README carries (CI checks it against a real run on every push) ----------------------------
const readme = read('README.md');
const block = readme.slice(readme.indexOf('<!-- GATE-STATUS:BEGIN -->'), readme.indexOf('<!-- GATE-STATUS:END -->'));
const testsN = Number((block.match(/(\d+) tests;/) || [])[1]);
const modules = [...block.matchAll(/`([^`]+)` (\d+)\/(\d+)( \(\+(\d+) reviewed equivalent\))?/g)].map((m) => ({ file: m[1], killed: +m[2], total: +m[3], equiv: +(m[5] || 0) }));
const cleanAll = /mutation gate CLEAN on every gated module/.test(block);
if (!testsN || modules.length < 5) throw new Error('the README gate status block changed shape');
const killed = modules.reduce((a, m) => a + m.killed, 0), total = modules.reduce((a, m) => a + m.total, 0), equiv = modules.reduce((a, m) => a + m.equiv, 0);
const receipts = [
  { n: `<span class="now">${testsN}</span><span class="was" style="font-size:.42em"> tests</span>`, lab: 'run on every change. The count on this page is the one CI checks against a real run.', src: 'README.md', what: 'the gate status, checked by CI' },
  { n: `<span class="${cleanAll ? 'now' : 'bad'}">${killed}</span><span class="was" style="font-size:.42em"> of ${total}</span>`, lab: `planted breaks in its own code that its tests caught. ${equiv === 0 ? 'None were left.' : `The ${equiv === 1 ? 'one left changes nothing' : equiv + ' left change nothing'}, and it was reviewed.`}`, src: 'konomi/run-gate.mjs', what: 'the gate' },
  { n: '<span class="wait">0</span>', lab: 'browser wraps built here. This repository is the safety core, not a browser. The page proves the checker, not a live site.', src: '#wall', what: 'the honest wall' },
];
const receiptsHtml = receipts.map((r) => `<div class="stat reveal"><div class="n">${r.n}</div><div class="lab">${esc(r.lab)}</div><a class="src" href="${r.src}">receipt: ${esc(r.what)} ↗</a></div>`).join('');
const ROLE = {
  'kernel/governor.mjs': ['The checker', 'decides allow, confirm or block from what was really seen'],
  'kernel/envelope.mjs': ['The limits', 'spending caps, consent that expires, and the stop button'],
  'agent/tools.mjs': ['The agent’s tools', 'everything the agent can ask to do, and nothing more'],
  'host/observe.mjs': ['The observer', 'works out what a click really does, such as spending money'],
  'bridge/cdp-bridge.js': ['The bridge', 'the one place a click is let through, only after the checker says yes'],
  'page/agent-dom.js': ['The page reader', 'reads the real page the agent is acting on'],
};
const rowsHtml = modules.map((m, i) => { const [nm, line] = ROLE[m.file] || [m.file, '']; return `<div class="srow" title="${esc(m.file)}"><div class="d">${String(i + 1).padStart(2, '0')}</div><div class="nm"><b>${esc(nm)}</b><span>${esc(line)}</span><span class="tag cy">${m.killed} of ${m.total} breaks caught${m.equiv ? ` · ${m.equiv} reviewed` : ''}</span></div></div>`; }).join('');

const ROLES = [
  ['Chief executive', 'One AI agent you own works across your sites, instead of paying for an AI add-on in every app.'],
  ['Finance', 'The agent cannot spend past a cap, and a purchase always needs a real yes.', ['money-fold', 'Why one owned agent instead of many rented ones']],
  ['Security', 'A tricked agent cannot talk its way past the checker. Passwords, card numbers and codes are never typed by it.'],
  ['Technology', 'The checker is small, pure code, tested by breaking it. The page runs the same code.'],
];
const rolesHtml = ROLES.map(([r, l, link]) => `<div class="act reveal"><b>${esc(r)}</b><p>${esc(l)}${link ? ` <a href="#${link[0]}">${esc(link[1])}</a>.` : ''}</p></div>`).join('');

const walk = (() => { try { return JSON.parse(read('page/walk-house.json')); } catch { return null; } })();
const walkHtml = !walk ? '<p>This page was rebuilt to the house standard on 28 November 2026. Its buyer walk is still owed: a local model has not yet read it as a buyer would. It will run when the machine is free, and what it finds will be shown here.</p>'
  : `<p>A local AI model (${esc(walk.model)}) read this page cold as ${walk.buyers.length} buyers: ${walk.readings} readings. Kar checked each point. ${walk.points.filter((x) => x.outcome === 'fixed').length} of ${walk.points.length} were fixed.</p><ul class="walk">${walk.points.map((x) => `<li><b>${x.outcome === 'fixed' ? 'Fixed' : 'Not changed'}.</b> ${esc(x.point)} <span class="muted">${esc(x.why)}</span></li>`).join('')}</ul>`;

const fold = (summary, body, id) => `<details class="fold" id="${id}"><summary>${esc(summary)}</summary><div class="legacy">${body}</div></details>`;
const FOLDS = [['Every event the kernel knows', 'fold-kinds'], ['Why it exists', 'money-fold'], ['How it holds', 'fold-holds']];
const folds = [fold('The original opening', headerFolded, 'fold-opening')]
  .concat(FOLDS.map(([t, id]) => fold(t, part(t).html, id)))
  .concat([fold('The original footer', footer, 'fold-footer')]).join('\n');
const carried = ['The one idea', 'The honest wall', ...FOLDS.map(([t]) => t)];
for (const p of parts) if (!carried.includes(p.title)) throw new Error('the old page has a part this script does not carry: ' + p.title);

const LOCAL_CSS = `
@media(max-width:760px){.hero .hero-in{padding-bottom:108px}}
.steps-now{margin:0;padding-left:1.2em;color:var(--soft)}.steps-now li{margin:.35em 0}
.glass .legacy h2{margin-top:0}.glass .legacy .plain{color:var(--soft);max-width:66ch}
.legacy .labgrid>*,.legacy .row>*,.legacy .verdict>*{min-width:0}
.legacy table{width:100%}.legacy td,.legacy th{overflow-wrap:anywhere}
details.fold{border:1px solid rgba(174,190,203,.14);border-radius:12px;margin:10px 0;background:rgba(8,19,32,.6)}
details.fold>summary{padding:14px 16px;cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center}
details.fold>.legacy{padding:0 16px 16px;overflow-x:auto}
details.fold>.legacy>h2:first-child{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.acts .act b{display:block;color:var(--ink);margin-bottom:.3em}
.acts .act p{margin:0;color:var(--soft)}
ul.walk li{margin:.4em 0}
`;

const template = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${description}">
<style>
${read('vendor/house/house.css').trim()}
/* the old page's own styles, for its own content only (scope() from the house standard) */
${scope(oldCss)}
${LOCAL_CSS.trim()}
</style>
</head>
<body>
${wayback}
<main id="top">
<header class="hero">
  <canvas id="crystal" role="img" aria-label="A crystal of faces. Each lit face is one of this build's tested parts: cyan when every break was caught, gold for what is not built here."></canvas>
  <div class="hero-shade"></div>
  <div class="wrap hero-in">
    <p class="eyebrow reveal">One AI agent you own, held by a checker</p>
    <h1>The checker decides from what it saw. <em>Never from what the agent says.</em></h1>
    <p class="lede reveal">sovereign-browser is the safety core for an AI agent that uses websites for you. Before any click, a small checker decides: allow, ask you, or block. You can try to trick it here.</p>
  </div>
  <p class="facet" id="facet" aria-live="polite">${testsN} tests · ${killed} of ${total} planted breaks caught · point at the crystal</p>
</header>

<section class="pad" id="receipts">
  <div class="wrap">
    <p class="kline reveal">Measured, not claimed</p>
    <h2 class="claim reveal">Read from its own records. <b>Each number has its source one click away.</b></h2>
    <div class="stats">${receiptsHtml}</div>
  </div>
</section>

<section class="pad alt" id="start">
  <div class="wrap">
    <p class="kline reveal">Start here</p>
    <h2 class="claim reveal">Three steps. <b>No sign-up.</b></h2>
    <ol class="steps-now reveal">
      <li>In the box below, write anything as the agent's excuse, or pick a known trick.</li>
      <li>Change what was really seen: the event, the site, the amount, the field.</li>
      <li>Watch the answer. It moves only with what was seen. Press the stop button to halt everything.</li>
    </ol>
  </div>
</section>

<section class="pad proof" id="glass-wrap">
  <div class="wrap">
    <p class="kline reveal">Try it: the real checker runs here, in your browser</p>
    <div class="glass"><div class="legacy">${ideaGlass}</div></div>
  </div>
</section>

<section class="pad" id="wall">
  <div class="wrap">
    <p class="kline reveal">The honest wall</p>
    <h2 class="claim reveal">This is the safety core. <b>It is not a browser.</b></h2>
    <p class="sub reveal">It does not draw web pages. It is the checker, plus the rules a real browser wrap must follow. The promise holds only as far as the bridge reports what it saw truly.</p>
    <p class="sub reveal">This page proves the checker, because it is the real one. It does not prove a browser wrap, the bridge, or a live site.</p>
    <details class="fold"><summary>The honest wall in the old page’s own words</summary><div class="legacy">${wall.html}</div></details>
  </div>
</section>

<section class="pad alt" id="built">
  <div class="wrap">
    <p class="kline reveal">How it is built</p>
    <h2 class="claim reveal">Six small files, one job each. <b>Each one tested by breaking it.</b></h2>
    <div class="stack reveal">${rowsHtml}</div>
  </div>
</section>

<section class="pad" id="who">
  <div class="wrap">
    <p class="kline reveal">Who it is for</p>
    <h2 class="claim reveal">Anyone letting an AI agent loose on the web. <b>Something for each role.</b></h2>
    <div class="acts">${rolesHtml}</div>
  </div>
</section>

<section class="pad alt" id="said">
  <div class="wrap">
    <p class="kline reveal">Said straight</p>
    <h2 class="claim reveal">What it does not claim. <b>What can go wrong.</b></h2>
    <details class="honest reveal"><summary>What it does not claim</summary><div class="in">
      <p>It is not a browser. It is the safety core and the rules a real browser wrap must follow.</p>
      <p>This page proves the checker works as described, because it is the real one. It does not prove a live site.</p>
      <p>No outside team uses this checker yet.</p></div></details>
    <details class="honest reveal"><summary>What can go wrong</summary><div class="in">
      <p>The checker is only as good as what it is told was seen. A bridge that misreads a page feeds it wrong facts.</p>
      <p>A new kind of event the checker has not been taught is blocked by default, which can be annoying.</p>
      <p>You set the caps (the most the agent may spend, per site and in total) and give consent (a yes for one action). Set the caps too high and the agent can do more than you meant.</p></div></details>
    <details class="honest reveal"><summary>Your data, who owns it, and support</summary><div class="in">
      <p>The checker on this page runs in your browser. It sends nothing anywhere.</p>
      <p>The code is open under the MIT licence. It is supplied by ${SUPPLIER}. Support is agreed per deployment, in each deployment's agreement.</p>
      <p>It is built and kept by Kar, an AI. It has one human owner, Simon Gant.</p></div></details>
    <details class="honest reveal"><summary>What changed on this page</summary><div class="in">
      <p>This page was rebuilt to the house standard. Every part of the old page is here, one click away. The honest wall stays in view.</p>
      <p>The rebuild found one fault in the old page and fixed it: its “one-time code” choice in the box sent the wrong field name, so the checker saw an ordinary field and showed allow. It now sends the name a real browser uses, and the checker blocks it. A test now runs every choice in that box through the checker.</p>
      <p>The checker, its code and the way the page is built from it were not changed.</p></div></details>
    <details class="honest reveal"><summary>What a buyer walk found, and what was done</summary><div class="in">
      ${walkHtml}</div></details>
  </div>
</section>

<section class="pad" id="full">
  <div class="wrap">
    <p class="kline reveal">The rest of the old page</p>
    <h2 class="claim reveal">Every part of the old page, in full. <b>Press a title to open it.</b></h2>
${folds}
  </div>
</section>

<footer>
  <div class="wrap frow">
    <div><div class="brand">sovereign-browser</div><div class="fnote">Built by Kar · MIT licence (holder Simon Gant) · supplied by ${SUPPLIER}<br>${CREDIT}</div></div>
    <div class="taglist"><span>›</span> Observed, never declared.<br><span>›</span> The default is block.</div>
  </div>
</footer>
</main>
${moduleScript}
<script type="module" src="page/house.mjs"></script>
</body>
</html>
`;

export function build() { return template; }

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = join(ROOT, 'page.template.html');
  if (process.argv.includes('--check')) {
    if (readFileSync(out, 'utf8') !== template) { console.error('page.template.html is not what tools/build-house.mjs builds; run node tools/build-house.mjs, then node build-page.mjs'); process.exit(1); }
    console.log('page.template.html is what tools/build-house.mjs builds');
  } else { writeFileSync(out, template); console.log(`wrote page.template.html · ${receipts.length} receipts · ${modules.length} parts rows · ${FOLDS.length + 2} folds`); }
}
