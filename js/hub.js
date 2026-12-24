/* Huben: tilleggene i Kontrollpanelet (index.html)
   - «Dagens plan»: frister, regninger, vaner, repetisjon og rotasjon samlet
   - «Studier»: fremgang fra Studieappen (øvingskort, automasjon, PLS, studietid) og nedtellinger
   - Fører studietiden fra Studieappen automatisk inn i vanen «Studier»
   Leser Studieappens data fra skylagringen (navnerommet «studie»), skriver bare i Kontrollpanelets eget. */
(function () {
  'use strict';
  const S = window.Sky; if (!S) return;
  const db = S.db, $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, '0');
  const iso = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const isoAdd = (s, n) => { const [y, m, d] = s.split('-').map(Number); const x = new Date(y, m - 1, d + n); return iso(x); };
  const dager = (a, b) => { const p = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; }; return p(b) - p(a); };
  const nf = n => Math.round(n).toLocaleString('nb-NO');
  const fmtD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short' }); };
  function h(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) { if (v == null || v === false) continue; if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v); }
    kids.flat().forEach(k => { if (k != null && k !== false) n.append(k instanceof Node ? k : String(k)); });
    return n;
  }

  /* ---------- Data ---------- */
  const P = { frister: [], regninger: [], vaner: [], logg: {}, inst: null, nedtelling: [] };
  let studie = S.les('studie');
  const ev = (k, f) => { const r = studie['data/users/meg/ev.' + k]; if (!r || !r.d || r.d.v == null) return f; try { return JSON.parse(r.d.v); } catch (e) { return f; } };
  const prog = () => { const r = studie['data/users/meg/progress']; return (r && r.d && r.d.items) ? r.d : { items: {}, streak: {} }; };
  const studietid = () => ev('studietid', {});
  const studyHabit = () => P.vaner.find(v => v.id === 'studier') || P.vaner.find(v => /studi/i.test(v.navn || '') && v.enhet === 'min');

  const liste = (navn, mål) => db.collection(navn).onSnapshot(s => { mål(s.docs.map(d => Object.assign({ id: d.id }, d.data()))); tegn(); });
  liste('frister', x => { P.frister = x; });
  liste('regninger', x => { P.regninger = x; });
  liste('vaner', x => { P.vaner = x; autoStudietid(); });
  liste('nedtelling', x => { P.nedtelling = x; });
  db.collection('logg').onSnapshot(s => { const o = {}; s.docs.forEach(d => { o[d.id] = d.data(); }); P.logg = o; tegn(); });
  db.doc('innstillinger/main').onSnapshot(s => { P.inst = s.exists ? s.data() : null; tegn(); });

  /* ---------- Studietid → vanen «Studier» ---------- */
  let auto = false;
  async function autoStudietid() {
    const hv = studyHabit(); if (!hv || auto) return;
    auto = true;
    try {
      const st = studietid(), idag = iso();
      for (let i = 0; i < 14; i++) {
        const d = isoAdd(idag, -i), min = Math.round(st[d] || 0);
        if (!min) continue;
        const ref = db.collection('logg').doc(d), snap = await ref.get();
        const cur = snap.exists ? snap.data() : { dato: d, verdier: {} };
        const v = Object.assign({}, cur.verdier || {});
        if ((+v[hv.id] || 0) >= min) continue;
        v[hv.id] = min;
        await ref.set(Object.assign({}, cur, { dato: d, verdier: v }));
      }
    } finally { auto = false; }
  }

  /* ---------- Dagens plan ---------- */
  function rotasjon() {
    const s = S.rotasjon(P.inst); if (!s) return null;
    const on = s.on, off = s.off, n = ((dager(s.start, iso()) % (on + off)) + on + off) % (on + off);
    return n < on ? { jobb: true, dag: n + 1, av: on, igjen: on - n } : { jobb: false, dag: n - on + 1, av: off, igjen: on + off - n };
  }
  function vanerIdag() {
    const dagens = P.vaner.filter(v => (v.periode || 'dag') === 'dag');
    const logg = (P.logg[iso()] || {}).verdier || {};
    return dagens.map(v => {
      const x = +logg[v.id] || 0, mål = +v.mal || 1;
      const ok = v.type === 'ja' ? x > 0 : v.retning === 'maks' ? x <= mål : x >= mål;
      return { v, x, mål, ok };
    });
  }
  function tegnPlan() {
    const box = $('hubPlan'); if (!box) return;
    const idag = iso(), rader = [];
    const r = rotasjon();
    if (r) rader.push({ ikon: r.jobb ? '⚙' : '☀', tekst: r.jobb ? `På jobb – dag ${r.dag} av ${r.av}` : `Fri – dag ${r.dag} av ${r.av}`, sub: r.jobb ? `${r.igjen} dager igjen av turen` : `${r.igjen} dager til neste tur`, lenke: 'rotasjon.html' });
    P.frister.filter(f => !f.ferdig && f.dato && dager(idag, f.dato) <= 3).sort((a, b) => (a.dato < b.dato ? -1 : 1)).slice(0, 5).forEach(f => {
      const n = dager(idag, f.dato);
      rader.push({ ikon: n < 0 ? '⚠' : '⏰', viktig: n <= 0, tekst: f.tittel, sub: n < 0 ? `Gikk ut ${fmtD(f.dato)}` : n === 0 ? 'Frist i dag' : n === 1 ? 'Frist i morgen' : `Frist ${fmtD(f.dato)}` });
    });
    const mnd = idag.slice(0, 7), dag = +idag.slice(8);
    P.regninger.filter(b => !(Array.isArray(b.betalt) && b.betalt.includes(mnd)) && +b.dag - dag <= 3).sort((a, b) => a.dag - b.dag).forEach(b => {
      rader.push({ ikon: '💳', viktig: +b.dag <= dag, tekst: `${b.navn} – ${nf(+b.belop || 0)} kr`, sub: +b.dag < dag ? `Forfalt den ${b.dag}.` : +b.dag === dag ? 'Forfaller i dag' : `Forfaller den ${b.dag}.` });
    });
    const p = prog(), nå = Date.now();
    const forfalt = Object.values(p.items).filter(x => x.due <= nå).length;
    rader.push({ ikon: '🃏', tekst: forfalt ? `${forfalt} repetisjonskort venter` : 'Dagens repetisjon', sub: forfalt ? 'Ta dem før de hoper seg opp' : 'Ingen forfalt – ta noen nye kort', lenke: 'studie.html#/fagskole/dagens' });
    const st = Math.round(studietid()[idag] || 0), hv = studyHabit();
    vanerIdag().filter(x => !x.ok).forEach(x => {
      rader.push({ ikon: '○', tekst: x.v.navn, sub: x.v.type === 'ja' ? 'Ikke gjort i dag' : `${nf(x.x)} av ${nf(x.mål)} ${x.v.enhet || ''}`.trim() + (hv && x.v.id === hv.id ? ' (føres automatisk fra Studier)' : ''), lenke: '#vaner' });
    });
    const ferdige = vanerIdag().filter(x => x.ok).length;
    box.replaceChildren(
      h('div', { class: 'phead' }, h('h2', { id: 'hPlan' }, 'Dagens plan'), h('span', { class: 'chip num' }, st ? `Studert ${st} min i dag` : `${ferdige} vaner fullført`)),
      h('div', { class: 'hub-plan' }, rader.map(x => {
        const inn = [h('span', { class: 'hub-ik', 'aria-hidden': 'true' }, x.ikon), h('span', { class: 'hub-tx' }, h('b', null, x.tekst), h('small', null, x.sub))];
        return x.lenke ? h('a', { class: 'hub-r' + (x.viktig ? ' hot' : ''), href: x.lenke }, inn) : h('div', { class: 'hub-r' + (x.viktig ? ' hot' : '') }, inn);
      }))
    );
  }

  /* ---------- Studier ---------- */
  const FAG = [['el', 'Elektro'], ['au', 'Automasjon'], ['ma', 'Matte'], ['fy', 'Fysikk']];
  function bar(andel) { return h('span', { class: 'hub-bar' }, h('i', { style: `width:${Math.round(100 * Math.min(1, andel))}%` })); }
  function tegnStudier() {
    const box = $('hubStudier'); if (!box) return;
    const p = prog(), it = Object.entries(p.items), nå = Date.now(), idag = iso();
    const st = studietid(), uke = [...Array(7)].reduce((a, _, i) => a + (st[isoAdd(idag, -i)] || 0), 0);
    const aut = ev('autOppdrag', {}), autN = Object.keys(aut).length, autStj = Object.values(aut).reduce((a, x) => a + (x.stjerner || 0), 0);
    const pls = Object.keys(ev('plsDone', {})).length;
    const rek = p.streak && (p.streak.last === idag || p.streak.last === isoAdd(idag, -1)) ? p.streak.count : 0;
    const fag = FAG.map(([k, navn]) => {
      const mine = it.filter(([id]) => id.startsWith(k + '.'));
      const m = mine.length ? mine.reduce((a, [, r]) => a + Math.min(r.b || 0, 4) / 4, 0) / mine.length : 0;
      return { navn, n: mine.length, m };
    }).filter(f => f.n);
    const tall = (v, t) => h('div', { class: 'hub-k' }, h('b', { class: 'num' }, v), h('small', null, t));
    const ned = P.nedtelling.filter(x => x.dato && dager(idag, x.dato) >= 0).sort((a, b) => (a.dato < b.dato ? -1 : 1));
    const nyNavn = h('input', { type: 'text', placeholder: 'F.eks. Eksamen elektro', maxlength: '60', 'aria-label': 'Hva teller vi ned til?', required: true });
    const nyDato = h('input', { type: 'date', 'aria-label': 'Dato', required: true });
    box.replaceChildren(...[
      h('div', { class: 'hub-kpi' },
        tall(nf(Object.values(p.items).filter(x => x.due <= nå).length), 'kort å repetere'),
        tall(Math.round(st[idag] || 0) + ' min', 'studert i dag'),
        tall(Math.round(uke) + ' min', 'siste 7 dager'),
        tall(rek ? rek + ' 🔥' : '–', 'dager på rad')),
      fag.length ? h('div', { class: 'hub-fag' }, fag.map(f => h('div', { class: 'hub-f' }, h('span', null, f.navn), bar(f.m), h('small', { class: 'num' }, `${Math.round(100 * f.m)} % · ${f.n} kort`)))) : null,
      h('div', { class: 'sinfo' },
        h('div', { class: 'r' }, h('span', null, 'Automasjonsoppdrag'), h('b', null, `${autN} av 52 · ${autStj} ★`)),
        h('div', { class: 'r' }, h('span', null, 'PLS-anlegg løst'), h('b', null, String(pls)))),
      h('div', { class: 'hub-ned' }, ned.map(x => {
        const n = dager(idag, x.dato);
        return h('div', { class: 'hub-nr' }, h('b', { class: 'num' }, n === 0 ? 'I dag' : n + ' d'), h('span', null, x.navn, h('small', null, ' · ' + fmtD(x.dato))),
          h('button', { type: 'button', class: 'hub-x', 'aria-label': 'Fjern ' + x.navn, onclick: () => db.collection('nedtelling').doc(x.id).delete() }, '×'));
      })),
      h('form', { class: 'hub-add', onsubmit: e => { e.preventDefault(); if (!nyNavn.value.trim() || !nyDato.value) return; db.collection('nedtelling').add({ navn: nyNavn.value.trim(), dato: nyDato.value }); } },
        nyNavn, nyDato, h('button', { class: 'btn small', type: 'submit' }, 'Legg til nedtelling'))
    ].filter(Boolean));
  }

  /* ---------- Alt på ett sted: de samme gruppene som i menyen ---------- */
  function tegnGrupper() {
    const box = $('hubGrupper'); if (!box) return;
    const ut = href => (/^https:/.test(href) ? { target: '_blank', rel: 'noopener' } : {});
    box.replaceChildren(...S.grupper.map(g => h('div', { class: 'panel hub-g' },
      h('div', null, h('h3', null, h('a', { href: g.sider[0][0] }, g.navn)), h('p', null, g.om)),
      h('div', { class: 'hub-gl' }, g.sider.map(([href, navn]) => h('a', Object.assign({ class: 'btn small', href }, ut(href)), navn + (/^https:/.test(href) ? ' ↗' : '')))))));
  }

  let ventende = false;
  function tegn() { if (ventende) return; ventende = true; requestAnimationFrame(() => { ventende = false; tegnPlan(); tegnStudier(); }); }

  async function hentStudie() {
    [studie] = await Promise.all([S.hentNs('studie'), S.hentNs('rotasjon')]);
    window.dispatchEvent(new Event('hub:rotasjon'));
    tegn(); autoStudietid();
  }
  tegnGrupper(); tegn(); hentStudie();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') hentStudie(); });
  setInterval(() => { if (document.visibilityState === 'visible') tegn(); }, 60000);
})();
