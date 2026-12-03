/* Labbenken: et koblingsbrett der eleven bygger kretser og måler med
   voltmeter, amperemeter og ohmmeter. Brukes både som egen side og
   innebygd i kapitlene (med ferdige kretser og oppgaver). */
(function (EV) {
  'use strict';

  const S = 40;      // rutestørrelse i px
  const M = 24;      // marg
  const { solve, lampR } = EV.solver;

  const TOOLS = {
    select:    { label: 'Velg', tip: 'Klikk på en komponent for å endre den. Klikk på en bryter for å slå av og på.' },
    wire:      { label: 'Ledning', tip: 'Dra fra punkt til punkt. Ledninger kobles sammen der endepunktene møtes.' },
    battery:   { label: 'Batteri', tip: 'Dra for å plassere. Den lange streken er pluss.' },
    resistor:  { label: 'Motstand', tip: 'Dra for å plassere en motstand.' },
    lamp:      { label: 'Lampe', tip: 'Dra for å plassere en glødelampe.' },
    switch:    { label: 'Bryter', tip: 'Dra for å plassere en bryter. Klikk på den med Velg for å slå av og på.' },
    voltmeter: { label: 'Voltmeter', tip: 'Kobles PARALLELT over det du vil måle. Rød probe på det høyeste potensialet.' },
    ammeter:   { label: 'Amperemeter', tip: 'Kobles i SERIE: bryt kretsen og sett instrumentet inn i bruddet.' },
    ohmmeter:  { label: 'Ohmmeter', tip: 'Måler resistans. Komponenten må være spenningsløs.' },
    delete:    { label: 'Slett', tip: 'Klikk eller dra over det du vil fjerne.' }
  };

  const PREFIX_NAME = { battery: 'B', resistor: 'R', lamp: 'L', switch: 'S', voltmeter: 'V', ammeter: 'A', ohmmeter: 'Ω' };

  const DEFAULTS = {
    battery: { E: 12, Ri: 0.1 },
    resistor: { R: 100, Pmax: 5 },
    lamp: { U: 12, P: 3 },
    switch: { closed: true },
    voltmeter: {},
    ammeter: { range: 10 },
    ohmmeter: {},
    wire: {}
  };

  /* Små ikoner til verktøylinja (tegnes som SVG) */
  function toolIcon(t) {
    const s = (inner) => '<svg viewBox="0 0 40 20" width="34" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">' + inner + '</svg>';
    switch (t) {
      case 'select': return s('<path d="M14 2 L14 17 L18 13 L21 19 L24 18 L21 12 L26 12 Z" fill="currentColor" stroke="none"/>');
      case 'wire': return s('<line x1="2" y1="10" x2="38" y2="10"/><circle cx="2" cy="10" r="2" fill="currentColor"/><circle cx="38" cy="10" r="2" fill="currentColor"/>');
      case 'battery': return s('<line x1="2" y1="10" x2="16" y2="10"/><line x1="24" y1="10" x2="38" y2="10"/><line x1="16" y1="5" x2="16" y2="15" stroke-width="4"/><line x1="24" y1="2" x2="24" y2="18"/>');
      case 'resistor': return s('<line x1="2" y1="10" x2="10" y2="10"/><line x1="30" y1="10" x2="38" y2="10"/><rect x="10" y="5" width="20" height="10"/>');
      case 'lamp': return s('<line x1="2" y1="10" x2="12" y2="10"/><line x1="28" y1="10" x2="38" y2="10"/><circle cx="20" cy="10" r="8"/><line x1="14.5" y1="4.5" x2="25.5" y2="15.5"/><line x1="25.5" y1="4.5" x2="14.5" y2="15.5"/>');
      case 'switch': return s('<line x1="2" y1="14" x2="12" y2="14"/><line x1="28" y1="14" x2="38" y2="14"/><line x1="12" y1="14" x2="27" y2="5"/>');
      case 'voltmeter': return s('<line x1="2" y1="10" x2="11" y2="10"/><line x1="29" y1="10" x2="38" y2="10"/><circle cx="20" cy="10" r="9"/><text x="20" y="14.5" font-size="12" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">V</text>');
      case 'ammeter': return s('<line x1="2" y1="10" x2="11" y2="10"/><line x1="29" y1="10" x2="38" y2="10"/><circle cx="20" cy="10" r="9"/><text x="20" y="14.5" font-size="12" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">A</text>');
      case 'ohmmeter': return s('<line x1="2" y1="10" x2="11" y2="10"/><line x1="29" y1="10" x2="38" y2="10"/><circle cx="20" cy="10" r="9"/><text x="20" y="14.5" font-size="12" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">Ω</text>');
      case 'delete': return s('<line x1="13" y1="3" x2="27" y2="17"/><line x1="27" y1="3" x2="13" y2="17"/>');
    }
    return '';
  }

  function meterText(type, reading, status) {
    if (type === 'ammeter' && status === 'blown') return 'FUSE';
    if (type === 'ohmmeter') {
      if (status === 'live') return 'FEIL';
      if (reading === Infinity) return 'OL';
      return EV.si(reading, 'Ω', 4);
    }
    if (reading == null) return '----';
    const unit = type === 'voltmeter' ? 'V' : 'A';
    if (Math.abs(reading) < (type === 'voltmeter' ? 5e-4 : 5e-7)) return '0,000 ' + unit;
    return EV.si(reading, unit, 4);
  }
  EV.meterText = meterText;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ================================================================== */
  EV.Bench = function (container, opts) {
    opts = Object.assign({
      cols: 18, rows: 10,
      tools: Object.keys(TOOLS),
      circuit: { elements: [] },
      storageKey: null,
      tasks: null,
      presets: null,
      title: null,
      showSide: true
    }, opts || {});

    const self = this;
    const original = clone(opts.circuit);
    let circuit = clone(opts.circuit);
    if (opts.storageKey) {
      const saved = EV.store.get('bench:' + opts.storageKey, null);
      if (saved && saved.elements) circuit = saved;
    }
    let tool = 'select';
    let selected = null;
    let result = null;
    let showDots = true, showVolt = true, electron = false;
    const history = [];
    const phases = new Map();
    const tasksDone = new Set();
    let idCounter = 1;
    circuit.elements.forEach(e => { const n = parseInt(String(e.id).replace(/\D/g, ''), 10); if (n >= idCounter) idCounter = n + 1; });
    circuit.elements.forEach(e => { if (!e.id) e.id = 'e' + (idCounter++); });

    /* ---------- DOM ---------- */
    const root = EV.el('div', { class: 'bench' });
    const toolbar = EV.el('div', { class: 'bench-toolbar', role: 'toolbar', 'aria-label': 'Verktøy' });
    const main = EV.el('div', { class: 'bench-main' + (opts.showSide ? '' : ' no-side') });
    const canvasWrap = EV.el('div', { class: 'bench-canvas' });
    const side = EV.el('aside', { class: 'bench-side' });
    const tipBar = EV.el('div', { class: 'bench-tip' });
    const warnBox = EV.el('div', { class: 'bench-warnings', 'aria-live': 'polite' });

    const W = opts.cols * S + 2 * M, H = opts.rows * S + 2 * M;
    const svg = EV.svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'bench-svg', role: 'img', 'aria-label': 'Koblingsbrett' });
    const gGrid = EV.svg('g', { class: 'grid' });
    const gEls = EV.svg('g', { class: 'els' });
    const gJunc = EV.svg('g', { class: 'junctions' });
    const gDots = EV.svg('g', { class: 'dots' });
    const gLabels = EV.svg('g', { class: 'labels' });
    const gPrev = EV.svg('g', { class: 'preview' });
    svg.append(gGrid, gEls, gJunc, gDots, gLabels, gPrev);

    for (let x = 0; x <= opts.cols; x++) for (let y = 0; y <= opts.rows; y++) {
      gGrid.appendChild(EV.svg('circle', { cx: M + x * S, cy: M + y * S, r: 1.6 }));
    }
    canvasWrap.appendChild(svg);

    const meterBox = EV.el('div', { class: 'bench-meters' });
    const propBox = EV.el('div', { class: 'bench-props' });
    const taskBox = EV.el('div', { class: 'bench-tasks' });
    side.append(meterBox, propBox, taskBox);
    main.append(canvasWrap);
    if (opts.showSide) main.append(side);

    if (opts.title) root.append(EV.el('div', { class: 'bench-title', text: opts.title }));
    root.append(toolbar, tipBar, main, warnBox);
    container.appendChild(root);

    /* ---------- Verktøylinje ---------- */
    const toolBtns = {};
    const toolGroup = EV.el('div', { class: 'tool-group' });
    for (const t of opts.tools) {
      const b = EV.el('button', { class: 'tool', type: 'button', title: TOOLS[t].tip, 'aria-pressed': 'false', onclick: () => setTool(t) });
      b.innerHTML = toolIcon(t) + '<span>' + TOOLS[t].label + '</span>';
      toolBtns[t] = b;
      toolGroup.appendChild(b);
    }
    const viewGroup = EV.el('div', { class: 'tool-group view' });
    const mkToggle = (label, get, set, title) => {
      const b = EV.el('button', { class: 'toggle', type: 'button', title, onclick: () => { set(!get()); b.setAttribute('aria-pressed', String(get())); render(); } }, label);
      b.setAttribute('aria-pressed', String(get()));
      return b;
    };
    viewGroup.append(
      mkToggle('Strøm', () => showDots, v => showDots = v, 'Vis strømmen som bevegelige prikker'),
      mkToggle('Spenning', () => showVolt, v => showVolt = v, 'Farg ledningene etter potensial: rødt er høyt, grått er 0 V'),
      mkToggle('Elektronretning', () => electron, v => electron = v, 'Vis elektronenes vei (fra − til +) i stedet for teknisk strømretning (fra + til −)'),
      EV.el('button', { class: 'toggle', type: 'button', title: 'Angre (Ctrl+Z)', onclick: undo }, 'Angre'),
      EV.el('button', { class: 'toggle', type: 'button', title: 'Start på nytt med kretsen slik den var', onclick: () => { pushHistory(); circuit = clone(original); selected = null; tasksDone.clear(); update(); } }, 'Tilbakestill')
    );
    if (opts.presets && opts.presets.length) {
      const sel = EV.el('select', { class: 'preset', 'aria-label': 'Eksempelkretser', onchange: () => {
        const p = opts.presets[+sel.value];
        if (p) { pushHistory(); circuit = clone(p.circuit); selected = null; update(); }
        sel.value = '';
      } }, [EV.el('option', { value: '' }, 'Eksempelkretser …')].concat(opts.presets.map((p, i) => EV.el('option', { value: i }, p.name))));
      viewGroup.append(sel);
    }
    toolbar.append(toolGroup, viewGroup);

    function setTool(t) {
      tool = t;
      for (const k in toolBtns) toolBtns[k].setAttribute('aria-pressed', String(k === t));
      tipBar.textContent = TOOLS[t].tip;
      svg.dataset.tool = t;
    }

    /* ---------- Historikk ---------- */
    function pushHistory() { history.push(JSON.stringify(circuit)); if (history.length > 60) history.shift(); }
    function undo() { if (!history.length) return; circuit = JSON.parse(history.pop()); selected = null; update(); }

    /* ---------- Hjelpere ---------- */
    const px = p => [M + p[0] * S, M + p[1] * S];
    function toGrid(evt) {
      const pt = svg.createSVGPoint();
      pt.x = evt.clientX; pt.y = evt.clientY;
      const m = svg.getScreenCTM();
      if (!m) return [0, 0];
      const q = pt.matrixTransform(m.inverse());
      return [EV.clamp(Math.round((q.x - M) / S), 0, opts.cols), EV.clamp(Math.round((q.y - M) / S), 0, opts.rows)];
    }
    const byId = id => circuit.elements.find(e => e.id === id);
    const same = (p, q) => p[0] === q[0] && p[1] === q[1];

    function nextName(type) {
      const pre = PREFIX_NAME[type];
      if (!pre) return undefined;
      let n = 1;
      const names = new Set(circuit.elements.map(e => e.name));
      while (names.has(pre + n)) n++;
      return pre + n;
    }

    function addElement(type, a, b, silent) {
      if (!silent) pushHistory();
      if (type === 'wire') {
        // Ledninger deles i enkeltruter slik at T-koblinger alltid henger sammen
        const pts = [];
        const dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]);
        let p = a.slice();
        pts.push(p.slice());
        // Først vannrett, så loddrett (L-form ved skrå drag)
        while (p[0] !== b[0]) { p = [p[0] + dx, p[1]]; pts.push(p.slice()); }
        while (p[1] !== b[1]) { p = [p[0], p[1] + dy]; pts.push(p.slice()); }
        for (let i = 0; i + 1 < pts.length; i++) {
          const p1 = pts[i], p2 = pts[i + 1];
          const exists = circuit.elements.some(e => e.type === 'wire' && ((same(e.a, p1) && same(e.b, p2)) || (same(e.a, p2) && same(e.b, p1))));
          if (!exists) circuit.elements.push({ id: 'e' + (idCounter++), type: 'wire', a: p1, b: p2, props: {} });
        }
        return null;
      }
      const el = { id: 'e' + (idCounter++), type, a, b, props: clone(DEFAULTS[type]), name: nextName(type) };
      circuit.elements.push(el);
      return el;
    }

    function removeElement(id) {
      const el = byId(id);
      if (!el || el.props.fixed) return false;
      circuit.elements = circuit.elements.filter(e => e.id !== id);
      if (selected === id) selected = null;
      return true;
    }

    /* ---------- Tegning av ett element ---------- */
    function drawElement(el, r, vmax, vmin) {
      const [x1, y1] = px(el.a), [x2, y2] = px(el.b);
      const L = Math.hypot(x2 - x1, y2 - y1) || 1;
      const ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
      const cx = L / 2;
      const g = EV.svg('g', { transform: `translate(${x1} ${y1}) rotate(${ang})`, 'data-id': el.id, class: 'el el-' + el.type + (selected === el.id ? ' sel' : '') + (r && r.status !== 'ok' ? ' st-' + r.status : '') + (el.props.fixed ? ' fixed' : '') });
      const col = v => (showVolt && r ? EV.voltColor(v - vmin, vmax - vmin) : 'var(--wire)');
      const ca = r ? col(r.Va) : 'var(--wire)', cb = r ? col(r.Vb) : 'var(--wire)';
      const lead = (from, to, c) => EV.svg('line', { x1: from, y1: 0, x2: to, y2: 0, class: 'lead', stroke: c });

      g.appendChild(EV.svg('line', { x1: 0, y1: 0, x2: L, y2: 0, class: 'hit' }));

      switch (el.type) {
        case 'wire':
          g.appendChild(lead(0, L, ca));
          break;
        case 'resistor': {
          g.append(lead(0, cx - 20, ca), lead(cx + 20, L, cb));
          let fill = 'var(--surface)';
          if (r && el.props.Pmax) {
            const t = EV.clamp(r.P / el.props.Pmax, 0, 1.5);
            if (t > 0.3) fill = `color-mix(in oklab, var(--surface) ${Math.round(100 - EV.clamp((t - 0.3) / 1.2, 0, 1) * 100)}%, #ff5a1f)`;
          }
          g.appendChild(EV.svg('rect', { x: cx - 20, y: -7, width: 40, height: 14, class: 'body', fill }));
          break;
        }
        case 'battery':
          g.append(lead(0, cx - 4, ca), lead(cx + 4, L, cb));
          g.appendChild(EV.svg('line', { x1: cx - 4, y1: -8, x2: cx - 4, y2: 8, class: 'plate neg' }));
          g.appendChild(EV.svg('line', { x1: cx + 4, y1: -16, x2: cx + 4, y2: 16, class: 'plate pos' }));
          g.appendChild(EV.svg('text', { x: cx + 13, y: -10, class: 'pol', text: '+' }));
          g.appendChild(EV.svg('text', { x: cx - 13, y: -10, class: 'pol', text: '−' }));
          break;
        case 'lamp': {
          g.append(lead(0, cx - 14, ca), lead(cx + 14, L, cb));
          const glow = r ? EV.clamp(r.glow || 0, 0, 1.6) : 0;
          if (glow > 0.02) g.appendChild(EV.svg('circle', { cx, cy: 0, r: 14 + 18 * Math.min(glow, 1.2), class: 'halo', style: `opacity:${Math.min(0.75, glow * 0.7)}` }));
          g.appendChild(EV.svg('circle', { cx, cy: 0, r: 14, class: 'body', fill: glow > 0.02 ? `color-mix(in oklab, var(--surface) ${Math.round(100 - Math.min(glow, 1) * 85)}%, #ffd23f)` : 'var(--surface)' }));
          const d = 9.9;
          g.appendChild(EV.svg('line', { x1: cx - d, y1: -d, x2: cx + d, y2: d, class: 'sym' }));
          g.appendChild(EV.svg('line', { x1: cx + d, y1: -d, x2: cx - d, y2: d, class: 'sym' }));
          break;
        }
        case 'switch': {
          g.append(lead(0, cx - 16, ca), lead(cx + 16, L, cb));
          g.appendChild(EV.svg('circle', { cx: cx - 16, cy: 0, r: 3, class: 'pin' }));
          g.appendChild(EV.svg('circle', { cx: cx + 16, cy: 0, r: 3, class: 'pin' }));
          const closed = el.props.closed;
          g.appendChild(EV.svg('line', { x1: cx - 16, y1: 0, x2: closed ? cx + 16 : cx + 13, y2: closed ? 0 : -16, class: 'lever', stroke: ca }));
          break;
        }
        case 'voltmeter': case 'ammeter': case 'ohmmeter':
          g.append(lead(0, cx - 17, ca), lead(cx + 17, L, cb));
          g.appendChild(EV.svg('circle', { cx, cy: 0, r: 17, class: 'body meter' }));
          g.appendChild(EV.svg('circle', { cx: cx + 23, cy: 0, r: 3.2, class: 'probe red' }));
          g.appendChild(EV.svg('circle', { cx: cx - 23, cy: 0, r: 3.2, class: 'probe black' }));
          break;
      }
      return { g, x1, y1, x2, y2, L };
    }

    /* ---------- Etiketter (ikke rotert) ---------- */
    function drawLabel(el, r) {
      const [x1, y1] = px(el.a), [x2, y2] = px(el.b);
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      const horiz = Math.abs(x2 - x1) >= Math.abs(y2 - y1);
      const out = [];
      const isMeter = ['voltmeter', 'ammeter', 'ohmmeter'].includes(el.type);
      if (isMeter) {
        out.push(EV.svg('text', { x: mx, y: my + 5.5, class: 'meter-letter', text: el.type === 'voltmeter' ? 'V' : el.type === 'ammeter' ? 'A' : 'Ω' }));
        const txt = r ? meterText(el.type, r.reading, r.status) : '';
        const bad = r && r.status !== 'ok';
        const w = Math.max(64, txt.length * 8.6 + 14);
        let lx = horiz ? mx - w / 2 : mx + 26, ly = horiz ? my - 46 : my - 13;
        // Hold displayet innenfor brettet
        if (!horiz && lx + w > W - 2) lx = mx - 26 - w;
        if (horiz) lx = EV.clamp(lx, 2, W - w - 2);
        if (horiz && ly < 16) ly = my + 22;
        out.push(EV.svg('rect', { x: lx, y: ly, width: w, height: 25, rx: 5, class: 'lcd' + (bad ? ' bad' : '') }));
        out.push(EV.svg('text', { x: lx + w / 2, y: ly + 17.5, class: 'lcd-text' + (bad ? ' bad' : ''), text: txt }));
        out.push(EV.svg('text', { x: horiz ? mx : lx + w / 2, y: horiz ? ly - 5 : ly + 39, class: 'name', text: el.name || '' }));
        return out;
      }
      if (el.type === 'wire') return out;
      let txt = el.name || '';
      if (el.type === 'resistor') txt += ' ' + EV.si(el.props.R, 'Ω');
      if (el.type === 'battery') txt += ' ' + EV.si(el.props.E, 'V');
      if (el.type === 'lamp') txt += ' ' + EV.num(el.props.U) + ' V/' + EV.num(el.props.P) + ' W';
      if (el.type === 'switch') txt += el.props.closed ? ' (på)' : ' (av)';
      const off = el.type === 'battery' || el.type === 'lamp' ? 32 : 26;
      const tw = txt.length * 6.6;
      if (horiz) out.push(EV.svg('text', { x: mx, y: my - off + 2, class: 'name', text: txt }));
      else if (mx + off + tw > W - 2) out.push(EV.svg('text', { x: mx - off, y: my + 4, class: 'name', 'text-anchor': 'end', text: txt }));
      else out.push(EV.svg('text', { x: mx + off, y: my + 4, class: 'name', 'text-anchor': 'start', text: txt }));
      return out;
    }

    /* ---------- Strømprikker ---------- */
    let dotSets = [];
    function buildDots(geoms) {
      EV.clear(gDots);
      dotSets = [];
      if (!result || !showDots) return;
      for (const { el, x1, y1, x2, y2, L } of geoms) {
        if (el.type === 'voltmeter' || el.type === 'ohmmeter') continue;
        const r = result.el.get(el.id);
        if (!r || Math.abs(r.I) < 1e-6) continue;
        const n = Math.max(1, Math.round(L / 16));
        const circles = [];
        for (let i = 0; i < n; i++) { const c = EV.svg('circle', { r: 2.6, class: electron ? 'dot e' : 'dot' }); gDots.appendChild(c); circles.push(c); }
        const speed = 22 * Math.log10(1 + Math.abs(r.I) / 1e-3) * (r.I > 0 ? 1 : -1) * (electron ? -1 : 1);
        dotSets.push({ id: el.id, x1, y1, x2, y2, L, circles, speed, spacing: L / n });
      }
      placeDots(0);
    }
    function placeDots(dt) {
      for (const d of dotSets) {
        let ph = (phases.get(d.id) || 0) + d.speed * dt;
        ph = ((ph % d.spacing) + d.spacing) % d.spacing;
        phases.set(d.id, ph);
        d.circles.forEach((c, i) => {
          const t = (ph + i * d.spacing) / d.L;
          c.setAttribute('cx', d.x1 + (d.x2 - d.x1) * t);
          c.setAttribute('cy', d.y1 + (d.y2 - d.y1) * t);
        });
      }
    }
    EV.animate(svg, dt => { if (dotSets.length) placeDots(dt); });

    /* ---------- Hovedtegning ---------- */
    function render() {
      EV.clear(gEls); EV.clear(gLabels); EV.clear(gJunc);
      const vmax = result ? result.vmax : 0, vmin = result ? result.vmin : 0;
      const geoms = [];
      const count = new Map();
      const order = circuit.elements.slice().sort((a, b) => (a.type === 'wire' ? 0 : 1) - (b.type === 'wire' ? 0 : 1));
      for (const el of order) {
        const r = result ? result.el.get(el.id) : null;
        const gm = drawElement(el, r, vmax, vmin);
        gEls.appendChild(gm.g);
        geoms.push(Object.assign({ el }, gm));
        for (const l of drawLabel(el, r)) gLabels.appendChild(l);
        for (const p of [el.a, el.b]) { const k = p.join(','); count.set(k, (count.get(k) || 0) + 1); }
      }
      // Knutepunkter: der tre eller flere ledere møtes
      for (const [k, n] of count) if (n >= 3) {
        const [x, y] = k.split(',').map(Number);
        const [X, Y] = px([x, y]);
        gJunc.appendChild(EV.svg('circle', { cx: X, cy: Y, r: 4, class: 'junction' }));
      }
      buildDots(geoms);
      renderSide();
    }

    /* ---------- Sidepanel ---------- */
    function renderSide() {
      // Instrumenter
      EV.clear(meterBox);
      const meters = circuit.elements.filter(e => ['voltmeter', 'ammeter', 'ohmmeter'].includes(e.type));
      meterBox.appendChild(EV.el('h4', { text: 'Instrumenter' }));
      if (!meters.length) meterBox.appendChild(EV.el('p', { class: 'muted small', text: 'Ingen instrumenter koblet til ennå. Velg voltmeter, amperemeter eller ohmmeter i verktøylinja.' }));
      for (const m of meters) {
        const r = result && result.el.get(m.id);
        const bad = r && r.status !== 'ok';
        const card = EV.el('button', { type: 'button', class: 'meter-card' + (bad ? ' bad' : '') + (selected === m.id ? ' sel' : ''), onclick: () => { selected = m.id; render(); } }, [
          EV.el('span', { class: 'meter-name', text: m.name + ' · ' + TOOLS[m.type].label }),
          EV.el('span', { class: 'meter-value', text: r ? meterText(m.type, r.reading, r.status) : '' })
        ]);
        meterBox.appendChild(card);
      }
      // Egenskaper
      EV.clear(propBox);
      const el = selected && byId(selected);
      if (el) propBox.appendChild(propsPanel(el));
      // Oppgaver
      renderTasks();
      // Advarsler
      EV.clear(warnBox);
      if (result) for (const w of result.warnings) {
        warnBox.appendChild(EV.el('div', { class: 'warn' }, [EV.el('strong', { text: (byId(w.id) && byId(w.id).name ? byId(w.id).name + ': ' : '') }), w.text]));
      }
    }

    function numField(label, unit, value, onset, hint) {
      const inp = EV.el('input', { type: 'text', inputmode: 'decimal', value: EV.num(value, 4).replace(/ /g, ''), 'aria-label': label });
      inp.addEventListener('change', () => {
        const v = EV.parseNum(inp.value);
        if (isFinite(v) && v >= 0) { pushHistory(); onset(v); update(); }
        else inp.classList.add('invalid');
      });
      return EV.el('label', { class: 'field' }, [EV.el('span', { text: label }), EV.el('span', { class: 'inp' }, [inp, EV.el('em', { text: unit })]), hint ? EV.el('small', { class: 'muted', text: hint }) : null]);
    }

    function propsPanel(el) {
      const box = EV.el('div', { class: 'props' });
      const r = result && result.el.get(el.id);
      const titles = { wire: 'Ledning', battery: 'Batteri', resistor: 'Motstand', lamp: 'Glødelampe', switch: 'Bryter', voltmeter: 'Voltmeter', ammeter: 'Amperemeter', ohmmeter: 'Ohmmeter' };
      box.appendChild(EV.el('h4', { text: (el.name ? el.name + ' – ' : '') + titles[el.type] }));
      const locked = !!el.props.fixed;
      const info = (t) => box.appendChild(EV.el('p', { class: 'small', html: t }));
      switch (el.type) {
        case 'battery':
          if (!locked) {
            box.appendChild(numField('Ems E', 'V', el.props.E, v => el.props.E = v));
            box.appendChild(numField('Indre resistans Ri', 'Ω', el.props.Ri, v => el.props.Ri = Math.max(v, 1e-4)));
          } else info(`E = ${EV.si(el.props.E, 'V')}, Ri = ${EV.si(el.props.Ri, 'Ω')}`);
          if (r) info(`Klemmespenning U<sub>k</sub> = ${EV.si(r.Uk, 'V')}<br>Strøm ut av +: ${EV.si(r.I, 'A')}<br>Avgitt effekt: ${EV.si(r.P, 'W')}`);
          break;
        case 'resistor':
          if (!locked) {
            box.appendChild(numField('Resistans R', 'Ω', el.props.R, v => el.props.R = Math.max(v, 1e-3), 'Du kan skrive 4,7k eller 2k2'));
            box.appendChild(numField('Tåler (merkeeffekt)', 'W', el.props.Pmax, v => el.props.Pmax = v));
          } else info(`R = ${EV.si(el.props.R, 'Ω')}`);
          if (r) info(`Spenning: ${EV.si(Math.abs(r.Va - r.Vb), 'V')}<br>Strøm: ${EV.si(Math.abs(r.I), 'A')}<br>Effekt: ${EV.si(Math.abs(r.P), 'W')}`);
          break;
        case 'lamp':
          if (!locked) {
            box.appendChild(numField('Merkespenning', 'V', el.props.U, v => el.props.U = Math.max(v, 0.1)));
            box.appendChild(numField('Merkeeffekt', 'W', el.props.P, v => el.props.P = Math.max(v, 0.01)));
          }
          info(`Resistans (varm): R = U²/P = ${EV.si(lampR(el.props), 'Ω')}`);
          if (r) info(`Får nå ${EV.si(Math.abs(r.P), 'W')} (${Math.round(100 * Math.abs(r.P) / el.props.P)} % av merkeeffekten)`);
          break;
        case 'switch':
          box.appendChild(EV.el('button', { type: 'button', class: 'btn', onclick: () => { pushHistory(); el.props.closed = !el.props.closed; update(); } }, el.props.closed ? 'Slå av (åpne)' : 'Slå på (lukke)'));
          break;
        case 'voltmeter':
          info('Kobles <b>parallelt</b> over komponenten. Indre resistans 10 MΩ, så nesten ingen strøm går gjennom det. Rød probe (●) viser positiv verdi når den står på høyest potensial.');
          break;
        case 'ammeter':
          info('Kobles i <b>serie</b>: strømmen må gå gjennom instrumentet. Det har nesten ingen indre resistans. Sikringen tåler ' + EV.si(el.props.range || 10, 'A') + '. Positiv verdi betyr at strømmen går inn i rød probe (●).');
          if (el.props.blown) box.appendChild(EV.el('button', { type: 'button', class: 'btn', onclick: () => { el.props.blown = false; update(); } }, 'Bytt sikring'));
          break;
        case 'ohmmeter':
          info('Måler resistansen mellom probene. Komponenten må være <b>spenningsløs</b>. Ohmmeteret måler alt som ligger mellom probene, også parallelle veier gjennom resten av kretsen. Koble derfor fra minst én leder.');
          break;
        case 'wire':
          if (r && Math.abs(r.I) > 1e-6) info('Strøm i ledningen: ' + EV.si(Math.abs(r.I), 'A'));
          break;
      }
      const row = EV.el('div', { class: 'row' });
      if (['battery', 'voltmeter', 'ammeter', 'ohmmeter'].includes(el.type) && !locked) {
        row.appendChild(EV.el('button', { type: 'button', class: 'btn ghost', onclick: () => { pushHistory(); const t = el.a; el.a = el.b; el.b = t; if (el.type === 'ammeter') el.props.blown = false; update(); } }, el.type === 'battery' ? 'Snu polariteten' : 'Bytt probene'));
      }
      if (!locked) row.appendChild(EV.el('button', { type: 'button', class: 'btn ghost danger', onclick: () => { pushHistory(); removeElement(el.id); update(); } }, 'Slett'));
      else row.appendChild(EV.el('span', { class: 'muted small', text: 'Denne delen av oppgaven kan ikke endres.' }));
      box.appendChild(row);
      return box;
    }

    /* ---------- Oppgaver ---------- */
    function taskCtx() {
      const res = result;
      const named = n => circuit.elements.find(e => e.name === n);
      return {
        circuit, res,
        el: n => named(n),
        r: n => { const e = named(n); return e && res ? res.el.get(e.id) : null; },
        readings: type => circuit.elements.filter(e => e.type === type).map(e => ({ el: e, r: res.el.get(e.id) })).filter(x => x.r && x.r.status !== 'blown' && x.r.status !== 'live' && x.r.reading != null),
        /** finnes et instrument av typen som viser verdien (± tol, relativ)? */
        shows(type, value, tol) {
          tol = tol || 0.02;
          return this.readings(type).some(x => Math.abs(Math.abs(x.r.reading) - Math.abs(value)) <= tol * Math.max(Math.abs(value), 1e-9) && x.r.status !== 'parallel' && x.r.status !== 'series');
        }
      };
    }
    function renderTasks() {
      EV.clear(taskBox);
      if (!opts.tasks || !opts.tasks.length || !result) return;
      const ctx = taskCtx();
      taskBox.appendChild(EV.el('h4', { text: 'Oppgaver i labben' }));
      const ol = EV.el('ol', { class: 'tasklist' });
      opts.tasks.forEach((t, i) => {
        let ok = false;
        try { ok = !!t.check(ctx); } catch (e) { ok = false; }
        const was = tasksDone.has(i);
        if (ok) tasksDone.add(i);
        const done = tasksDone.has(i);
        ol.appendChild(EV.el('li', { class: done ? 'done' + (!was ? ' just' : '') : '' }, [
          EV.el('span', { class: 'check', 'aria-hidden': 'true', text: done ? '✓' : '' }),
          EV.el('div', {}, [EV.el('span', { html: t.text }), (!done && t.hint) ? EV.el('details', {}, [EV.el('summary', { text: 'Hint' }), EV.el('p', { class: 'small', html: t.hint })]) : null])
        ]));
      });
      taskBox.appendChild(ol);
      if (tasksDone.size === opts.tasks.length) taskBox.appendChild(EV.el('p', { class: 'success', text: 'Alle oppgavene i labben er løst. Bra jobba!' }));
    }

    /* ---------- Oppdatering ---------- */
    function update() {
      result = solve(circuit);
      if (opts.storageKey) EV.store.set('bench:' + opts.storageKey, circuit);
      render();
      if (opts.onChange) opts.onChange(result, circuit);
    }

    /* ---------- Pekerhendelser ---------- */
    let drag = null;
    function hitId(evt) {
      const t = evt.target.closest && evt.target.closest('g.el');
      return t ? t.getAttribute('data-id') : null;
    }
    svg.addEventListener('pointerdown', evt => {
      if (evt.button !== 0) return;
      const id = hitId(evt);
      const gp = toGrid(evt);
      if (tool === 'select') {
        if (id) {
          const el = byId(id);
          if (el.type === 'switch') { pushHistory(); el.props.closed = !el.props.closed; }
          if (el.type === 'ammeter' && el.props.blown) el.props.blown = false;
          selected = id;
          update();
        } else { selected = null; render(); }
        return;
      }
      if (tool === 'delete') {
        drag = { mode: 'delete', pushed: false };
        if (id) { pushHistory(); drag.pushed = true; if (removeElement(id)) update(); }
        svg.setPointerCapture(evt.pointerId);
        return;
      }
      drag = { mode: 'place', start: gp, end: gp };
      svg.setPointerCapture(evt.pointerId);
      drawPreview();
    });
    svg.addEventListener('pointermove', evt => {
      if (!drag) return;
      if (drag.mode === 'delete') {
        const t = document.elementFromPoint(evt.clientX, evt.clientY);
        const g = t && t.closest && t.closest('g.el');
        if (g) { if (!drag.pushed) { pushHistory(); drag.pushed = true; } if (removeElement(g.getAttribute('data-id'))) update(); }
        return;
      }
      let gp = toGrid(evt);
      if (tool !== 'wire') {
        const dx = gp[0] - drag.start[0], dy = gp[1] - drag.start[1];
        gp = Math.abs(dx) >= Math.abs(dy) ? [gp[0], drag.start[1]] : [drag.start[0], gp[1]];
      }
      drag.end = gp;
      drawPreview();
    });
    const finishDrag = () => {
      if (!drag) return;
      const d = drag; drag = null;
      EV.clear(gPrev);
      if (d.mode !== 'place') return;
      let { start, end } = d;
      if (tool === 'wire') {
        if (!same(start, end)) { addElement('wire', start, end); update(); }
        return;
      }
      let dx = end[0] - start[0], dy = end[1] - start[1];
      let len = Math.abs(dx) + Math.abs(dy);
      if (len === 0) { dx = 1; dy = 0; }
      if (len < 2) {
        const ux = Math.sign(dx), uy = Math.sign(dy);
        end = [start[0] + ux * 2, start[1] + uy * 2];
        if (end[0] > opts.cols) end[0] = start[0] - 2;
        if (end[1] > opts.rows) end[1] = start[1] - 2;
        if (end[0] < 0 || end[1] < 0) return;
      }
      const el = addElement(tool, start, end);
      selected = el ? el.id : null;
      update();
    };
    svg.addEventListener('pointerup', finishDrag);
    svg.addEventListener('pointercancel', () => { drag = null; EV.clear(gPrev); });

    function drawPreview() {
      EV.clear(gPrev);
      if (!drag || drag.mode !== 'place') return;
      const [x1, y1] = px(drag.start), [x2, y2] = px(drag.end);
      gPrev.appendChild(EV.svg('circle', { cx: x1, cy: y1, r: 5 }));
      if (tool === 'wire') {
        gPrev.appendChild(EV.svg('polyline', { points: `${x1},${y1} ${x2},${y1} ${x2},${y2}` }));
      } else gPrev.appendChild(EV.svg('line', { x1, y1, x2, y2 }));
      gPrev.appendChild(EV.svg('circle', { cx: x2, cy: y2, r: 5 }));
    }

    root.tabIndex = -1;
    root.addEventListener('keydown', evt => {
      if (evt.target.tagName === 'INPUT') return;
      if ((evt.key === 'Delete' || evt.key === 'Backspace') && selected) { pushHistory(); removeElement(selected); update(); evt.preventDefault(); }
      if (evt.key === 'Escape') { selected = null; setTool('select'); render(); }
      if ((evt.ctrlKey || evt.metaKey) && evt.key.toLowerCase() === 'z') { undo(); evt.preventDefault(); }
    });

    setTool(opts.tools.includes('select') ? 'select' : opts.tools[0]);
    update();

    /* ---------- Offentlig API ---------- */
    self.getCircuit = () => circuit;
    self.getResult = () => result;
    self.setCircuit = c => { pushHistory(); circuit = clone(c); selected = null; update(); };
    self.update = update;
    self.root = root;
  };
})(window.EV);
