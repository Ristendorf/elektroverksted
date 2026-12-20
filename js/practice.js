/* Øvingsmodusene: fremgang, repetisjon, prøve (også som klasseprøve via lenke),
   ukas utfordring, formelark og søk. Bruker oppgavegeneratorene som hvert kapittel
   registrerer (EV.chapters[i].generators). */
(function (EV) {
  'use strict';
  const el = EV.el, num = EV.num;
  const DAY = 864e5;

  /* ---------- Tilfeldige tall med frø, så alle får samme oppgaver ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  EV.rng = mulberry32;
  EV.withSeed = function (seed, fn) {
    const old = Math.random;
    Math.random = mulberry32(seed);
    try { return fn(); } finally { Math.random = old; }
  };
  EV.newSeed = () => Math.floor(Math.random() * 900000) + 100000;

  /* ---------- Oppgaver ---------- */
  EV.readyChapters = () => EV.chapters.filter(c => c.render && c.generators && c.generators.length);

  EV.makeTask = function (chId, gid, seed) {
    const ch = EV.chapters.find(c => c.id === chId);
    const g = ch && ch.generators && ch.generators.find(x => x.id === gid);
    if (!g) return null;
    const t = seed == null ? g.gen() : EV.withSeed(seed, () => g.gen());
    return Object.assign({ chId, gid, title: g.title, chNr: ch.nr, chTitle: ch.title }, t);
  };

  EV.answerOk = function (a, str) {
    let s = String(str == null ? '' : str).trim();
    const u = String(a.unit || '').replace(/<[^>]+>/g, '');
    if (u && s.endsWith(u)) s = s.slice(0, -u.length);
    const v = EV.parseNum(s);
    if (!isFinite(v)) return { empty: true };
    const tol = a.tol != null ? a.tol : 0.02;
    const ok = Math.abs(v - a.value) <= tol * Math.max(Math.abs(a.value), 1e-12);
    const pref = !ok && a.value !== 0 && (Math.abs(v / a.value - 1000) < 30 || Math.abs(v / a.value - 0.001) < 0.00003);
    return { ok, pref, v };
  };

  /** Viser én oppgave. o: {buttons (default true), label, onResult(ok), next, nextLabel} */
  EV.taskView = function (task, o) {
    o = o || {};
    const withButtons = o.buttons !== false;
    const root = el('div', { class: 'quiz-card task-view' });
    root.append(
      el('div', { class: 'quiz-type', html: (o.label ? o.label + ' · ' : '') + (task.chNr != null ? 'Kapittel ' + task.chNr + ' · ' : '') + task.title }),
      el('div', { class: 'quiz-q', html: task.q })
    );
    if (task.figure) root.append(task.figure);
    const form = el('form', { class: 'quiz-form', onsubmit: e => { e.preventDefault(); if (withButtons) check(); } });
    const inputs = task.ask.map(a => {
      const inp = el('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': a.label.replace(/<[^>]+>/g, '') });
      const fb = el('span', { class: 'fb' });
      form.appendChild(el('label', { class: 'quiz-field' }, [el('span', { html: a.label }), el('span', { class: 'inp' }, [inp, el('em', { html: a.unit || '' })]), fb]));
      return { inp, fb, a };
    });
    const sol = el('div', { class: 'quiz-solution', hidden: true });
    let done = false, result = null;
    function finish(ok) { if (done) return; done = true; result = ok; if (o.onResult) o.onResult(ok); }
    function check(final) {
      let all = true, filled = false;
      for (const x of inputs) {
        const r = EV.answerOk(x.a, x.inp.value);
        if (r.empty) {
          all = false; x.inp.classList.remove('right');
          x.inp.classList.toggle('wrong', !!final); x.fb.textContent = final ? '✗ Ikke besvart' : '';
          continue;
        }
        filled = true;
        x.inp.classList.toggle('right', r.ok); x.inp.classList.toggle('wrong', !r.ok);
        x.fb.textContent = r.ok ? '✓ Riktig' : r.pref ? '✗ Sjekk prefikset (faktor 1000)' : '✗ Ikke helt';
        if (!r.ok) all = false;
      }
      if (!filled && !final) return null;
      finish(all);
      if (all || final) reveal(all);
      return all;
    }
    function reveal(ok) {
      sol.hidden = false;
      sol.innerHTML = (ok ? '<p class="success">Riktig! Slik regner du det:</p>' : '<h5>Løsningsforslag</h5>') + task.solution;
      if (withButtons) finish(!!ok && result !== false);
    }
    if (withButtons) form.appendChild(el('div', { class: 'row' }, [
      el('button', { type: 'submit', class: 'btn' }, 'Sjekk svaret'),
      el('button', { type: 'button', class: 'btn ghost', onclick: () => reveal(false) }, 'Vis løsning'),
      o.next ? el('button', { type: 'button', class: 'btn ghost', onclick: o.next }, o.nextLabel || 'Neste oppgave') : null
    ]));
    root.append(form, sol);
    return {
      el: root, check, reveal,
      get result() { return result; },
      answered: () => inputs.some(x => !EV.answerOk(x.a, x.inp.value).empty),
      lock() { inputs.forEach(x => { x.inp.readOnly = true; }); }
    };
  };

  /* ---------- Fremgang og repetisjon ---------- */
  EV.progress = {
    /** Teller et forsøk i kapittelstatistikken og oppdaterer repetisjonslista */
    record(chId, gid, ok) {
      const key = 'quiz:' + chId;
      const s = EV.store.get(key, { right: 0, tried: 0, byType: {} });
      s.tried++; if (ok) s.right++;
      const bt = s.byType[gid] || { right: 0, tried: 0 };
      bt.tried++; if (ok) bt.right++;
      s.byType[gid] = bt;
      EV.store.set(key, s);
      this.review(chId, gid, ok);
    },
    /** Feil svar: oppgavetypen kommer i repetisjon. To riktige på rad (med en dag imellom): ferdig. */
    review(chId, gid, ok) {
      const r = EV.store.get('review', {});
      const k = chId + '/' + gid, e = r[k], now = Date.now();
      if (!ok) r[k] = { due: now, streak: 0, misses: (e ? e.misses : 0) + 1 };
      else if (e && e.due <= now) {
        e.streak++;
        if (e.streak >= 2) delete r[k]; else e.due = now + DAY;
      }
      EV.store.set('review', r);
    },
    due() {
      const r = EV.store.get('review', {}), now = Date.now();
      return Object.keys(r).filter(k => r[k].due <= now).sort((a, b) => r[b].misses - r[a].misses);
    },
    waiting() { const r = EV.store.get('review', {}); return Object.keys(r).length; }
  };

  function pageHead(main, title, lead) {
    main.appendChild(el('section', { class: 'page-head' }, [el('h1', { text: title }), lead ? el('p', { class: 'lead', html: lead }) : null]));
  }
  const wrap = main => { const w = el('div', { class: 'page-body' }); main.appendChild(w); return w; };
  const pct = (r, t) => t ? Math.round(100 * r / t) : 0;

  /* ---------- Øving: oversikt ---------- */
  function ovingPage(main) {
    pageHead(main, 'Øving', 'Velg hvordan du vil øve. Alt du gjør lagres i nettleseren din, og du ser resultatene under <a href="#/fremgang">Fremgang</a>.');
    const due = EV.progress.due().length;
    const items = [
      ['#/prove', 'Prøvemodus', 'Blandede oppgaver fra kapitlene du velger, med tid. Du ser fasit først når du leverer.', 'Eksamenstrening'],
      ['#/prove', 'Klasseprøve', 'Lag en prøve og del lenken. Alle som åpner lenken, får nøyaktig de samme oppgavene og tallene.', 'Del med klassen'],
      ['#/repetisjon', 'Repetisjon', due ? `Du har <b>${due}</b> oppgavetype${due === 1 ? '' : 'r'} å repetere nå.` : 'Oppgavetyper du bommer på, kommer tilbake hit til du får dem riktig to ganger.', due ? due + ' klar' : null],
      ['#/utfordring', 'Ukas utfordring', 'Én større oppgave i uka som bruker stoff fra flere kapitler. Ny utfordring hver mandag.', null],
      ['#/feilsok', 'Feilsøking', 'En kurs har en skjult feil. Mål deg fram til feilen med færrest mulig målinger.', null],
      ['#/kobling', 'Koblingsoppgaver', 'Koble lysbryter, trappekobling, korskobling, stikkontakt og motor i stjerne og trekant.', null],
      ['#/formler', 'Formelark', 'Alle formlene fra kapitlene samlet. Kan skrives ut.', null],
      ['#/fremgang', 'Fremgang', 'Se hvor godt du kan hvert kapittel og hver oppgavetype.', null]
    ];
    main.appendChild(el('div', { class: 'cards practice-cards' }, items.map(([href, t, d, badge]) => el('a', { class: 'card', href }, [
      el('div', { class: 'card-top' }, [el('h3', { text: t }), badge ? el('span', { class: 'badge now', text: badge }) : null]), el('p', { html: d })
    ]))));
  }

  /* ---------- Fremgang ---------- */
  function fremgangPage(main) {
    pageHead(main, 'Fremgang', 'Resultatene dine fra kapitlene, prøvene og repetisjonen. De ligger bare i denne nettleseren. Bruk eksport for å flytte dem til en annen maskin eller mobil.');
    const w = wrap(main);
    let T = 0, Rr = 0;
    const rows = [], types = [];
    for (const ch of EV.readyChapters()) {
      const s = EV.store.get('quiz:' + ch.id, { right: 0, tried: 0, byType: {} });
      T += s.tried; Rr += s.right;
      rows.push({ ch, s });
      for (const g of ch.generators) { const b = (s.byType || {})[g.id]; if (b && b.tried) types.push({ ch, g, b }); }
    }
    const due = EV.progress.due().length, waiting = EV.progress.waiting();
    w.append(el('div', { class: 'stats wide-stats' }, [
      EV.stat('Oppgaver forsøkt', el('span', { class: 'v', text: String(T) })),
      EV.stat('Riktige', el('span', { class: 'v', text: T ? pct(Rr, T) + ' %' : '–' }), 'hi'),
      EV.stat('Klar til repetisjon', el('span', { class: 'v', text: String(due) })),
      EV.stat('I repetisjonslista', el('span', { class: 'v', text: String(waiting) }))
    ]));
    if (due) w.append(el('p', {}, el('a', { class: 'btn', href: '#/repetisjon' }, `Repeter nå (${due})`)));
    w.append(el('h2', { text: 'Per kapittel' }));
    w.append(el('div', { class: 'progress-list' }, rows.map(({ ch, s }) => el('a', { class: 'progress-row', href: '#/kapittel/' + ch.id + '/oppgaver' }, [
      el('span', { class: 'pr-name', text: ch.nr + '. ' + ch.title }),
      el('span', { class: 'pr-bar' }, el('span', { style: { width: pct(s.right, s.tried) + '%' }, class: s.tried ? '' : 'empty' })),
      el('span', { class: 'pr-num', text: s.tried ? `${s.right}/${s.tried} (${pct(s.right, s.tried)} %)` : 'ikke startet' })
    ]))));
    if (types.length) {
      types.sort((a, b) => (a.b.right / a.b.tried) - (b.b.right / b.b.tried) || b.b.tried - a.b.tried);
      w.append(el('h2', { text: 'Svakeste oppgavetyper' }), el('p', { class: 'small muted', text: 'Sortert etter andel riktige. Klikk «Øv» for å få bare den typen.' }));
      w.append(el('div', { class: 'table-wrap' }, el('table', {}, [
        el('thead', {}, el('tr', {}, ['Kapittel', 'Oppgavetype', 'Riktige', ''].map(t => el('th', { text: t })))),
        el('tbody', {}, types.slice(0, 15).map(({ ch, g, b }) => el('tr', {}, [
          el('td', { text: String(ch.nr) }), el('td', { text: g.title }), el('td', { text: `${b.right}/${b.tried} (${pct(b.right, b.tried)} %)` }),
          el('td', {}, el('a', { class: 'btn ghost small-btn', href: '#/ov/' + ch.id + '/' + g.id }, 'Øv'))
        ])))
      ])));
    }
    const log = EV.store.get('proveLog', []);
    if (log.length) {
      w.append(el('h2', { text: 'Prøver du har levert' }));
      w.append(el('div', { class: 'table-wrap' }, el('table', {}, [
        el('thead', {}, el('tr', {}, ['Dato', 'Kapitler', 'Resultat', ''].map(t => el('th', { text: t })))),
        el('tbody', {}, log.slice().reverse().slice(0, 20).map(p => el('tr', {}, [
          el('td', { text: new Date(p.date).toLocaleDateString('nb-NO') }), el('td', { text: p.chs.join(', ') }),
          el('td', { text: `${p.right}/${p.n} (${pct(p.right, p.n)} %)` }), el('td', {}, el('a', { class: 'btn ghost small-btn', href: '#/prove/' + p.code }, 'Ta igjen'))
        ])))
      ])));
    }
    // Eksport og import
    w.append(el('h2', { text: 'Flytt eller nullstill resultatene' }));
    const ta = el('textarea', { class: 'code-box', rows: 3, placeholder: 'Lim inn en eksportkode her for å hente resultater fra en annen maskin' });
    const msg = el('p', { class: 'small' });
    w.append(el('div', { class: 'row' }, [
      el('button', { type: 'button', class: 'btn', onclick: () => { ta.value = exportCode(); ta.select(); copy(ta.value).then(ok => { msg.textContent = ok ? 'Eksportkoden er kopiert. Lim den inn på den andre maskinen.' : 'Kopier koden i feltet.'; }); } }, 'Eksporter (kopier kode)'),
      el('button', { type: 'button', class: 'btn ghost', onclick: () => { try { importCode(ta.value); msg.textContent = 'Resultatene er hentet inn.'; setTimeout(() => EV.reload(), 600); } catch (e) { msg.textContent = 'Koden kunne ikke leses: ' + e.message; } } }, 'Importer'),
      el('button', { type: 'button', class: 'btn ghost danger', onclick: () => { if (confirm('Slette alle resultater, prøver og repetisjonslista i denne nettleseren? Det kan ikke angres.')) { resetProgress(); EV.reload(); } } }, 'Nullstill')
    ]), ta, msg);
  }
  const PROGRESS_KEYS = k => /^ev:(quiz:|review|proveLog|challenges|feilsok|kobling|pls|skap|grafcet|aut)/.test(k);
  function exportCode() {
    const o = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (PROGRESS_KEYS(k)) o[k] = localStorage.getItem(k); }
    return 'EV1:' + btoa(unescape(encodeURIComponent(JSON.stringify(o))));
  }
  function importCode(code) {
    code = code.trim();
    if (!code.startsWith('EV1:')) throw new Error('ukjent format');
    const o = JSON.parse(decodeURIComponent(escape(atob(code.slice(4)))));
    Object.keys(o).forEach(k => { if (PROGRESS_KEYS(k)) localStorage.setItem(k, o[k]); });
  }
  function resetProgress() {
    const ks = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (PROGRESS_KEYS(k)) ks.push(k); }
    ks.forEach(k => localStorage.removeItem(k));
  }
  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(() => true, () => false);
    return Promise.resolve(false);
  }

  /* ---------- Repetisjon og øving på én type ---------- */
  function runner(main, title, lead, nextKey) {
    pageHead(main, title, lead);
    const w = wrap(main);
    const host = el('div');
    const status = el('p', { class: 'small muted' });
    w.append(status, host);
    let count = 0, right = 0;
    function show() {
      EV.clear(host);
      const k = nextKey();
      if (!k) {
        host.append(el('div', { class: 'callout tip' }, [el('b', { text: count ? `Ferdig for nå! ${right} av ${count} riktige.` : 'Ingenting å repetere nå.' }),
          el('p', { html: 'Oppgavetyper du bommer på i kapitlene eller prøvene, havner her. Når du har fått en type riktig, kommer den tilbake én gang til dagen etter.' }),
          el('a', { class: 'btn ghost', href: '#/oving' }, 'Tilbake til øving')]));
        status.textContent = '';
        return;
      }
      const [chId, gid] = k.split('/');
      const task = EV.makeTask(chId, gid);
      if (!task) { show(); return; }
      host.append(EV.taskView(task, { onResult: ok => { count++; if (ok) right++; EV.progress.record(chId, gid, ok); status.textContent = `${right} av ${count} riktige i denne økten`; }, next: show }).el);
    }
    show();
  }
  function repetisjonPage(main) {
    const seen = new Set();
    runner(main, 'Repetisjon', 'Oppgavetyper du har bommet på. Nye tall hver gang.', () => {
      const due = EV.progress.due();
      const k = due.find(x => !seen.has(x)) || null;
      if (k) seen.add(k);
      return k;
    });
  }
  function ovPage(main, parts) {
    const ch = EV.chapters.find(c => c.id === parts[1]);
    const g = ch && ch.generators && ch.generators.find(x => x.id === parts[2]);
    if (!g) { ovingPage(main); return; }
    runner(main, g.title, `Kapittel ${ch.nr}: ${ch.title}. Nye tall hver gang. <a href="#/kapittel/${ch.id}">Gå til kapittelet</a>`, () => ch.id + '/' + g.id);
  }

  /* ---------- Prøve ---------- */
  function parseCode(code) {
    const o = { k: [], n: 10, t: 0, s: 0 };
    String(code || '').split('_').forEach(p => {
      if (p[0] === 'k') o.k = p.slice(1).split('-').map(Number).filter(Boolean);
      else if (p[0] === 'n') o.n = EV.clamp(parseInt(p.slice(1), 10) || 10, 1, 40);
      else if (p[0] === 't') o.t = parseInt(p.slice(1), 10) || 0;
      else if (p[0] === 's') o.s = parseInt(p.slice(1), 10) || 0;
    });
    return o;
  }
  const makeCode = o => `k${o.k.join('-')}_n${o.n}_t${o.t}_s${o.s}`;
  function proveTasks(o) {
    const rnd = mulberry32(o.s);
    const chs = EV.readyChapters().filter(c => o.k.includes(c.nr));
    // Like mange fra hvert kapittel, ulike typer så langt det går
    const pools = chs.map(c => { const a = c.generators.map(g => [c.id, g.id]); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; });
    const picks = [];
    for (let i = 0; picks.length < o.n && pools.length; i++) { const p = pools[i % pools.length]; picks.push(p[Math.floor(i / pools.length) % p.length]); }
    for (let i = picks.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [picks[i], picks[j]] = [picks[j], picks[i]]; }
    return picks.map(([c, g], i) => EV.makeTask(c, g, o.s * 31 + i * 7919));
  }
  function provePage(main, parts) {
    if (parts[1]) { runProve(main, parseCode(parts[1])); return; }
    pageHead(main, 'Prøvemodus', 'Velg kapitler, antall oppgaver og tid. Du ser fasit først når du leverer. Vil du at klassen skal ta samme prøve, lager du en lenke og deler den.');
    const w = wrap(main);
    const chs = EV.readyChapters();
    const chosen = new Set(EV.store.get('proveChs', chs.map(c => c.nr)));
    const boxes = el('div', { class: 'chk-grid' }, chs.map(c => el('label', { class: 'chk' }, [el('input', { type: 'checkbox', checked: chosen.has(c.nr), onchange: e => { e.target.checked ? chosen.add(c.nr) : chosen.delete(c.nr); } }), ` ${c.nr}. ${c.title}`])));
    let n = 10, t = 45;
    const nSel = EV.segmented([5, 10, 15, 20].map(x => ({ value: x, label: x + ' oppgaver' })), n, x => { n = +x; });
    const tSel = EV.segmented([0, 20, 45, 90].map(x => ({ value: x, label: x ? x + ' min' : 'Uten tid' })), t, x => { t = +x; });
    const linkBox = el('div', { class: 'share-box', hidden: true });
    const opts = () => { const k = [...chosen].sort((a, b) => a - b); if (!k.length) { alert('Velg minst ett kapittel.'); return null; } EV.store.set('proveChs', k); return { k, n, t, s: EV.newSeed() }; };
    w.append(
      el('h2', { text: 'Kapitler' }),
      el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn ghost small-btn', onclick: () => { boxes.querySelectorAll('input').forEach((b, i) => { b.checked = true; chosen.add(chs[i].nr); }); } }, 'Velg alle'), el('button', { type: 'button', class: 'btn ghost small-btn', onclick: () => { boxes.querySelectorAll('input').forEach(b => { b.checked = false; }); chosen.clear(); } }, 'Fjern alle')]),
      boxes,
      el('h2', { text: 'Antall og tid' }), nSel, el('div', { style: 'height:10px' }), tSel,
      el('div', { class: 'row', style: 'margin-top:22px' }, [
        el('button', { type: 'button', class: 'btn', onclick: () => { const o = opts(); if (o) location.hash = '#/prove/' + makeCode(o); } }, 'Start prøven'),
        el('button', { type: 'button', class: 'btn ghost', onclick: () => {
          const o = opts(); if (!o) return;
          const url = location.href.split('#')[0] + '#/prove/' + makeCode(o);
          linkBox.hidden = false; EV.clear(linkBox);
          const inp = el('input', { type: 'text', readonly: true, value: url, class: 'share-url', onclick: e => e.target.select() });
          const m = el('span', { class: 'small' });
          linkBox.append(el('b', { text: 'Lenke til klasseprøven' }), el('p', { class: 'small', text: 'Alle som åpner lenken, får de samme oppgavene med de samme tallene. Hver elev ser bare sitt eget resultat.' }), inp,
            el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn', onclick: () => copy(url).then(ok => { m.textContent = ok ? ' Kopiert!' : ' Merk og kopier lenken.'; }) }, 'Kopier lenken'), el('a', { class: 'btn ghost', href: '#/prove/' + makeCode(o) }, 'Åpne prøven selv'), m]));
          inp.select();
        } }, 'Lag lenke til klassen')
      ]),
      linkBox
    );
  }
  function runProve(main, o) {
    if (!o.k.length || !o.s) { provePage(main, []); return; }
    const tasks = proveTasks(o).filter(Boolean);
    const chNames = o.k.join(', ');
    pageHead(main, 'Prøve', `Kapittel ${chNames} · ${tasks.length} oppgaver${o.t ? ' · ' + o.t + ' minutter' : ''}. Skriv svarene og trykk <b>Lever</b> når du er ferdig.`);
    const w = wrap(main);
    const timer = el('div', { class: 'prove-bar' });
    const timeEl = el('span', { class: 'prove-time' });
    const countEl = el('span', { class: 'small' });
    const leverBtn = el('button', { type: 'button', class: 'btn', onclick: () => submit(false) }, 'Lever');
    timer.append(timeEl, countEl, leverBtn);
    w.append(timer);
    const views = tasks.map((t, i) => EV.taskView(t, { buttons: false, label: 'Oppgave ' + (i + 1) }));
    views.forEach(v => w.append(v.el));
    const result = el('div');
    w.append(result);
    let delivered = false;
    const start = Date.now(), end = o.t ? start + o.t * 60000 : 0;
    w.addEventListener('input', updCount);
    function updCount() { countEl.textContent = `${views.filter(v => v.answered()).length} av ${views.length} besvart`; }
    updCount();
    const tick = setInterval(step, 500);
    function step() {
      if (!timer.isConnected) { clearInterval(tick); return; }
      const ms = end ? end - Date.now() : Date.now() - start;
      const s = Math.max(0, Math.round(ms / 1000));
      timeEl.textContent = (end ? 'Igjen: ' : 'Tid: ') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      timeEl.classList.toggle('urgent', !!end && s < 120);
      if (end && s <= 0 && !delivered) submit(true);
    }
    requestAnimationFrame(step);
    function submit(auto) {
      if (delivered) return;
      const missing = views.filter(v => !v.answered()).length;
      if (!auto && missing && !confirm(`${missing} oppgave${missing === 1 ? '' : 'r'} er ikke besvart. Vil du levere likevel?`)) return;
      delivered = true; clearInterval(tick);
      let right = 0;
      views.forEach((v, i) => { const ok = v.check(true); v.lock(); if (ok) right++; EV.progress.record(tasks[i].chId, tasks[i].gid, !!ok); });
      const log = EV.store.get('proveLog', []);
      log.push({ date: Date.now(), chs: o.k, n: tasks.length, right, code: makeCode(o) });
      EV.store.set('proveLog', log.slice(-50));
      const p = pct(right, tasks.length), used = Math.round((Date.now() - start) / 60000);
      leverBtn.remove();
      timeEl.textContent = auto ? 'Tiden er ute' : `Levert etter ${used} min`;
      EV.clear(result);
      result.append(el('div', { class: 'prove-result' }, [
        el('div', { class: 'big', text: `${right} av ${tasks.length} riktige (${p} %)` }),
        el('p', { text: p >= 90 ? 'Meget bra! Du har god kontroll på dette stoffet.' : p >= 70 ? 'Bra! Se på løsningene for oppgavene du bommet på.' : p >= 40 ? 'Du er på vei. Oppgavetypene du bommet på, ligger nå i repetisjonen.' : 'Her er det mye å hente. Les kapitlene på nytt og bruk repetisjonen.' }),
        el('div', { class: 'row' }, [el('a', { class: 'btn', href: '#/repetisjon' }, 'Repeter feilene'), el('button', { type: 'button', class: 'btn ghost', onclick: () => EV.reload() }, 'Ta samme prøve igjen'), el('a', { class: 'btn ghost', href: '#/prove' }, 'Ny prøve')])
      ]));
      result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /* ---------- Ukas utfordring ---------- */
  function isoWeek(d) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return { year: t.getUTCFullYear(), week: Math.ceil(((t - y0) / DAY + 1) / 7) };
  }
  EV.isoWeek = isoWeek;
  function utfordringPage(main) {
    const list = EV.challenges || [];
    const { year, week } = isoWeek(new Date());
    const yw = year * 100 + week;
    const idx = (year * 53 + week) % list.length;
    const c = list[idx];
    const done = EV.store.get('challenges', {});
    pageHead(main, 'Ukas utfordring', `Uke ${week}, ${year}. Én oppgave som bruker stoff fra flere kapitler. Alle får de samme tallene denne uka, så dere kan sammenligne svar i klassen.`);
    const w = wrap(main);
    if (!c) { w.append(el('p', { text: 'Ingen utfordringer er lagt inn.' })); return; }
    const task = Object.assign({ title: c.title, chNr: null }, EV.withSeed(yw, () => c.gen()));
    w.append(el('p', { class: 'small muted', html: 'Bruker: ' + c.uses }));
    const prev = done[yw];
    if (prev) w.append(el('div', { class: 'callout ' + (prev.ok ? 'tip' : 'note') }, el('b', { text: prev.ok ? 'Du har løst ukas utfordring. Bra!' : 'Du har prøvd denne uka. Prøv igjen for å se om du får det til nå.' })));
    w.append(EV.taskView(task, { label: 'Uke ' + week, onResult: ok => { const d = EV.store.get('challenges', {}); if (!d[yw] || !d[yw].ok) d[yw] = { ok, id: c.id }; EV.store.set('challenges', d); } }).el);
    const solved = Object.values(done).filter(x => x.ok).length;
    w.append(el('p', { class: 'small', text: `Du har løst ${solved} ukeutfordring${solved === 1 ? '' : 'er'} til nå.` }));
    w.append(el('h2', { text: 'Tren på andre utfordringer' }), el('p', { class: 'small muted', text: 'Disse teller ikke som ukas utfordring, og tallene er nye hver gang.' }));
    const host = el('div');
    const pickOther = () => { EV.clear(host); const o = list[Math.floor(Math.random() * list.length)]; host.append(EV.taskView(Object.assign({ title: o.title, chNr: null }, o.gen()), { label: 'Trening', next: pickOther, nextLabel: 'En annen utfordring' }).el); };
    w.append(el('button', { type: 'button', class: 'btn ghost', onclick: pickOther }, 'Gi meg en utfordring'), host);
  }

  /* ---------- Hent seksjonene i et kapittel uten å vise det ---------- */
  EV.chapterSections = function (ch) {
    if (ch._secs) return ch._secs;
    const orig = EV.chapterPage;
    let secs = [];
    EV.chapterPage = (c, chh, s) => { secs = s; };
    try { ch.render(el('div'), ch); } catch (e) { console.error(e); } finally { EV.chapterPage = orig; }
    ch._secs = secs;
    return secs;
  };

  /* ---------- Formelark ---------- */
  function formlerPage(main) {
    pageHead(main, 'Formelark', 'Formlene fra alle kapitlene. Skriv inn et ord for å filtrere, eller skriv ut arket.');
    const w = wrap(main);
    w.append(el('p', { class: 'no-print' }, [el('a', { class: 'btn', href: '#/formelsamling' }, 'Åpne hele formelsamlingen (kap. 1–10) →')]));
    const filter = el('input', { type: 'search', class: 'search-input', placeholder: 'Filtrer, for eksempel «effekt» eller «stjerne»', oninput: apply });
    w.append(el('div', { class: 'row no-print' }, [filter, el('button', { type: 'button', class: 'btn ghost', onclick: () => window.print() }, 'Skriv ut')]));
    const blocks = [];
    for (const ch of EV.readyChapters()) {
      const sec = EV.chapterSections(ch).find(s => s.id === 'formler');
      if (!sec) continue;
      const box = el('section', { class: 'formel-block' }, [el('h2', {}, [el('span', { class: 'kicker', text: 'Kapittel ' + ch.nr }), ch.title])]);
      try { sec.render(box); } catch (e) { console.error(e); }
      w.append(box); blocks.push(box);
    }
    function apply() {
      const q = filter.value.trim().toLowerCase();
      blocks.forEach(b => {
        let any = false;
        b.querySelectorAll('tbody tr').forEach(tr => { const hit = !q || tr.textContent.toLowerCase().includes(q); tr.hidden = !hit; if (hit) any = true; });
        b.hidden = !any;
      });
    }
  }

  /* ---------- Søk ---------- */
  let index = null;
  function buildIndex() {
    index = [];
    for (const ch of EV.readyChapters()) {
      for (const s of EV.chapterSections(ch)) {
        if (s.id === 'oppgaver') continue;
        const box = el('div');
        try { s.render(box); } catch (e) { continue; }
        box.querySelectorAll('svg, script, select').forEach(n => n.remove());
        const text = box.textContent.replace(/\s+/g, ' ').trim();
        index.push({ ch, sec: s, text, low: norm(s.title + ' ' + text) });
      }
      index.push({ ch, sec: { id: '', title: ch.title }, text: (ch.lead || '').replace(/<[^>]+>/g, ''), low: norm(ch.title + ' ' + (ch.lead || '')) });
    }
  }
  const norm = s => s.toLowerCase().replace(/<[^>]+>/g, ' ');
  function sokPage(main, parts) {
    pageHead(main, 'Søk', 'Søk i alle kapitlene, labbene og fallgruvene.');
    const w = wrap(main);
    const q0 = decodeURIComponent(parts[1] || '');
    const inp = el('input', { type: 'search', class: 'search-input', placeholder: 'For eksempel «kompensering», «Zs» eller «trekant»', value: q0 });
    const out = el('div', { class: 'search-results' });
    w.append(inp, out);
    let tmr = 0;
    inp.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(() => { history.replaceState(null, '', '#/sok/' + encodeURIComponent(inp.value)); run(); }, 200); });
    function run() {
      const q = inp.value.trim().toLowerCase();
      EV.clear(out);
      if (q.length < 2) { out.append(el('p', { class: 'muted small', text: 'Skriv minst to tegn.' })); return; }
      if (!index) { out.append(el('p', { class: 'muted small', text: 'Bygger søkeindeksen …' })); setTimeout(() => { buildIndex(); run(); }, 30); return; }
      const words = q.split(/\s+/).filter(Boolean);
      const hits = index.map(e => {
        if (!words.every(wd => e.low.includes(wd))) return null;
        let score = 0;
        words.forEach(wd => { score += (e.low.split(wd).length - 1) + (norm(e.sec.title).includes(wd) ? 10 : 0); });
        return { e, score };
      }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 30);
      if (!hits.length) { out.append(el('p', { text: 'Ingen treff.' })); return; }
      out.append(el('p', { class: 'small muted', text: hits.length + ' treff' }));
      hits.forEach(({ e }) => {
        const lowT = e.text.toLowerCase(), at = Math.max(0, lowT.indexOf(words[0]));
        let snip = e.text.slice(Math.max(0, at - 70), at + 160);
        snip = esc(snip);
        words.forEach(wd => { snip = snip.replace(new RegExp('(' + wd.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>'); });
        out.append(el('a', { class: 'search-hit', href: '#/kapittel/' + e.ch.id + (e.sec.id ? '/' + e.sec.id : '') }, [
          el('span', { class: 'kicker', text: 'Kapittel ' + e.ch.nr + ' · ' + e.ch.title }), el('b', { text: e.sec.title }), el('p', { html: (at > 70 ? '… ' : '') + snip + ' …' })
        ]));
      });
    }
    run();
    setTimeout(() => inp.focus(), 50);
  }
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  EV.pages = EV.pages || {};
  Object.assign(EV.pages, {
    oving: ovingPage, fremgang: fremgangPage, repetisjon: repetisjonPage, ov: ovPage,
    prove: provePage, utfordring: utfordringPage, formler: formlerPage, sok: sokPage
  });
  EV.pageNav = { oving: 'oving', fremgang: 'fremgang', repetisjon: 'oving', ov: 'oving', prove: 'oving', utfordring: 'oving', formler: 'formler', sok: 'sok', feilsok: 'oving', kobling: 'oving' };
  void num;
})(window.EV);
