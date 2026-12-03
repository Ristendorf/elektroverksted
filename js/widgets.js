/* Felles byggeklosser til kapitlene: skyveknapper, bokser, formeltabeller,
   oppgavemotor og sideoppsett. */
(function (EV) {
  'use strict';
  const el = EV.el;

  /* ---------- Skyveknapp (lineær eller logaritmisk) ---------- */
  EV.slider = function (o) {
    o = Object.assign({ min: 0, max: 100, step: 1, value: 50, unit: '', log: false, sig: 3 }, o);
    const N = 1000;
    const toPos = v => o.log ? Math.round(N * Math.log(v / o.min) / Math.log(o.max / o.min)) : v;
    const fromPos = p => {
      if (!o.log) return +p;
      const v = o.min * Math.pow(o.max / o.min, p / N);
      // rund av til 3 gjeldende siffer
      return +v.toPrecision(3);
    };
    const input = el('input', { type: 'range', min: o.log ? 0 : o.min, max: o.log ? N : o.max, step: o.log ? 1 : o.step, value: toPos(o.value), 'aria-label': o.label });
    const out = el('output', { class: 'slider-val' });
    let value = o.value;
    const fmt = v => o.fmt ? o.fmt(v) : (o.unit ? EV.si(v, o.unit, o.sig) : EV.num(v, o.sig));
    const show = () => { out.textContent = fmt(value); };
    input.addEventListener('input', () => { value = fromPos(input.value); show(); o.oninput && o.oninput(value); });
    show();
    const wrap = el('label', { class: 'slider' }, [el('span', { class: 'slider-label', html: o.label }), input, out]);
    return {
      el: wrap,
      get: () => value,
      set(v, silent) { value = v; input.value = toPos(v); show(); if (!silent && o.oninput) o.oninput(value); }
    };
  };

  /* ---------- Bokser ---------- */
  const CALLOUT = {
    trap: { icon: '⚠', name: 'Fallgruve' },
    tip: { icon: '💡', name: 'Tips' },
    safety: { icon: '⛑', name: 'Sikkerhet' },
    note: { icon: 'ℹ', name: 'Merk' },
    book: { icon: '📖', name: 'Rettelse til boka' },
    aha: { icon: '✦', name: 'Aha' }
  };
  EV.callout = function (type, title, html) {
    const c = CALLOUT[type] || CALLOUT.note;
    return el('aside', { class: 'callout ' + type }, [
      el('div', { class: 'callout-head' }, [el('span', { class: 'callout-icon', 'aria-hidden': 'true', text: c.icon }), el('span', { class: 'callout-kind', text: c.name }), title ? el('strong', { text: title }) : null]),
      el('div', { class: 'callout-body', html })
    ]);
  };

  /** Liste med fallgruver: [[tittel, html], …] */
  EV.traps = function (items) {
    return el('div', { class: 'traps' }, items.map(([t, h, type]) => EV.callout(type || 'trap', t, h)));
  };

  /* ---------- Formeltabell ---------- */
  EV.formulaTable = function (rows) {
    return el('div', { class: 'table-wrap' }, el('table', { class: 'formulas' }, [
      el('thead', {}, el('tr', {}, [el('th', { text: 'Størrelse' }), el('th', { text: 'Formel' }), el('th', { text: 'Enhet' })])),
      el('tbody', {}, rows.map(r => el('tr', {}, [el('td', { html: r[0] }), el('td', { class: 'f', html: r[1] }), el('td', { html: r[2] || '' })])))
    ]));
  };

  /** Stor formel i midten */
  EV.formula = function (html, caption) {
    return el('div', { class: 'formula-big' }, [el('div', { class: 'f', html }), caption ? el('div', { class: 'cap', html: caption }) : null]);
  };

  /** Utregning som vises linje for linje */
  EV.steps = function (lines) {
    return '<ol class="steps">' + lines.map(l => '<li>' + l + '</li>').join('') + '</ol>';
  };

  /* ---------- Oppgavemotor ----------
     generators: [{ id, title, gen: () => ({ q, ask: [{label, unit, value, tol}], solution }) }] */
  EV.Quiz = function (container, opts) {
    const key = 'quiz:' + opts.key;
    const score = EV.store.get(key, { right: 0, tried: 0, byType: {} });
    let current = null, type = 'alle', checked = false;

    const root = el('div', { class: 'quiz' });
    const head = el('div', { class: 'quiz-head' });
    const sel = el('select', { 'aria-label': 'Oppgavetype', onchange: () => { type = sel.value; next(); } },
      [el('option', { value: 'alle' }, 'Alle oppgavetyper (tilfeldig)')].concat(opts.generators.map(g => el('option', { value: g.id }, g.title))));
    const scoreEl = el('span', { class: 'quiz-score' });
    head.append(sel, scoreEl);
    const card = el('div', { class: 'quiz-card' });
    root.append(head, card);
    container.appendChild(root);

    function showScore() {
      scoreEl.textContent = score.tried ? `${score.right} av ${score.tried} riktige` : 'Ingen forsøk ennå';
    }

    function next() {
      const pool = type === 'alle' ? opts.generators : opts.generators.filter(g => g.id === type);
      const g = EV.rnd.pick(pool);
      current = Object.assign({ gid: g.id, title: g.title }, g.gen());
      checked = false;
      draw();
    }

    function draw() {
      EV.clear(card);
      card.appendChild(el('div', { class: 'quiz-type', text: current.title }));
      card.appendChild(el('div', { class: 'quiz-q', html: current.q }));
      if (current.figure) card.appendChild(current.figure);
      const form = el('form', { class: 'quiz-form', onsubmit: e => { e.preventDefault(); check(); } });
      current.inputs = current.ask.map(a => {
        const inp = el('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': a.label });
        const fb = el('span', { class: 'fb' });
        form.appendChild(el('label', { class: 'quiz-field' }, [el('span', { html: a.label }), el('span', { class: 'inp' }, [inp, el('em', { html: a.unit || '' })]), fb]));
        return { inp, fb, a };
      });
      const btns = el('div', { class: 'row' }, [
        el('button', { type: 'submit', class: 'btn' }, 'Sjekk svaret'),
        el('button', { type: 'button', class: 'btn ghost', onclick: () => showSolution() }, 'Vis løsning'),
        el('button', { type: 'button', class: 'btn ghost', onclick: next }, 'Ny oppgave')
      ]);
      form.appendChild(btns);
      card.appendChild(form);
      card.appendChild(el('div', { class: 'quiz-solution', hidden: true }));
      card.appendChild(el('p', { class: 'muted small', text: 'Skriv tall med komma eller punktum. Du kan bruke prefiks: 4,7k, 220m, 33µ (eller 33u).' }));
      showScore();
    }

    function check() {
      let allRight = true, anyEmpty = false;
      for (const x of current.inputs) {
        const v = EV.parseNum(x.inp.value);
        if (!isFinite(v)) { anyEmpty = true; x.fb.textContent = ''; x.inp.classList.remove('right', 'wrong'); allRight = false; continue; }
        const tol = x.a.tol != null ? x.a.tol : 0.02;
        const ok = Math.abs(v - x.a.value) <= tol * Math.max(Math.abs(x.a.value), 1e-12);
        x.inp.classList.toggle('right', ok);
        x.inp.classList.toggle('wrong', !ok);
        x.fb.textContent = ok ? '✓ Riktig' : (Math.abs(v / x.a.value - 1000) < 30 || Math.abs(v / x.a.value - 0.001) < 0.00003 ? '✗ Sjekk prefikset (faktor 1000)' : '✗ Ikke helt');
        if (!ok) allRight = false;
      }
      if (anyEmpty && current.inputs.every(x => !isFinite(EV.parseNum(x.inp.value)))) return;
      if (!checked) {
        checked = true;
        score.tried++;
        if (allRight) score.right++;
        const bt = score.byType[current.gid] || { right: 0, tried: 0 };
        bt.tried++; if (allRight) bt.right++;
        score.byType[current.gid] = bt;
        EV.store.set(key, score);
      }
      showScore();
      if (allRight) showSolution(true);
    }

    function showSolution(ok) {
      const s = card.querySelector('.quiz-solution');
      s.hidden = false;
      s.innerHTML = (ok ? '<p class="success">Riktig! Slik regner du det:</p>' : '<h5>Løsningsforslag</h5>') + current.solution;
      if (!ok && !checked) { checked = true; score.tried++; EV.store.set(key, score); showScore(); }
    }

    next();
  };

  /* ---------- Sideoppsett for et kapittel ---------- */
  EV.chapterPage = function (container, ch, sections) {
    const page = el('article', { class: 'chapter' });
    const hero = el('header', { class: 'chapter-hero' }, [
      el('div', { class: 'chapter-nr', text: 'Kapittel ' + ch.nr }),
      el('h1', { text: ch.title }),
      el('p', { class: 'lead', html: ch.lead }),
      ch.question ? el('div', { class: 'big-question' }, [el('span', { text: 'Spørsmålet' }), el('p', { html: ch.question })]) : null
    ]);
    const toc = el('nav', { class: 'toc', 'aria-label': 'Innhold i kapittelet' }, [el('div', { class: 'toc-title', text: 'I dette kapittelet' })]);
    const tocList = el('ol');
    toc.appendChild(tocList);
    const body = el('div', { class: 'chapter-body' });
    for (const s of sections) {
      const sec = el('section', { id: s.id, class: 'sec' + (s.kind ? ' sec-' + s.kind : '') });
      sec.appendChild(el('h2', {}, [s.kicker ? el('span', { class: 'kicker', text: s.kicker }) : null, s.title]));
      body.appendChild(sec);
      try { s.render(sec); } catch (e) { console.error(e); sec.appendChild(el('p', { class: 'warn', text: 'Feil i denne delen: ' + e.message })); }
      tocList.appendChild(el('li', {}, el('a', { href: '#/kapittel/' + ch.id + '/' + s.id, 'data-sec': s.id, text: s.title })));
    }
    const layout = el('div', { class: 'chapter-layout' }, [toc, body]);
    page.append(hero, layout);
    page.appendChild(EV.chapterNav(ch));
    container.appendChild(page);

    // Marker aktiv seksjon i innholdslista: den siste seksjonen som har passert 35 % av skjermen
    const links = tocList.querySelectorAll('a');
    const secs = Array.from(body.querySelectorAll('section.sec'));
    let ticking = false;
    const mark = () => {
      ticking = false;
      if (!page.isConnected) { window.removeEventListener('scroll', onScroll); return; }
      let cur = secs[0];
      for (const s of secs) if (s.getBoundingClientRect().top < innerHeight * 0.35) cur = s;
      links.forEach(a => a.classList.toggle('active', cur && a.dataset.sec === cur.id));
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(mark); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    requestAnimationFrame(mark);
    return page;
  };

  EV.chapterNav = function (ch) {
    const list = EV.chapters.filter(c => c.render);
    const i = list.indexOf(ch);
    const prev = list[i - 1], next = list[i + 1];
    return el('nav', { class: 'chapter-nav' }, [
      prev ? el('a', { class: 'card-link', href: '#/kapittel/' + prev.id }, [el('small', { text: '← Forrige' }), el('span', { text: prev.nr + ' ' + prev.title })]) : el('span'),
      next ? el('a', { class: 'card-link right', href: '#/kapittel/' + next.id }, [el('small', { text: 'Neste →' }), el('span', { text: next.nr + ' ' + next.title })]) : el('span')
    ]);
  };

  /** Liten «nøkkeltall»-flis */
  EV.stat = function (label, valueEl, cls) {
    return el('div', { class: 'stat ' + (cls || '') }, [el('span', { class: 'stat-label', html: label }), valueEl]);
  };
})(window.EV);
