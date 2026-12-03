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

    // Fjern enheten hvis eleven har skrevet den ("45 m", "17 MΩ", "25 %")
    function val(x) {
      let s = String(x.inp.value).trim();
      const u = String(x.a.unit || '').replace(/<[^>]+>/g, '');
      if (u && s.endsWith(u)) s = s.slice(0, -u.length);
      return EV.parseNum(s);
    }

    function check() {
      let allRight = true, anyEmpty = false;
      for (const x of current.inputs) {
        const v = val(x);
        if (!isFinite(v)) { anyEmpty = true; x.fb.textContent = ''; x.inp.classList.remove('right', 'wrong'); allRight = false; continue; }
        const tol = x.a.tol != null ? x.a.tol : 0.02;
        const ok = Math.abs(v - x.a.value) <= tol * Math.max(Math.abs(x.a.value), 1e-12);
        x.inp.classList.toggle('right', ok);
        x.inp.classList.toggle('wrong', !ok);
        x.fb.textContent = ok ? '✓ Riktig' : (Math.abs(v / x.a.value - 1000) < 30 || Math.abs(v / x.a.value - 0.001) < 0.00003 ? '✗ Sjekk prefikset (faktor 1000)' : '✗ Ikke helt');
        if (!ok) allRight = false;
      }
      if (anyEmpty && current.inputs.every(x => !isFinite(val(x)))) return;
      if (!checked) {
        checked = true;
        score.tried++;
        if (allRight) score.right++;
        const bt = score.byType[current.gid] || { right: 0, tried: 0 };
        bt.tried++; if (allRight) bt.right++;
        score.byType[current.gid] = bt;
        EV.store.set(key, score);
        if (EV.progress) EV.progress.review(opts.key, current.gid, allRight);
      }
      showScore();
      if (allRight) showSolution(true);
    }

    function showSolution(ok) {
      const s = card.querySelector('.quiz-solution');
      s.hidden = false;
      s.innerHTML = (ok ? '<p class="success">Riktig! Slik regner du det:</p>' : '<h5>Løsningsforslag</h5>') + current.solution;
      if (!ok && !checked) { checked = true; score.tried++; EV.store.set(key, score); showScore(); if (EV.progress) EV.progress.review(opts.key, current.gid, false); }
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

  /* ---------- Skjemasymboler til figurer (SVG) ---------- */
  const S = EV.svg;
  EV.sym = {
    wire(pts, opts) {
      opts = opts || {};
      return S('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: opts.color || 'var(--wire)', 'stroke-width': opts.width || 2.5, 'stroke-dasharray': opts.dash || null, opacity: opts.opacity == null ? null : opts.opacity });
    },
    dot(x, y) { return S('circle', { cx: x, cy: y, r: 4, fill: 'var(--ink)' }); },
    /** Motstand med sentrum (x, y). label over/til høyre, value under/til høyre */
    resistor(x, y, horiz, label, value, opts) {
      opts = opts || {};
      const g = S('g', { opacity: opts.opacity == null ? null : opts.opacity });
      const st = { fill: opts.fill || 'var(--surface)', stroke: opts.stroke || 'var(--ink)', 'stroke-width': 2 };
      g.appendChild(S('rect', Object.assign(horiz ? { x: x - 26, y: y - 10, width: 52, height: 20 } : { x: x - 10, y: y - 26, width: 20, height: 52 }, st)));
      if (label) g.appendChild(S('text', horiz ? { x, y: y - 18, 'text-anchor': 'middle', text: label, style: 'font-weight:600' } : { x: x + 18, y: y - 4, text: label, style: 'font-weight:600' }));
      if (value) g.appendChild(S('text', horiz ? { x, y: y + 30, 'text-anchor': 'middle', text: value } : { x: x + 18, y: y + 16, text: value }));
      return g;
    },
    /** Spenningskilde med pluss oppover (vertikal) */
    battery(x, y, label, opts) {
      opts = opts || {};
      return S('g', { opacity: opts.opacity == null ? null : opts.opacity }, [
        S('line', { x1: x - 16, y1: y - 5, x2: x + 16, y2: y - 5, stroke: 'var(--ink)', 'stroke-width': 2.5 }),
        S('line', { x1: x - 9, y1: y + 5, x2: x + 9, y2: y + 5, stroke: 'var(--ink)', 'stroke-width': 6 }),
        S('text', { x: x + 20, y: y - 9, text: '+', style: 'font-weight:700' }),
        label ? S('text', Object.assign({ y: y + 5, text: label }, opts.labelRight ? { x: x + 22 } : { x: x - 22, 'text-anchor': 'end' })) : null
      ]);
    },
    /** Strømkilde (sirkel med pil oppover) */
    currentSource(x, y, label) {
      return S('g', {}, [
        S('circle', { cx: x, cy: y, r: 16, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 }),
        S('line', { x1: x, y1: y + 9, x2: x, y2: y - 7, stroke: 'var(--ink)', 'stroke-width': 2 }),
        S('path', { d: `M${x - 5},${y - 4} L${x},${y - 11} L${x + 5},${y - 4} Z`, fill: 'var(--ink)' }),
        label ? S('text', { x: x - 22, y: y + 5, 'text-anchor': 'end', text: label }) : null
      ]);
    },
    /** Pil langs en linje, for strømretning */
    arrow(x1, y1, x2, y2, label, color) {
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const c = color || 'var(--hot)';
      const hx = x2 - 9 * Math.cos(ang), hy = y2 - 9 * Math.sin(ang);
      const px = -Math.sin(ang) * 5, py = Math.cos(ang) * 5;
      return S('g', {}, [
        S('line', { x1, y1, x2: hx, y2: hy, stroke: c, 'stroke-width': 2.5 }),
        S('path', { d: `M${x2},${y2} L${hx + px},${hy + py} L${hx - px},${hy - py} Z`, fill: c }),
        label ? S('text', Math.abs(y2 - y1) > Math.abs(x2 - x1) ? { x: Math.max(x1, x2) + 8, y: (y1 + y2) / 2 + 4, text: label, style: `fill:${c};font-weight:600;font-size:13px` } : { x: (x1 + x2) / 2 + px * 2.4, y: (y1 + y2) / 2 + py * 2.4 + 4, 'text-anchor': 'middle', text: label, style: `fill:${c};font-weight:600;font-size:13px` }) : null
      ]);
    },
    terminal(x, y, label) {
      return S('g', {}, [S('circle', { cx: x, cy: y, r: 5, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 }), label ? S('text', { x: x + 9, y: y + 5, text: label, style: 'font-weight:700' }) : null]);
    },
    /** Instrument: sirkel med bokstav (V, A, W, Ω …) */
    meter(x, y, letter, color) {
      const c = color || 'var(--ink)';
      return S('g', {}, [
        S('circle', { cx: x, cy: y, r: 16, fill: 'var(--surface)', stroke: c, 'stroke-width': 2 }),
        S('text', { x, y: y + 5, 'text-anchor': 'middle', text: letter, style: 'font-weight:700;font-size:14px;fill:' + c })
      ]);
    },
    /** Spole (fire buer), sentrum (x, y), 52 px lang */
    coil(x, y, horiz, label, value, opts) {
      opts = opts || {};
      let d = '';
      for (let i = 0; i < 4; i++) d += horiz ? `M${x - 26 + i * 13},${y} a6.5,6.5 0 0 1 13,0 ` : `M${x},${y - 26 + i * 13} a6.5,6.5 0 0 1 0,13 `;
      const g = S('g', { opacity: opts.opacity == null ? null : opts.opacity }, [S('path', { d, fill: 'none', stroke: opts.stroke || 'var(--ink)', 'stroke-width': 2.5 })]);
      if (opts.core) g.appendChild(S('line', horiz ? { x1: x - 26, y1: y - 12, x2: x + 26, y2: y - 12, stroke: 'var(--ink)', 'stroke-width': 2 } : { x1: x - 12, y1: y - 26, x2: x - 12, y2: y + 26, stroke: 'var(--ink)', 'stroke-width': 2 }));
      if (label) g.appendChild(S('text', horiz ? { x, y: y - 16, 'text-anchor': 'middle', text: label, style: 'font-weight:600' } : { x: x + 14, y: y - 4, text: label, style: 'font-weight:600' }));
      if (value) g.appendChild(S('text', horiz ? { x, y: y + 22, 'text-anchor': 'middle', text: value } : { x: x + 14, y: y + 16, text: value }));
      return g;
    },
    /** Kondensator (to plater), sentrum (x, y) */
    capacitor(x, y, horiz, label, value, opts) {
      opts = opts || {};
      const st = { stroke: opts.stroke || 'var(--ink)', 'stroke-width': 3 };
      const g = S('g', { opacity: opts.opacity == null ? null : opts.opacity }, horiz ? [
        S('rect', { x: x - 4, y: y - 3, width: 8, height: 6, fill: 'var(--surface)' }),
        S('line', Object.assign({ x1: x - 5, y1: y - 14, x2: x - 5, y2: y + 14 }, st)), S('line', Object.assign({ x1: x + 5, y1: y - 14, x2: x + 5, y2: y + 14 }, st))
      ] : [
        S('rect', { x: x - 3, y: y - 4, width: 6, height: 8, fill: 'var(--surface)' }),
        S('line', Object.assign({ x1: x - 14, y1: y - 5, x2: x + 14, y2: y - 5 }, st)), S('line', Object.assign({ x1: x - 14, y1: y + 5, x2: x + 14, y2: y + 5 }, st))
      ]);
      if (label) g.appendChild(S('text', horiz ? { x, y: y - 20, 'text-anchor': 'middle', text: label, style: 'font-weight:600' } : { x: x + 20, y: y - 4, text: label, style: 'font-weight:600' }));
      if (value) g.appendChild(S('text', horiz ? { x, y: y + 30, 'text-anchor': 'middle', text: value } : { x: x + 20, y: y + 16, text: value }));
      return g;
    },
    /** Vekselspenningskilde (sirkel med sinus) */
    acSource(x, y, label, opts) {
      opts = opts || {};
      return S('g', {}, [
        S('circle', { cx: x, cy: y, r: 16, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 }),
        S('path', { d: `M${x - 9},${y} q4.5,-10 9,0 t9,0`, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2 }),
        label ? S('text', Object.assign({ y: y + 5, text: label }, opts.labelRight ? { x: x + 22 } : { x: x - 22, 'text-anchor': 'end' })) : null
      ]);
    },
    text(x, y, t, style, anchor) { return S('text', { x, y, text: t, style: style || 'font-size:13px', 'text-anchor': anchor || null }); }
  };

  /** Graf med akser og kurver. o: {x0,y0,w,h,xs:[min,max],ys:[min,max],logx,xl,yl,curves:[{fn,color,dash,n,width}]}. Returnerer {fx, fy}. */
  EV.plot = function (g, o) {
    const { x0, y0, w, h } = o, lx = o.logx;
    const fx = x => x0 + (lx ? Math.log(x / o.xs[0]) / Math.log(o.xs[1] / o.xs[0]) : (x - o.xs[0]) / (o.xs[1] - o.xs[0])) * w;
    const fy = y => y0 - (y - o.ys[0]) / (o.ys[1] - o.ys[0]) * h;
    const yAxis = o.ys[0] < 0 && o.ys[1] > 0 ? fy(0) : y0;
    g.append(
      S('line', { x1: x0, y1: yAxis, x2: x0 + w, y2: yAxis, class: 'axis' }), S('line', { x1: x0, y1: y0, x2: x0, y2: y0 - h, class: 'axis' }),
      o.xl ? S('text', { x: x0 + w, y: yAxis + 18, 'text-anchor': 'end', text: o.xl, style: 'font-size:12px' }) : S('g'),
      o.yl ? S('text', { x: x0 + 4, y: y0 - h - 6, text: o.yl, style: 'font-size:12px' }) : S('g')
    );
    (o.curves || []).forEach(c => {
      const n = c.n || 200, pts = [];
      for (let i = 0; i <= n; i++) {
        const x = lx ? o.xs[0] * Math.pow(o.xs[1] / o.xs[0], i / n) : o.xs[0] + (o.xs[1] - o.xs[0]) * i / n;
        const y = c.fn(x);
        if (isFinite(y)) pts.push(fx(x).toFixed(1) + ',' + EV.clamp(fy(y), y0 - h - 20, y0 + 20).toFixed(1));
      }
      g.appendChild(S('polyline', { points: pts.join(' '), fill: 'none', stroke: c.color || 'var(--accent)', 'stroke-width': c.width || 2.5, 'stroke-dasharray': c.dash || null }));
    });
    return { fx, fy };
  };

  /** Viserdiagram: piler. vecs: [{re, im, color, label, x0, y0, lx, ly}], scale = px per enhet */
  EV.phasors = function (g, cx, cy, vecs, scale) {
    vecs.forEach(p => {
      const sx = p.x0 != null ? p.x0 : cx, sy = p.y0 != null ? p.y0 : cy;
      const ex = sx + p.re * scale, ey = sy - p.im * scale;
      if (Math.hypot(ex - sx, ey - sy) < 2) return;
      g.appendChild(EV.sym.arrow(sx, sy, ex, ey, null, p.color));
      if (p.label) g.appendChild(S('text', { x: ex + (p.lx != null ? p.lx : 6), y: ey + (p.ly != null ? p.ly : -6), text: p.label, style: `fill:${p.color || 'var(--hot)'};font-weight:700;font-size:13px` }));
    });
  };

  /** Oppgaveliste for simulatorer utenfor labbenken. tasks: [{text, hint, check(state)}]. Kall update(state) etter hver endring. */
  EV.taskList = function (tasks, title) {
    const box = el('div', { class: 'sim-tasks' });
    const done = new Set();
    function update(state) {
      EV.clear(box);
      box.appendChild(el('h4', { text: title || 'Oppgaver' }));
      const ol = el('ol', { class: 'tasklist' });
      tasks.forEach((t, i) => {
        let ok = false;
        try { ok = !!t.check(state); } catch (e) { ok = false; }
        const was = done.has(i);
        if (ok) done.add(i);
        const d = done.has(i);
        ol.appendChild(el('li', { class: d ? 'done' + (!was ? ' just' : '') : '' }, [
          el('span', { class: 'check', 'aria-hidden': 'true', text: d ? '✓' : '' }),
          el('div', {}, [el('span', { html: t.text }), (!d && t.hint) ? el('details', {}, [el('summary', { text: 'Hint' }), el('p', { class: 'small', html: t.hint })]) : null])
        ]));
      });
      box.appendChild(ol);
      if (done.size === tasks.length) box.appendChild(el('p', { class: 'success', text: 'Alle oppgavene er løst. Bra jobba!' }));
    }
    return { el: box, update };
  };

  /** Komplekse tall for vekselstrøm */
  EV.cx = {
    c: (re, im) => ({ re, im: im || 0 }),
    add: (a, b) => ({ re: a.re + b.re, im: a.im + b.im }),
    sub: (a, b) => ({ re: a.re - b.re, im: a.im - b.im }),
    mul: (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re }),
    div: (a, b) => { const d = b.re * b.re + b.im * b.im; return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d }; },
    inv: b => { const d = b.re * b.re + b.im * b.im; return { re: b.re / d, im: -b.im / d }; },
    abs: a => Math.hypot(a.re, a.im),
    arg: a => Math.atan2(a.im, a.re),
    polar: (r, ph) => ({ re: r * Math.cos(ph), im: r * Math.sin(ph) }),
    scale: (a, k) => ({ re: a.re * k, im: a.im * k })
  };
  EV.deg = r => r * 180 / Math.PI;
  EV.rad = d => d * Math.PI / 180;

  /** Segmentknapper: EV.segmented([{value,label}], initial, onchange) */
  EV.segmented = function (items, initial, onchange) {
    const seg = el('div', { class: 'seg', role: 'group' });
    let cur = initial;
    items.forEach(it => {
      const b = el('button', { type: 'button', 'aria-pressed': String(it.value === cur), onclick: () => {
        cur = it.value;
        seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === String(cur))));
        onchange(cur);
      }, 'data-v': String(it.value) }, it.label);
      seg.appendChild(b);
    });
    return seg;
  };

  /** Figurramme med tittel og bildetekst */
  EV.figure = function (title, cap) {
    const f = el('div', { class: 'figure' });
    if (title) f.appendChild(el('h3', { html: title }));
    if (cap) f.appendChild(el('div', { class: 'cap', html: cap }));
    return f;
  };

  /** Liten «nøkkeltall»-flis */
  EV.stat = function (label, valueEl, cls) {
    return el('div', { class: 'stat ' + (cls || '') }, [el('span', { class: 'stat-label', html: label }), valueEl]);
  };
})(window.EV);
