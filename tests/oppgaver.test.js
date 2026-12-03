// Kjører alle oppgavegeneratorer i kapittel 1–12 og ukas utfordringer, og sjekker at fasiten stemmer med løsningsteksten. Bruk: node tests/oppgaver.test.js
const path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
function fake() {
  const n = { children: [], style: {}, classList: { add() {}, remove() {}, toggle() {} }, dataset: {},
    appendChild(c) { this.children.push(c); return c; }, append(...c) { c.forEach(x => this.children.push(x)); }, setAttribute() {}, addEventListener() {},
    removeChild() {}, insertBefore() {}, querySelector() { return fake(); }, querySelectorAll() { return []; }, get firstChild() { return null; } };
  return n;
}
global.window = { addEventListener() {}, removeEventListener() {} };
global.document = { createElement: fake, createElementNS: fake, createTextNode: fake, getElementById: fake, querySelector: fake };
global.performance = { now: () => 0 }; global.requestAnimationFrame = () => 0; global.localStorage = { getItem() { return null; }, setItem() {} };
require(path.join(root, 'js/core.js'));
require(path.join(root, 'js/widgets.js'));
const EV = window.EV;
const caught = {};
EV.registerChapter = (id, def) => { caught[id] = def; };
let current = null;
EV.Quiz = function (q, o) { current.gens = o.generators; };
EV.chapterPage = (main, ch, sections) => { sections.filter(s => s.id === 'oppgaver').forEach(s => s.render(fake())); };
EV.Bench = function () { return fake(); };
for (let i = 1; i <= 12; i++) require(path.join(root, 'js/kapitler/kap' + i + '.js'));
require(path.join(root, 'js/utfordring.js'));

// Tall i løsningsteksten (med SI-prefiks) -> verdier
const PRE = { p: 1e-12, n: 1e-9, 'µ': 1e-6, m: 1e-3, k: 1e3, M: 1e6, G: 1e9 };
function numbersIn(html) {
  const txt = html.replace(/<sup>(.*?)<\/sup>/g, '^$1').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
  const out = [];
  const re = /(-?\d[\d   ]*(?:,\d+)?)(?:·10\^?([⁻\-]?[⁰¹²³⁴⁵⁶⁷⁸⁹\d]+))?\s*([pnµmkMG])?(?=[A-Za-zΩ°%]|\s|$|\)|,|\.)/g;
  const sup = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };
  let m;
  while ((m = re.exec(txt))) {
    let v = parseFloat(m[1].replace(/[   ]/g, '').replace(',', '.'));
    if (m[2]) { const e = m[2].replace(/[⁰-⁹¹²³]/g, c => sup[c]).replace('⁻', '-'); v *= Math.pow(10, parseInt(e, 10)); }
    out.push(v); if (m[3]) out.push(v * PRE[m[3]]);
  }
  return out;
}
let problems = 0, total = 0;
const report = [];
function checkGens(id, gens) {
  for (const g of gens) {
    const issues = new Set();
    for (let k = 0; k < 300; k++) {
      let r;
      try { r = g.gen(); } catch (e) { issues.add('kaster: ' + e.message); break; }
      total++;
      const text = (r.q || '') + (r.solution || '');
      if (/NaN|undefined|Infinity/.test(text)) issues.add('NaN/undefined i tekst: ' + text.replace(/<[^>]+>/g,' ').slice(0,300));
      const nums = numbersIn(r.solution || '');
      for (const a of r.ask) {
        if (!isFinite(a.value)) { issues.add(`ikke-endelig fasit for ${a.label}`); continue; }
        const tol = Math.max(a.tol != null ? a.tol : 0.02, 0.006);
        const hit = nums.some(n => Math.abs(n - a.value) <= tol * Math.max(Math.abs(a.value), 1e-12) || Math.abs(Math.abs(n) - Math.abs(a.value)) <= tol * Math.abs(a.value));
        if (!hit) issues.add(`fasit for "${a.label.replace(/<[^>]+>/g, '')}" (${a.value.toPrecision(4)}) finnes ikke i løsningen`);
      }
    }
    if (issues.size) { problems++; report.push(`${id}/${g.id}: ` + [...issues].join('; ')); }
  }
}
for (let i = 1; i <= 12; i++) {
  const id = 'kap' + i; current = {};
  try { caught[id].render(fake(), { id }); } catch (e) { report.push(`${id}: render feilet: ${e.message}`); problems++; continue; }
  const gens = current.gens || [];
  checkGens(id, gens);
  report.push(`${id}: ${gens.length} oppgavetyper sjekket`);
}
checkGens('utfordring', EV.challenges);
report.push(`utfordring: ${EV.challenges.length} utfordringer sjekket`);
console.log(report.join('\n'));
console.log(`\n${total} oppgaver generert, ${problems} oppgavetyper med avvik`);
process.exit(problems ? 1 : 0);
