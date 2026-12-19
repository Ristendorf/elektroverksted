/* Automasjon – oppdragsmotor: lagring, poeng, grader, prestasjoner og visning av stegene.
   All fremgang lagres lokalt i nettleseren (EV.store, nøkler som starter med «aut»). */
(function (EV) {
  'use strict';
  const A = EV.AUT, el = EV.el, sv = EV.svg, S = A.sim;

  /* =====================================================================
     Lagring
     ===================================================================== */
  const st = {
    get: (k, d) => EV.store.get(k, d),
    set: (k, v) => EV.store.set(k, v)
  };
  function iDag() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function loggDag() {
    const dager = st.get('autDager', []);
    const d = iDag();
    if (dager[dager.length - 1] !== d) { dager.push(d); st.set('autDager', dager.slice(-400)); }
  }
  function rekke() {
    const dager = st.get('autDager', []);
    if (!dager.length) return 0;
    let n = 1;
    for (let i = dager.length - 1; i > 0; i--) {
      const a = new Date(dager[i]), b = new Date(dager[i - 1]);
      if (Math.round((a - b) / 864e5) === 1) n++; else break;
    }
    const sist = new Date(dager[dager.length - 1]), naa = new Date(iDag());
    return Math.round((naa - sist) / 864e5) <= 1 ? n : 0;
  }

  /* =====================================================================
     Poeng, stjerner og grader
     ===================================================================== */
  const P = { mc: 10, flere: 15, tall: 20, rekke: 15, par: 15, koble: 25, sloyfe: 40, pls: 40, tekst: 10, protokoll: 20 };
  const poengFor = s => P[s.type] || 10;
  const maksOppdrag = op => op.steg.reduce((a, s) => a + poengFor(s), 0);
  const alleOppdrag = () => A.omrader.flatMap(o => o.oppdrag.map(op => ({ omr: o, op })));
  const finnOppdrag = id => alleOppdrag().find(x => x.op.id === id);
  const stjerner = frac => frac >= 0.9 ? 3 : frac >= 0.6 ? 2 : 1;

  function resultat(id) { return st.get('autOppdrag', {})[id] || null; }
  function lagreResultat(op, poeng) {
    const all = st.get('autOppdrag', {});
    const maks = maksOppdrag(op), gml = all[op.id] || { poeng: 0, stjerner: 0, forsok: 0 };
    const s = stjerner(poeng / maks);
    all[op.id] = { poeng: Math.max(gml.poeng, poeng), maks, stjerner: Math.max(gml.stjerner, s), forsok: gml.forsok + 1, dato: iDag(), sist: poeng };
    st.set('autOppdrag', all);
    loggDag();
    return all[op.id];
  }
  function omradeFremgang(o) {
    const res = st.get('autOppdrag', {});
    const ferdig = o.oppdrag.filter(op => res[op.id]).length;
    const stj = o.oppdrag.reduce((a, op) => a + (res[op.id] ? res[op.id].stjerner : 0), 0);
    return { ferdig, total: o.oppdrag.length, andel: ferdig / o.oppdrag.length, stjerner: stj, maksStjerner: o.oppdrag.length * 3 };
  }
  function fremgangKart() { const m = {}; A.omrader.forEach(o => { m[o.id] = omradeFremgang(o).andel; }); return m; }

  function fagprovePoeng() {
    const fp = st.get('autFagprove', {});
    let p = 0;
    for (const c of A.fagproveCaser || []) {
      const s = fp[c.id] || {};
      for (const fa of c.faser) fa.steg.forEach((stp, i) => { const r = (s.steg || {})[fa.id + ':' + i]; if (r != null) p += Math.round(poengFor(stp) * r); });
    }
    return p;
  }
  function fagproveMaks() { return (A.fagproveCaser || []).reduce((a, c) => a + c.faser.reduce((b, fa) => b + fa.steg.reduce((x, s) => x + poengFor(s), 0), 0), 0); }
  function eksamenPoeng() {
    const best = st.get('autEksamenBest', {});
    return Object.keys(A.EKSAMEN).reduce((a, k) => a + Math.round(2 * (best[k] || 0)), 0);
  }
  function totalPoeng() {
    const res = st.get('autOppdrag', {});
    return Object.values(res).reduce((a, r) => a + (r.poeng || 0), 0) + fagprovePoeng() + eksamenPoeng();
  }
  function maksPoeng() { return alleOppdrag().reduce((a, x) => a + maksOppdrag(x.op), 0) + fagproveMaks() + 200 * Object.keys(A.EKSAMEN).length; }

  const GRADER = [['Nybegynner', 0], ['Lærling', 0.04], ['Erfaren lærling', 0.2], ['Fagprøvekandidat', 0.45], ['Automatiker', 0.7], ['Spesialist', 0.9]];
  function grader() { const M = maksPoeng(); return GRADER.map(([navn, f]) => ({ navn, min: Math.round(f * M / 50) * 50 })); }
  function grad(p) {
    const g = grader();
    let i = 0;
    while (i + 1 < g.length && p >= g[i + 1].min) i++;
    return { navn: g[i].navn, nr: i, min: g[i].min, neste: g[i + 1] || null };
  }

  /* =====================================================================
     Kompetansemål: hvilke oppdrag dekker målet, og hvor langt har du kommet
     ===================================================================== */
  function dekker(kode) { return alleOppdrag().filter(x => x.op.maal.includes(kode)); }
  function maalStatus(kode) {
    const res = st.get('autOppdrag', {}), d = dekker(kode);
    const ferdig = d.filter(x => res[x.op.id]);
    const stj = ferdig.reduce((a, x) => a + res[x.op.id].stjerner, 0);
    return { oppdrag: d, ferdig: ferdig.length, total: d.length, andel: d.length ? ferdig.length / d.length : 0, snittStjerner: ferdig.length ? stj / ferdig.length : 0, egen: st.get('autMaal', {})[kode] || 0 };
  }

  /* =====================================================================
     Prestasjoner
     ===================================================================== */
  const PREST = [
    { id: 'forste', navn: 'Første jobb', om: 'Fullfør ditt første oppdrag.', ok: () => Object.keys(st.get('autOppdrag', {})).length >= 1 },
    { id: 'sikker', navn: 'Sikkerhet først', om: 'Fullfør alle oppdragene i «Sikkerhet først».', ok: () => { const o = A.omrader.find(x => x.id === 'sikkerhet'); return o && omradeFremgang(o).andel >= 1; } },
    { id: 'tuner', navn: 'Sløyfetuner', om: 'Få en sløyfe til å bestå kravene på første oppstart.', ok: () => !!st.get('autFlagg', {}).tuner },
    { id: 'pls', navn: 'Programmerer', om: 'Løs et oppdrag med PLS-programmering.', ok: () => !!st.get('autFlagg', {}).pls },
    { id: 'feilfri', navn: 'Feilfri', om: 'Fullfør et oppdrag med alle poengene.', ok: () => Object.values(st.get('autOppdrag', {})).some(r => r.poeng >= r.maks) },
    { id: 'tre10', navn: 'Stjernemontør', om: 'Få tre stjerner på ti oppdrag.', ok: () => Object.values(st.get('autOppdrag', {})).filter(r => r.stjerner >= 3).length >= 10 },
    { id: 'omrade3', navn: 'Byggeleder', om: 'Gjør ferdig tre områder.', ok: () => A.omrader.filter(o => omradeFremgang(o).andel >= 1).length >= 3 },
    { id: 'halv', navn: 'Halvveis', om: 'Fullfør halvparten av oppdragene.', ok: () => Object.keys(st.get('autOppdrag', {})).length >= Math.ceil(alleOppdrag().length / 2) },
    { id: 'alle', navn: 'Ferdig anlegg', om: 'Fullfør alle oppdragene.', ok: () => alleOppdrag().every(x => resultat(x.op.id)) },
    { id: 'maal', navn: 'Hele læreplanen', om: 'Fullfør minst ett oppdrag for hvert kompetansemål.', ok: () => Object.keys(A.MAAL).every(k => maalStatus(k).ferdig > 0) },
    { id: 'eksamen', navn: 'Eksamensklar', om: 'Få minst 70 % på en øvingseksamen.', ok: () => Object.values(st.get('autEksamenBest', {})).some(v => v >= 70) },
    { id: 'fagprove', navn: 'Prøvekandidat', om: 'Gjennomfør alle fire fasene i en fagprøvecase.', ok: () => (A.fagproveCaser || []).some(c => fagproveFaserFerdig(c) === 4) },
    { id: 'rekke3', navn: 'Tre på rad', om: 'Øv tre dager på rad.', ok: () => rekke() >= 3 }
  ];
  function fagproveFaserFerdig(c) {
    const s = (st.get('autFagprove', {})[c.id] || {}).steg || {};
    return c.faser.filter(fa => fa.steg.every((_, i) => s[fa.id + ':' + i] != null)).length;
  }
  /** Sjekker prestasjonene og returnerer de som er nye */
  function sjekkPrestasjoner() {
    const har = st.get('autPrest', {}), nye = [];
    for (const p of PREST) if (!har[p.id] && p.ok()) { har[p.id] = iDag(); nye.push(p); }
    if (nye.length) st.set('autPrest', har);
    return nye;
  }
  function flagg(k) { const f = st.get('autFlagg', {}); f[k] = true; st.set('autFlagg', f); }

  /* =====================================================================
     Hjelpere for visning
     ===================================================================== */
  function stokk(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function lesTall(s, enhet) {
    s = String(s == null ? '' : s).trim();
    if (enhet && s.endsWith(enhet)) s = s.slice(0, -enhet.length);
    s = s.replace(/[\s\u00a0\u202f]/g, '').replace(/−/g, '-').replace(',', '.');
    const m = s.match(/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i);
    return m ? parseFloat(m[0]) : NaN;
  }
  function fmt(v, sig) {
    if (!isFinite(v)) return '–';
    const x = Number(Number(v).toPrecision(sig || 4));
    return String(x).replace('.', ',');
  }
  function stjerneEl(n, maks) {
    maks = maks || 3;
    const s = el('span', { class: 'aut-stars', 'aria-label': n + ' av ' + maks + ' stjerner', title: n + ' av ' + maks + ' stjerner' });
    for (let i = 0; i < maks; i++) s.appendChild(el('span', { class: i < n ? 'on' : '', text: '★', 'aria-hidden': 'true' }));
    return s;
  }
  function pill(text, cls) { return el('span', { class: 'aut-pill' + (cls ? ' ' + cls : ''), text }); }
  function maalPill(kode) {
    const m = A.MAAL[kode];
    return el('a', { class: 'aut-pill maal', href: '#/automasjon/maal/' + kode, title: m ? m.eksamen + ' · ' + m.fag + ': ' + m.tekst : kode, text: kode });
  }
  function meter(andel, cls) { return el('div', { class: 'aut-meter' + (cls ? ' ' + cls : ''), role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(andel * 100) }, [el('span', { style: { width: Math.round(andel * 100) + '%' } })]); }

  /** Felles rammeverk for et steg: tilbakemelding, forsøk og avslutning */
  function ramme(box, opt, done) {
    const fb = el('div', { class: 'aut-fb', 'aria-live': 'polite' });
    const ctl = el('div', { class: 'aut-ctl' });
    let over = false;
    const c = {
      fb, ctl,
      maks: opt.enForsok ? 1 : 2,
      forsok: 0,
      melding(html, kind) { fb.className = 'aut-fb show ' + (kind || ''); fb.innerHTML = html; },
      ferdig(score, forkl, ekstra) {
        if (over) return; over = true;
        const ok = score >= 0.999, half = score > 0 && !ok;
        let html = '<b>' + (ok ? 'Riktig!' : half ? 'Riktig på andre forsøk.' : 'Ikke riktig denne gangen.') + '</b>';
        if (ekstra) html += ekstra;
        if (forkl) html += '<p>' + forkl + '</p>';
        c.melding(html, ok ? 'ok' : half ? 'half' : 'bad');
        EV.clear(ctl);
        box.classList.add('ferdig');
        done(score);
      },
      get over() { return over; },
      /** Kalles ved feil svar: gir nytt forsøk eller avslutter */
      feil(hint, visFasit, forkl) {
        c.forsok++;
        if (c.forsok >= c.maks) { if (visFasit) visFasit(); c.ferdig(0, forkl); return true; }
        c.melding('<b>Ikke helt.</b> ' + (hint || 'Prøv én gang til.'), 'bad');
        return false;
      },
      riktig(forkl, ekstra) { c.ferdig(c.forsok === 0 ? 1 : 0.5, forkl, ekstra); }
    };
    return c;
  }
  function sjekkKnapp(c, fn, tekst) {
    const b = el('button', { class: 'btn', type: 'button', onclick: fn }, tekst || 'Sjekk svaret');
    c.ctl.appendChild(b);
    return b;
  }
  function q(html) { return el('div', { class: 'aut-q', html }); }

  /* =====================================================================
     Stegtypene
     ===================================================================== */
  const R = {};

  R.mc = (box, s, done, opt) => {
    const d = s.gen ? s.gen() : { q: s.q, opts: s.opts, fasit: 0, forkl: s.forkl };
    const fa = d.fasit == null ? 0 : d.fasit;
    const c = ramme(box, opt, done);
    box.appendChild(q(d.q));
    const list = el('div', { class: 'aut-opts' });
    const btns = {};
    stokk(d.opts.map((_, i) => i)).forEach((i, n) => {
      const b = el('button', { class: 'aut-opt', type: 'button' }, [el('span', { class: 'aut-key', text: 'ABCDEFG'[n] }), el('span', { html: d.opts[i] })]);
      b.addEventListener('click', () => {
        if (c.over || b.disabled) return;
        if (i === fa) { b.classList.add('ok'); Object.values(btns).forEach(x => { x.disabled = true; }); c.riktig(d.forkl); }
        else { b.classList.add('bad'); b.disabled = true; c.feil('Prøv én gang til.', () => { btns[fa].classList.add('ok'); Object.values(btns).forEach(x => { x.disabled = true; }); }, d.forkl); }
      });
      btns[i] = b; list.appendChild(b);
    });
    box.append(list, c.fb, c.ctl);
  };

  R.flere = (box, s, done, opt) => {
    const c = ramme(box, opt, done);
    box.appendChild(q(s.q + ' <span class="aut-hint">Velg alle som stemmer.</span>'));
    const list = el('div', { class: 'aut-opts' }), boxes = {};
    stokk(s.opts.map((_, i) => i)).forEach(i => {
      const cb = el('input', { type: 'checkbox' });
      boxes[i] = cb;
      list.appendChild(el('label', { class: 'aut-opt check' }, [cb, el('span', { html: s.opts[i] })]));
    });
    const fasit = new Set(s.fasit);
    const vis = () => { Object.entries(boxes).forEach(([i, cb]) => { cb.disabled = true; cb.parentNode.classList.add(fasit.has(+i) ? 'ok' : (cb.checked ? 'bad' : 'nøytral')); }); };
    sjekkKnapp(c, () => {
      const valgt = Object.keys(boxes).filter(i => boxes[i].checked).map(Number);
      const ok = valgt.length === fasit.size && valgt.every(i => fasit.has(i));
      if (ok) { vis(); c.riktig(s.forkl); }
      else {
        const mangler = [...fasit].filter(i => !boxes[i].checked).length, forMye = valgt.filter(i => !fasit.has(i)).length;
        c.feil((mangler ? 'Du mangler ' + mangler + '. ' : '') + (forMye ? forMye + ' av dem du valgte, stemmer ikke. ' : '') + 'Prøv én gang til.', vis, s.forkl);
      }
    });
    box.append(list, c.fb, c.ctl);
  };

  R.tall = (box, s, done, opt) => {
    const d = s.gen();
    const c = ramme(box, opt, done);
    box.appendChild(q(d.q));
    const inp = el('input', { type: 'text', inputmode: 'decimal', class: 'aut-input', 'aria-label': 'Svar', autocomplete: 'off' });
    const row = el('div', { class: 'aut-tallrad' }, [inp, d.enhet ? el('span', { class: 'aut-enhet', text: d.enhet }) : null]);
    const losning = () => '<ol class="aut-losning">' + d.steg.map(x => '<li>' + x + '</li>').join('') + '</ol>';
    const sjekk = () => {
      const v = lesTall(inp.value, d.enhet);
      if (!isFinite(v)) { c.melding('Skriv et tall, for eksempel 12,5.', 'bad'); return; }
      const tol = d.tol == null ? 0.01 : d.tol;
      const ok = tol === 0 ? Math.abs(v - d.svar) < 1e-9 : (d.svar === 0 ? Math.abs(v) < 1e-6 : Math.abs(v - d.svar) <= Math.abs(d.svar) * Math.max(tol, 0.005) + 1e-12);
      if (ok) { inp.disabled = true; c.riktig(null, losning()); }
      else if (c.feil(v && Math.abs(v / d.svar - 1) > 0.5 && Math.abs(v / d.svar - 1000) < 1 ? 'Sjekk enheten (tusen for mye?).' : 'Sjekk utregningen og prøv igjen.')) {
        inp.disabled = true;
        c.melding('<b>Fasit: ' + fmt(d.svar, 4) + (d.enhet ? ' ' + d.enhet : '') + '</b>' + losning(), 'bad');
      }
    };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') sjekk(); });
    sjekkKnapp(c, sjekk);
    c.ctl.appendChild(el('button', { class: 'btn ghost', type: 'button', onclick: () => { if (c.over) return; c.forsok = c.maks - 1; inp.disabled = true; c.feil(); c.melding('<b>Fasit: ' + fmt(d.svar, 4) + (d.enhet ? ' ' + d.enhet : '') + '</b>' + losning(), 'bad'); } }, 'Vis løsningen'));
    box.append(row, c.fb, c.ctl);
    setTimeout(() => { if (opt.fokus !== false) inp.focus({ preventScroll: true }); }, 0);
  };

  R.rekke = (box, s, done, opt) => {
    const c = ramme(box, opt, done);
    box.appendChild(q(s.q + ' <span class="aut-hint">Flytt med pilene.</span>'));
    let order = stokk(s.items.map((_, i) => i));
    let guard = 0;
    while (order.every((v, i) => v === i) && guard++ < 10) order = stokk(order);
    const list = el('ol', { class: 'aut-rekke' });
    const tegn = (vis) => {
      EV.clear(list);
      order.forEach((i, pos) => {
        const li = el('li', { class: vis ? (i === pos ? 'ok' : 'bad') : '' }, [
          el('span', { class: 'aut-rekke-nr', text: String(pos + 1) }),
          el('span', { class: 'aut-rekke-t', html: s.items[i] }),
          el('span', { class: 'aut-rekke-btn' }, [
            el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Flytt opp', disabled: pos === 0 || c.over ? true : null, onclick: () => { [order[pos - 1], order[pos]] = [order[pos], order[pos - 1]]; tegn(); } }, '↑'),
            el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Flytt ned', disabled: pos === order.length - 1 || c.over ? true : null, onclick: () => { [order[pos + 1], order[pos]] = [order[pos], order[pos + 1]]; tegn(); } }, '↓')
          ])
        ]);
        list.appendChild(li);
      });
    };
    tegn();
    sjekkKnapp(c, () => {
      const riktige = order.filter((v, i) => v === i).length;
      if (riktige === order.length) { c.riktig(s.forkl); tegn(true); }
      else if (c.feil(riktige + ' av ' + order.length + ' står riktig. Prøv én gang til.', () => { order = s.items.map((_, i) => i); }, s.forkl)) tegn(true);
    });
    box.append(list, c.fb, c.ctl);
  };

  R.par = (box, s, done, opt) => {
    const c = ramme(box, opt, done);
    box.appendChild(q(s.q));
    const hoyre = stokk([...new Set(s.par.map(p => p[1]))]);
    const rows = stokk(s.par.map((_, i) => i)).map(i => {
      const sel = el('select', { class: 'aut-select', 'aria-label': s.par[i][0] }, [el('option', { value: '', text: 'Velg …' }), ...hoyre.map(h => el('option', { value: h, text: h }))]);
      return { i, sel, row: el('div', { class: 'aut-par' }, [el('span', { class: 'aut-par-l', html: s.par[i][0] }), el('span', { class: 'aut-par-pil', text: '→' }), sel]) };
    });
    const tab = el('div', { class: 'aut-partab' }, rows.map(r => r.row));
    const vis = () => rows.forEach(r => { const ok = r.sel.value === s.par[r.i][1]; r.row.classList.add(ok ? 'ok' : 'bad'); if (!ok) r.row.appendChild(el('span', { class: 'aut-par-fasit', text: s.par[r.i][1] })); r.sel.disabled = true; });
    sjekkKnapp(c, () => {
      if (rows.some(r => !r.sel.value)) { c.melding('Velg et svar på alle linjene.', 'bad'); return; }
      const ant = rows.filter(r => r.sel.value === s.par[r.i][1]).length;
      if (ant === rows.length) { rows.forEach(r => { r.row.classList.add('ok'); r.sel.disabled = true; }); c.riktig(s.forkl); }
      else c.feil(ant + ' av ' + rows.length + ' er riktige. Prøv én gang til.', vis, s.forkl);
    });
    box.append(tab, c.fb, c.ctl);
  };

  R.koble = (box, s, done, opt) => {
    const c = ramme(box, opt, done);
    box.appendChild(q(s.q));
    const svg = sv('svg', { viewBox: '0 0 100 90', class: 'aut-koble', role: 'img', 'aria-label': 'P&ID. Trykk på to instrumenter for å koble dem.' });
    const lines = sv('g'), nodes = sv('g');
    svg.append(lines, nodes);
    const kob = new Set(); let valgt = null;
    const key = (a, b) => [a, b].sort().join('|');
    const pos = id => s.noder.find(n => n.id === id);
    const tegnLinjer = (vis) => {
      EV.clear(lines);
      const fasit = new Set(s.fasit.map(([a, b]) => key(a, b)));
      const alle = new Set([...kob, ...(vis ? fasit : [])]);
      for (const k of alle) {
        const [a, b] = k.split('|').map(pos);
        const cls = vis ? (fasit.has(k) && kob.has(k) ? 'ok' : fasit.has(k) ? 'mangler' : 'bad') : '';
        lines.appendChild(sv('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'aut-sig ' + cls }));
      }
    };
    s.noder.forEach(n => {
      const g = sv('g', { class: 'aut-node', tabindex: 0, role: 'button', 'aria-label': n.navn });
      const r = n.navn.length > 6 ? 9.5 : 8;
      g.appendChild(sv('circle', { cx: n.x, cy: n.y, r }));
      g.appendChild(sv('line', { x1: n.x - r, y1: n.y, x2: n.x + r, y2: n.y, class: 'aut-node-mid' }));
      const [l1, l2] = n.navn.split('-');
      g.appendChild(sv('text', { x: n.x, y: n.y - 1.6, 'text-anchor': 'middle', text: l1 }));
      g.appendChild(sv('text', { x: n.x, y: n.y + 4.6, 'text-anchor': 'middle', text: l2 || '' }));
      const klikk = () => {
        if (c.over) return;
        if (!valgt) { valgt = n.id; g.classList.add('sel'); return; }
        if (valgt === n.id) { valgt = null; g.classList.remove('sel'); return; }
        const k = key(valgt, n.id);
        if (kob.has(k)) kob.delete(k); else kob.add(k);
        valgt = null; nodes.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
        tegnLinjer();
      };
      g.addEventListener('click', klikk);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); klikk(); } });
      nodes.appendChild(g);
    });
    sjekkKnapp(c, () => {
      const fasit = new Set(s.fasit.map(([a, b]) => key(a, b)));
      const ok = kob.size === fasit.size && [...kob].every(k => fasit.has(k));
      if (ok) { tegnLinjer(true); c.riktig(s.forkl); }
      else if (c.feil('Noen koblinger mangler eller er feil. Trykk på en linje sine to endepunkter for å fjerne den.', null, s.forkl)) tegnLinjer(true);
    });
    c.ctl.appendChild(el('button', { class: 'btn ghost', type: 'button', onclick: () => { kob.clear(); tegnLinjer(); } }, 'Nullstill'));
    box.append(el('div', { class: 'aut-koble-wrap' }, svg), c.fb, c.ctl);
  };

  R.pls = (box, s, done, opt) => {
    const c = ramme(box, opt, done);
    const sc = EV.PLS && EV.PLS.scenarios.find(x => x.id === s.anlegg);
    box.appendChild(q(s.q));
    const status = el('p', { class: 'aut-plsstatus' });
    const oppdater = () => {
      const ok = !!EV.store.get('plsDone', {})[s.anlegg];
      status.innerHTML = ok ? '✓ Du har løst <b>' + (sc ? sc.title : s.anlegg) + '</b> i PLS-delen.' : 'Ikke løst ennå. Åpne anlegget, skriv programmet og kjør kravtestene til alle er grønne. Kom så tilbake hit.';
      return ok;
    };
    oppdater();
    box.append(el('div', { class: 'aut-plsbox' }, [
      el('div', {}, [pill('PLS · IEC 61131-3'), el('h4', { text: sc ? sc.title : s.anlegg }), sc && sc.level ? el('small', { text: 'Nivå: ' + sc.level }) : null]),
      el('a', { class: 'btn', href: '#/pls/' + s.anlegg, target: '_self' }, 'Åpne i PLS-delen ↗')
    ]), status, c.fb, c.ctl);
    sjekkKnapp(c, () => {
      if (oppdater()) { flagg('pls'); c.ferdig(1, 'Programmet består alle kravtestene.'); }
      else c.melding('PLS-anlegget er ikke løst ennå. Alle kravtestene må være grønne.', 'bad');
    }, 'Jeg har løst det – sjekk');
    c.ctl.appendChild(el('button', { class: 'btn ghost', type: 'button', onclick: () => c.ferdig(0, 'Du kan løse anlegget i PLS-delen senere og ta oppdraget på nytt for å få poengene.') }, 'Hopp over'));
  };

  R.tekst = (box, s, done, opt) => {
    const c = ramme(box, opt, done);
    box.appendChild(q(s.q));
    box.appendChild(el('ul', { class: 'aut-hjelp' }, s.hjelp.map(h => el('li', { text: h }))));
    const lagret = opt.tekstNokkel ? (st.get('autTekst', {})[opt.tekstNokkel] || '') : '';
    const ta = el('textarea', { class: 'aut-textarea', rows: 9, 'aria-label': 'Ditt svar' });
    ta.value = lagret;
    const teller = el('small', { class: 'aut-teller' });
    const tell = () => { const n = ta.value.trim().length; teller.textContent = n + ' tegn' + (n < s.min ? ' (minst ' + s.min + ')' : ' ✓'); };
    const lagre = () => { if (!opt.tekstNokkel) return; const t = st.get('autTekst', {}); t[opt.tekstNokkel] = ta.value; st.set('autTekst', t); };
    ta.addEventListener('input', () => { tell(); lagre(); });
    tell();
    box.append(ta, teller, c.fb, c.ctl);
    sjekkKnapp(c, () => {
      if (ta.value.trim().length < s.min) { c.melding('Skriv litt mer. Svar på hjelpespørsmålene over, med begrunnelser.', 'bad'); return; }
      lagre();
      c.ferdig(1, 'Lagret. Teksten blir ikke rettet automatisk. Les den høyt for deg selv: svarer den på alle hjelpespørsmålene, og er valgene begrunnet?');
    }, 'Lagre og gå videre');
  };

  R.protokoll = (box, s, done, opt) => {
    const c = ramme(box, opt, done);
    box.appendChild(q(s.q));
    const valg = s.rader.map(() => null);
    const tbody = el('tbody');
    const rows = s.rader.map((r, i) => {
      const bOk = el('button', { type: 'button', class: 'aut-tog', 'aria-pressed': 'false' }, 'Godkjent');
      const bNei = el('button', { type: 'button', class: 'aut-tog nei', 'aria-pressed': 'false' }, 'Ikke godkjent');
      const set = v => { if (c.over) return; valg[i] = v; bOk.setAttribute('aria-pressed', String(v === true)); bNei.setAttribute('aria-pressed', String(v === false)); };
      bOk.addEventListener('click', () => set(true)); bNei.addEventListener('click', () => set(false));
      const tr = el('tr', {}, [el('td', { text: r.test }), el('td', { class: 'mono', text: r.verdi }), el('td', { class: 'mono', text: r.krav }), el('td', { class: 'aut-togs' }, [bOk, bNei])]);
      tbody.appendChild(tr);
      return tr;
    });
    const vis = () => rows.forEach((tr, i) => tr.classList.add(valg[i] === s.rader[i].ok ? 'ok' : 'bad'));
    box.appendChild(el('div', { class: 'aut-tabwrap' }, el('table', { class: 'aut-tab' }, [el('thead', {}, el('tr', {}, ['Kontroll', 'Målt', 'Krav', 'Vurdering'].map(h => el('th', { text: h })))), tbody])));
    box.append(c.fb, c.ctl);
    sjekkKnapp(c, () => {
      if (valg.some(v => v == null)) { c.melding('Vurder alle linjene.', 'bad'); return; }
      const ant = valg.filter((v, i) => v === s.rader[i].ok).length;
      if (ant === valg.length) { vis(); c.riktig(s.forkl); }
      else c.feil(ant + ' av ' + valg.length + ' vurderinger er riktige. Sammenlign målt verdi med kravet en gang til.', vis, s.forkl);
    });
  };

  /* ---------- Sløyfe: velg oppsett, start opp og se trenden ---------- */
  function trend(tr, opt) {
    opt = opt || {};
    const m = typeof tr.model === 'string' ? S.MODELS[tr.model] : tr.model;
    const W = 640, H = 260, pl = 44, pr = 40, pt = 14, pb = 28;
    const [lo, hi] = m.omr;
    const t1 = tr.t[tr.t.length - 1] || 1;
    const X = t => pl + (t / t1) * (W - pl - pr);
    const Y = v => pt + (1 - (Math.max(lo - (hi - lo) * 0.05, Math.min(hi + (hi - lo) * 0.05, v)) - lo) / (hi - lo)) * (H - pt - pb);
    const Yp = v => pt + (1 - Math.max(0, Math.min(100, v)) / 100) * (H - pt - pb);
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'aut-trend', role: 'img', 'aria-label': 'Trend: måling, settpunkt og pådrag over tid' });
    // rutenett
    for (let i = 0; i <= 4; i++) {
      const y = pt + i * (H - pt - pb) / 4, v = hi - i * (hi - lo) / 4;
      svg.appendChild(sv('line', { x1: pl, x2: W - pr, y1: y, y2: y, class: 'grid' }));
      svg.appendChild(sv('text', { x: pl - 6, y: y + 4, 'text-anchor': 'end', class: 'ax', text: fmt(v, 4) }));
      svg.appendChild(sv('text', { x: W - pr + 6, y: y + 4, class: 'ax op', text: (100 - i * 25) + ' %' }));
    }
    const step = t1 > 300 ? 120 : t1 > 100 ? 30 : t1 > 30 ? 10 : t1 > 10 ? 2 : 1;
    for (let t = 0; t <= t1 + 1e-9; t += step) {
      svg.appendChild(sv('text', { x: X(t), y: H - 8, 'text-anchor': 'middle', class: 'ax', text: t1 > 300 ? fmt(t / 60, 3) + ' min' : fmt(t, 3) + ' s' }));
    }
    (tr.events || []).forEach(e => {
      if (e.luft === false) {
        svg.appendChild(sv('line', { x1: X(e.t), x2: X(e.t), y1: pt, y2: H - pb, class: 'ev' }));
        svg.appendChild(sv('text', { x: X(e.t) + 4, y: pt + 12, class: 'ax ev-t', text: 'Luftbortfall' }));
      }
    });
    const path = (arr, f) => arr.map((v, i) => (i ? 'L' : 'M') + X(tr.t[i]).toFixed(1) + ',' + f(v).toFixed(1)).join('');
    svg.appendChild(sv('path', { d: path(tr.pos, Yp), class: 'op' }));
    svg.appendChild(sv('path', { d: path(tr.sp, Y), class: 'sp' }));
    svg.appendChild(sv('path', { d: path(tr.pv, Y), class: 'pv' }));
    svg.appendChild(sv('text', { x: pl, y: 10, class: 'ax', text: m.enhet }));
    return el('div', { class: 'aut-trendwrap' + (opt.liten ? ' liten' : '') }, [svg, opt.liten ? null : el('div', { class: 'aut-legend' }, [
      el('span', { class: 'pv' }, 'Måling (PV)'), el('span', { class: 'sp' }, 'Settpunkt (SP)'), el('span', { class: 'op' }, 'Ventilposisjon (%)')
    ])]);
  }

  R.sloyfe = (box, s, done, opt) => {
    const m = S.MODELS[s.model];
    const c = ramme(box, opt, done);
    const riktigVirkning = S.rightAction(m);
    let kjoringer = 0, feilKjoringer = 0;
    box.appendChild(q(s.q));
    box.appendChild(el('div', { class: 'aut-sl-head' }, [pill(m.tag, 'mono dark'), el('span', { text: m.navn })]));

    const form = el('div', { class: 'aut-sl-form' });
    const radio = (navn, label, valg) => {
      const fs = el('fieldset', { class: 'aut-seg' }, [el('legend', { text: label })]);
      valg.forEach(([v, t]) => fs.appendChild(el('label', {}, [el('input', { type: 'radio', name: navn, value: v }), el('span', { text: t })])));
      return fs;
    };
    const uid = 'sl' + Math.random().toString(36).slice(2, 8);
    const omrIdx = stokk(s.omrValg.map((_, i) => i));
    form.appendChild(radio(uid + 'o', 'Måleområde i transmitteren', omrIdx.map(i => [String(i), s.omrValg[i][2]])));
    if (s.virkning) form.appendChild(radio(uid + 'v', 'Regulatorens virkning', [['direkte', 'Direkte (PV opp → pådrag opp)'], ['omvendt', 'Omvendt (PV opp → pådrag ned)']]));
    if (s.fail) form.appendChild(radio(uid + 'f', 'Sikker stilling for ventilen', [['FC', 'FC – stenger ved luftbortfall'], ['FO', 'FO – åpner ved luftbortfall']]));
    let kp, ti;
    if (s.tune) {
      kp = el('input', { type: 'number', step: 'any', min: 0.01, class: 'aut-input sm', value: s.tune.kp, 'aria-label': 'Kp' });
      ti = el('input', { type: 'number', step: 'any', min: 0.05, class: 'aut-input sm', value: s.tune.ti, 'aria-label': 'Ti i sekunder' });
      form.appendChild(el('fieldset', { class: 'aut-seg pid' }, [el('legend', { text: 'PID-innstilling' }),
        el('label', { class: 'num' }, [el('span', { text: 'Kp' }), kp]), el('label', { class: 'num' }, [el('span', { text: 'Ti (s)' }), ti]),
        el('small', { text: 'Større Kp gir raskere og kraftigere respons. Kortere Ti fjerner avviket raskere, men gir mer svingning.' })]));
    } else {
      const pid = s.pid;
      form.appendChild(el('p', { class: 'aut-sl-pid', html: 'PID-innstillingen er gitt: <b>Kp = ' + fmt(pid.kp) + '</b>, <b>Ti = ' + fmt(pid.ti) + ' s</b>.' }));
    }
    const out = el('div', { class: 'aut-sl-out' });
    const krav = el('ul', { class: 'aut-krav' });
    const runBtn = el('button', { class: 'btn', type: 'button' }, '▶ Start opp');
    const losBtn = el('button', { class: 'btn ghost', type: 'button', hidden: true }, 'Vis løsningen');
    c.ctl.append(runBtn, losBtn);
    box.append(form, c.ctl, out, krav, c.fb);

    const verdi = navn => { const x = form.querySelector('input[name="' + navn + '"]:checked'); return x ? x.value : null; };
    function kjor(visLosning) {
      const oi = verdi(uid + 'o'), act = s.virkning ? verdi(uid + 'v') : riktigVirkning, fail = s.fail ? verdi(uid + 'f') : 'FC';
      if (oi == null || act == null || fail == null) { c.melding('Velg måleområde' + (s.virkning ? ', virkning' : '') + (s.fail ? ' og sikker stilling' : '') + ' først.', 'bad'); return; }
      const pid = s.tune ? { kp: lesTall(kp.value), ti: lesTall(ti.value) } : s.pid;
      if (!(pid.kp > 0) || !(pid.ti > 0)) { c.melding('Kp og Ti må være større enn 0.', 'bad'); return; }
      const [lo, hi] = s.omrValg[+oi];
      const events = [{ t: s.stegVed, sp: s.til }];
      if (s.luftVed) events.push({ t: s.luftVed, luft: false });
      const scen = { dur: s.dur, events };
      const tr = S.run({ model: s.model, lo, hi, action: act, fail, kp: pid.kp, ti: pid.ti, sp: s.sp, pv0: s.sp }, scen);
      const chk = S.check(tr.metrics, s.krit);
      const omrOk = +oi === s.omrFasit;
      chk.unshift({ tekst: 'Måleområdet stemmer med giveren (' + s.omrValg[s.omrFasit][2].split(' (')[0] + ')', ok: omrOk, verdi: omrOk ? 'riktig' : 'feil skalering' });
      if (s.fail) {
        const last = tr.pos[tr.pos.length - 1];
        chk.push({ tekst: 'Ventilen går til sikker stilling for prosessen ved luftbortfall', ok: fail === s.fail, verdi: (last > 50 ? 'åpnet' : 'stengte') + (fail === s.fail ? '' : ' – feil vei for denne prosessen') });
      }
      if (s.virkning) chk.push({ tekst: 'Regulatoren har riktig virkning', ok: act === riktigVirkning, verdi: act === riktigVirkning ? 'riktig' : 'feil – sløyfa jobber mot seg selv' });
      EV.clear(out); out.appendChild(trend(tr));
      EV.clear(krav);
      chk.forEach(k => krav.appendChild(el('li', { class: k.ok ? 'ok' : 'bad' }, [el('span', { class: 'ik', text: k.ok ? '✓' : '✗' }), el('span', { text: k.tekst }), el('b', { text: k.verdi })])));
      if (visLosning) return;
      kjoringer++;
      const ok = chk.every(k => k.ok);
      if (ok) {
        if (kjoringer === 1) flagg('tuner');
        const score = Math.max(0.4, 1 - 0.15 * (kjoringer - 1));
        runBtn.disabled = true; losBtn.hidden = true;
        form.querySelectorAll('input').forEach(i => { i.disabled = true; });
        c.ferdig(score >= 0.999 ? 1 : score, s.forkl, kjoringer > 1 ? '<p>Bestått etter ' + kjoringer + ' oppstarter.</p>' : '<p>Bestått på første oppstart.</p>');
      } else {
        feilKjoringer++;
        c.melding('<b>Ikke godkjent ennå.</b> Se på trenden og kravene, endre oppsettet og start opp igjen.', 'bad');
        if (feilKjoringer >= 3) losBtn.hidden = false;
      }
    }
    runBtn.addEventListener('click', () => kjor());
    losBtn.addEventListener('click', () => {
      // sett inn løsningen og kjør den, men uten poeng
      const set = (navn, v) => { const x = form.querySelector('input[name="' + navn + '"][value="' + v + '"]'); if (x) x.checked = true; };
      set(uid + 'o', String(s.omrFasit));
      if (s.virkning) set(uid + 'v', riktigVirkning);
      if (s.fail) set(uid + 'f', s.fail);
      if (s.tune) { kp.value = s.losning.kp; ti.value = s.losning.ti; }
      kjor(true);
      runBtn.disabled = true; losBtn.hidden = true;
      form.querySelectorAll('input').forEach(i => { i.disabled = true; });
      c.ferdig(0, s.forkl);
    });
  };

  /** Tegner ett steg i box. done(score 0–1) kalles når steget er ferdig. */
  function visSteg(box, s, done, opt) {
    opt = opt || {};
    box.classList.add('aut-step', 'type-' + s.type);
    (R[s.type] || ((b) => b.appendChild(el('p', { text: 'Ukjent stegtype: ' + s.type }))))(box, s, done, opt);
  }

  /* =====================================================================
     Gjennomføring av et oppdrag
     ===================================================================== */
  function kjorOppdrag(host, omr, op, onSlutt) {
    const n = op.steg.length, scores = [];
    const gammelGrad = grad(totalPoeng());
    const prog = el('div', { class: 'aut-stepbar' });
    const label = el('div', { class: 'aut-stepcount' });
    const stage = el('div', { class: 'aut-stage' });
    host.append(el('div', { class: 'aut-stephead' }, [label, prog]), stage);
    for (let i = 0; i < n; i++) prog.appendChild(el('span'));
    function oppdaterBar(i) {
      [...prog.children].forEach((sp, k) => { sp.className = k < scores.length ? (scores[k] >= 1 ? 'ok' : scores[k] > 0 ? 'half' : 'bad') : k === i ? 'now' : ''; });
      label.textContent = i < n ? 'Steg ' + (i + 1) + ' av ' + n + ' · ' + poengFor(op.steg[i]) + ' poeng' : 'Oppdraget er ferdig';
    }
    function vis(i) {
      oppdaterBar(i);
      EV.clear(stage);
      if (i >= n) return slutt();
      const box = el('div');
      stage.appendChild(box);
      visSteg(box, op.steg[i], score => {
        scores[i] = score;
        oppdaterBar(i);
        const neste = el('button', { class: 'btn aut-next', type: 'button', onclick: () => { vis(i + 1); stage.scrollIntoView({ block: 'start', behavior: 'smooth' }); } }, i + 1 < n ? 'Neste steg →' : 'Se resultatet →');
        box.appendChild(el('div', { class: 'aut-ctl' }, neste));
        neste.focus({ preventScroll: true });
      }, { tekstNokkel: 'oppdrag:' + op.id + ':' + i });
    }
    function slutt() {
      const poeng = op.steg.reduce((a, s, k) => a + Math.round(poengFor(s) * (scores[k] || 0)), 0);
      const maks = maksOppdrag(op);
      const r = lagreResultat(op, poeng);
      const nye = sjekkPrestasjoner();
      const ny = grad(totalPoeng());
      const s = stjerner(poeng / maks);
      const alle = alleOppdrag(), idx = alle.findIndex(x => x.op.id === op.id);
      const neste = alle.slice(idx + 1).find(x => !resultat(x.op.id)) || alle[idx + 1];
      stage.appendChild(el('div', { class: 'aut-result' }, [
        pill('OPPDRAG FULLFØRT', 'violet'),
        el('h2', { text: op.tittel }),
        stjerneEl(s),
        el('p', { class: 'aut-big', html: '<b>' + poeng + '</b> av ' + maks + ' poeng' + (r.poeng > poeng ? ' · beste: ' + r.poeng : '') }),
        ny.nr > gammelGrad.nr ? el('div', { class: 'aut-rankup' }, [el('b', { text: 'Ny grad: ' + ny.navn }), el('span', { text: ' Bra jobba!' })]) : null,
        nye.length ? el('div', { class: 'aut-newach' }, [el('b', { text: 'Ny prestasjon: ' }), nye.map(p => p.navn).join(', ')]) : null,
        el('div', { class: 'aut-ctl' }, [
          neste ? el('a', { class: 'btn', href: '#/automasjon/oppdrag/' + neste.op.id }, 'Neste oppdrag: ' + neste.op.tittel) : null,
          el('a', { class: 'btn ghost', href: '#/automasjon/omrade/' + omr.id }, 'Til området'),
          el('button', { class: 'btn ghost', type: 'button', onclick: () => { EV.clear(host); kjorOppdrag(host, omr, op, onSlutt); } }, 'Prøv igjen')
        ])
      ]));
      if (onSlutt) onSlutt(r);
    }
    vis(0);
  }

  A.motor = {
    P, poengFor, maksOppdrag, alleOppdrag, finnOppdrag, stjerner, resultat, omradeFremgang, fremgangKart,
    totalPoeng, maksPoeng, grader, grad, dekker, maalStatus, PREST, sjekkPrestasjoner, fagproveFaserFerdig,
    loggDag, rekke, iDag, flagg,
    stokk, lesTall, fmt, stjerneEl, pill, maalPill, meter, trend, visSteg, kjorOppdrag, R
  };
})(window.EV);
