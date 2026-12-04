/* GRAFCET (IEC 60848): trinn med handlinger, overganger med betingelser, kjøring som egen «PLS»,
   oversetting til stigediagram (Sett/Tilbakestill-metoden) og en editor som tegner diagrammet. */
(function (EV) {
  'use strict';
  const P = EV.PLS;

  /* ---------- Betingelser: /S0 + B1 · ↑S1 · t/X3/5s ---------- */
  function tokenize(s) {
    const out = []; let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      const tm = s.slice(i).match(/^t\s*\/\s*X(\d+)\s*\/\s*(\d+(?:[.,]\d+)?)\s*s\b/i);
      if (tm) { out.push({ k: 'timer', n: +tm[1], d: +tm[2].replace(',', '.') }); i += tm[0].length; continue; }
      if ('+|'.includes(ch)) { out.push({ k: 'or' }); i++; continue; }
      if ('·*&'.includes(ch)) { out.push({ k: 'and' }); i++; continue; }
      if ('/!¬'.includes(ch)) { out.push({ k: 'not' }); i++; continue; }
      if ('↑^'.includes(ch)) { out.push({ k: 'up' }); i++; continue; }
      if (ch === '↓') { out.push({ k: 'down' }); i++; continue; }
      if (ch === '(' || ch === ')') { out.push({ k: ch }); i++; continue; }
      const m = s.slice(i).match(/^%?[A-Za-zÆØÅæøå_][\wÆØÅæøå]*(?:\.\d)?/);
      if (m) { out.push({ k: 'name', v: m[0] }); i += m[0].length; continue; }
      if (ch === '1' || ch === '0') { out.push({ k: 'const', v: ch === '1' }); i++; continue; }
      throw new Error('Ukjent tegn «' + ch + '».');
    }
    return out;
  }
  function parse(s) {
    const tk = tokenize(String(s || '')); let p = 0;
    if (!tk.length) throw new Error('Betingelsen er tom. Skriv 1 hvis overgangen alltid skal gå.');
    const peek = () => tk[p], eat = k => { if (!tk[p] || tk[p].k !== k) throw new Error(k === ')' ? 'Mangler «)».' : 'Uventet slutt.'); return tk[p++]; };
    function or() { let a = and(); while (peek() && peek().k === 'or') { p++; a = { op: 'or', a, b: and() }; } return a; }
    function and() { let a = un(); while (peek() && peek().k === 'and') { p++; a = { op: 'and', a, b: un() }; } return a; }
    function un() {
      const t = peek(); if (!t) throw new Error('Betingelsen slutter for tidlig.');
      if (t.k === 'not') { p++; return { op: 'not', a: un() }; }
      if (t.k === 'up' || t.k === 'down') { p++; const a = atom(); if (a.op !== 'var') throw new Error('Flanke (↑ ↓) kan bare stå foran ett signal.'); a.edge = t.k; return a; }
      return atom();
    }
    function atom() {
      const t = tk[p++];
      if (!t) throw new Error('Betingelsen slutter for tidlig.');
      if (t.k === '(') { const e = or(); eat(')'); return e; }
      if (t.k === 'const') return { op: 'const', v: t.v };
      if (t.k === 'timer') return { op: 'timer', n: t.n, d: t.d };
      if (t.k === 'name') return { op: 'var', name: t.v };
      throw new Error('Uventet «' + (t.k === 'and' ? '·' : t.k === 'or' ? '+' : t.k) + '». Bruk · for OG, + for ELLER og / for IKKE.');
    }
    const e = or();
    if (p < tk.length) throw new Error('Mangler · eller + mellom signalene (ved «' + (tk[p].v || tk[p].k) + '»).');
    return e;
  }

  /* ---------- Sjekk av hele GRAFCET-en ---------- */
  function compile(g, io, symbols) {
    const syms = P.symbolMap(io, symbols), errors = [], steps = {};
    (g.steps || []).forEach(s => {
      if (steps[s.n]) errors.push({ at: 'X' + s.n, msg: 'Trinn ' + s.n + ' finnes to ganger.' });
      const acts = [];
      (s.act || []).forEach(a => {
        const addr = P.resolve(a, syms);
        if (!addr) errors.push({ at: 'X' + s.n, msg: 'Handlingen «' + a + '» i trinn ' + s.n + ' er ikke et kjent symbol eller en adresse.' });
        else if (!/^[QM]/.test(addr)) errors.push({ at: 'X' + s.n, msg: 'Handlingen «' + a + '» i trinn ' + s.n + ' må være en utgang (Q) eller et merke (M).' });
        else acts.push(addr);
      });
      steps[s.n] = { n: s.n, init: !!s.init, acts };
    });
    if (!(g.steps || []).some(s => s.init)) errors.push({ at: '', msg: 'GRAFCET-en mangler initialtrinn (dobbel ramme). Kryss av for «Initialtrinn» på trinnet som skal være aktivt ved start.' });
    const trans = (g.trans || []).map(t => {
      const o = { id: t.id, from: t.from, to: t.to, cond: t.cond, ast: null };
      if (!steps[t.from]) errors.push({ at: 'T' + t.id, msg: 'Overgang T' + t.id + ' går fra trinn ' + t.from + ', som ikke finnes.' });
      if (!steps[t.to]) errors.push({ at: 'T' + t.id, msg: 'Overgang T' + t.id + ' går til trinn ' + t.to + ', som ikke finnes.' });
      try {
        o.ast = parse(t.cond);
        const walk = e => {
          if (e.op === 'var') {
            const x = e.name.match(/^X(\d+)$/);
            if (x && steps[+x[1]]) { e.step = +x[1]; return; }
            const a = P.resolve(e.name, syms);
            if (!a) throw new Error('«' + e.name + '» er ikke et kjent symbol, en adresse eller et trinn (X1, X2 …).');
            e.addr = a;
          } else if (e.op === 'timer') { if (!steps[e.n]) throw new Error('t/X' + e.n + '/… viser til trinn ' + e.n + ', som ikke finnes.'); }
          else if (e.a) { walk(e.a); if (e.b) walk(e.b); }
        };
        walk(o.ast);
      } catch (e) { errors.push({ at: 'T' + t.id, msg: 'T' + t.id + ': ' + e.message }); o.ast = null; }
      return o;
    });
    const targets = new Set(); Object.values(steps).forEach(s => s.acts.forEach(a => targets.add(a)));
    return { errors, steps, trans, targets: [...targets] };
  }

  /* ---------- GRAFCET som PLS ---------- */
  function GPLC(g, io, symbols) { this.io = io || []; this.running = true; this.timers = {}; this.counters = {}; this.view = null; this.load(g, symbols); this.reset(); }
  GPLC.prototype.load = function (g, symbols) { this.g = g; this.c = compile(g, this.io, symbols || g.symbols || []); this.errors = this.c.errors; };
  GPLC.prototype.reset = function () { this.bits = {}; this.active = null; this.time = {}; this.edges = {}; this.vals = {}; };
  GPLC.prototype.get = function (a) { if (a[0] === 'X') return !!(this.active && this.active.has(+a.slice(1))); return !!this.bits[a]; };
  GPLC.prototype.isActive = function (n) { return !!(this.active && this.active.has(n)); };
  GPLC.prototype.evalE = function (e, key) {
    switch (e.op) {
      case 'const': return e.v;
      case 'timer': return this.isActive(e.n) && (this.time[e.n] || 0) >= e.d - 1e-9;
      case 'not': return !this.evalE(e.a, key + 'n');
      case 'and': { const a = this.evalE(e.a, key + 'a'), b = this.evalE(e.b, key + 'b'); return a && b; }
      case 'or': { const a = this.evalE(e.a, key + 'a'), b = this.evalE(e.b, key + 'b'); return a || b; }
      case 'var': {
        const v = e.step != null ? this.isActive(e.step) : this.get(e.addr);
        if (!e.edge) return v;
        const prev = !!this.edges[key]; this.edges[key] = v;
        return e.edge === 'up' ? v && !prev : !v && prev;
      }
    }
    return false;
  };
  GPLC.prototype.scan = function (dt, inputs) {
    for (const k in this.bits) if (k[0] === 'I') delete this.bits[k];
    for (const k in inputs) if (inputs[k]) this.bits[k] = true;
    if (!this.running || this.errors.length) { for (const k in this.bits) if (k[0] !== 'I') delete this.bits[k]; return; }
    const c = this.c;
    if (!this.active) {
      this.active = new Set(Object.values(c.steps).filter(s => s.init).map(s => s.n));
      this.active.forEach(n => { this.time[n] = 0; });
    } else {
      this.active.forEach(n => { this.time[n] = (this.time[n] || 0) + dt; });
      // Regel 3 og 4: alle overganger som er klare og har sann betingelse, går samtidig
      const fire = [];
      c.trans.forEach(t => {
        const v = t.ast ? this.evalE(t.ast, 'T' + t.id) : false;
        this.vals[t.id] = v;
        if (v && this.active.has(t.from)) fire.push(t);
      });
      fire.forEach(t => this.active.delete(t.from));
      fire.forEach(t => { this.active.add(t.to); this.time[t.to] = 0; });
    }
    c.targets.forEach(a => { delete this.bits[a]; });
    this.active.forEach(n => (c.steps[n] ? c.steps[n].acts : []).forEach(a => { this.bits[a] = true; }));
  };

  /* ---------- Oversetting til stigediagram ---------- */
  function dnf(e, neg) {
    // Gir en liste med produkter; hvert produkt er en liste med literaler {e, neg}
    if (e.op === 'const') return (e.v !== !!neg) ? [[]] : [];
    if (e.op === 'not') return dnf(e.a, !neg);
    if (e.op === 'var' || e.op === 'timer') { if (neg && e.edge) throw new Error('/↑ (IKKE flanke) kan ikke oversettes. Skriv betingelsen om.'); return [[{ e, neg: !!neg }]]; }
    const and = (e.op === 'and') !== !!neg;
    const A = dnf(e.a, neg), B = dnf(e.b, neg);
    if (!and) return A.concat(B);
    const out = []; A.forEach(x => B.forEach(y => out.push(x.concat(y)))); return out;
  }
  function toLadder(g, io, symbols) {
    const c = compile(g, io, symbols);
    if (c.errors.length) return { error: 'Rett feilene i GRAFCET-en først.' };
    const N = P.N, W = P.W, syms = [], nets = [];
    const stepName = n => 'X' + n;
    const steps = Object.values(c.steps).sort((a, b) => a.n - b.n);
    if (steps.length > 40) return { error: 'For mange trinn (maks 40).' };
    steps.forEach((s, i) => syms.push({ addr: 'M' + (2 + Math.floor(i / 8)) + '.' + (i % 8), name: stepName(s.n), comment: 'Trinn ' + s.n + ' er aktivt' }));
    syms.push({ addr: 'M9.7', name: 'Init', comment: 'Initialtrinnene er satt (første scan er ferdig)' });
    const timers = {}; let tn = 9;
    const timerName = e => { const k = e.n + '_' + e.d; if (!timers[k]) { if (tn > 16) throw new Error('For mange tidsbetingelser (maks 8).'); timers[k] = { name: 'Tid_X' + e.n + (Object.keys(timers).some(x => x.startsWith(e.n + '_')) ? '_' + tn : ''), addr: 'T' + tn++, n: e.n, d: e.d }; } return timers[k].name; };
    const userNames = new Set((symbols || []).map(s => s.name.toLowerCase()));
    const opName = e => (e.step != null ? stepName(e.step) : (P.nameOf(e.addr, io, symbols) || e.addr));
    const lit = l => {
      const e = l.e;
      if (e.op === 'timer') return (l.neg ? 'nc:' : 'no:') + timerName(e);
      return (e.edge === 'up' ? 'p:' : e.edge === 'down' ? 'n:' : l.neg ? 'nc:' : 'no:') + opName(e);
    };
    try {
      const transNets = [];
      c.trans.forEach((t, i) => {
        const name = 'Ovg' + t.id;
        syms.push({ addr: 'M' + (7 + Math.floor(i / 8)) + '.' + (i % 8), name, comment: 'Overgang T' + t.id + ' går (X' + t.from + ' aktiv og betingelsen sann)' });
        const prods = dnf(t.ast);
        if (!prods.length) return;
        if (prods.length > 5) throw new Error('Betingelsen i T' + t.id + ' blir ' + prods.length + ' grener i stigediagrammet (maks 5). Del den opp med et hjelpemerke.');
        const rows = prods.map(pr => ['no:' + stepName(t.from)].concat(pr.map(lit)));
        const J = Math.max(...rows.map(r => r.length));
        if (J > W) throw new Error('Betingelsen i T' + t.id + ' har for mange ledd i serie (maks ' + (W - 1) + ').');
        const rr = rows.map((r, k) => { const cells = r.slice(); if (k > 0) while (cells.length < J) cells.push('wire'); return k === 0 ? { c: cells, o: 'coil:' + name } : { c: cells }; });
        const links = []; for (let k = 0; k < rr.length - 1; k++) links.push([k, J]);
        transNets.push(N('T' + t.id + ': X' + t.from + ' → X' + t.to + ' når ' + t.cond, rr, links));
      });
      if (c.trans.length > 16) throw new Error('For mange overganger (maks 16).');
      steps.filter(s => s.init).forEach(s => nets.push(N('Oppstart: sett initialtrinn X' + s.n + ' i første scan', [{ c: ['nc:Init'], o: 'set:' + stepName(s.n) }])));
      nets.push(N('Oppstart ferdig', [{ c: ['nc:Init'], o: 'set:Init' }]));
      Object.values(timers).forEach(tm => { syms.push({ addr: tm.addr, name: tm.name, comment: 'Tid siden X' + tm.n + ' ble aktivt' }); nets.push(N('Tid: ' + tm.name + ' går når X' + tm.n + ' er aktivt (' + tm.d + ' s)', [{ c: ['no:' + stepName(tm.n)], o: 'ton:' + tm.name + ':' + tm.d }])); });
      nets.push(...transNets);
      c.trans.forEach(t => nets.push(N('T' + t.id + ': deaktiver X' + t.from, [{ c: ['no:Ovg' + t.id], o: 'reset:' + stepName(t.from) }])));
      c.trans.forEach(t => nets.push(N('T' + t.id + ': aktiver X' + t.to, [{ c: ['no:Ovg' + t.id], o: 'set:' + stepName(t.to) }])));
      c.targets.forEach(a => {
        const from = steps.filter(s => s.acts.includes(a));
        if (from.length > 5) throw new Error('Handlingen ' + a + ' står i mer enn 5 trinn.');
        const nm = P.nameOf(a, io, symbols) || a;
        const links = []; for (let k = 0; k < from.length - 1; k++) links.push([k, 1]);
        nets.push(N('Handling: ' + nm + ' er på i ' + from.map(s => 'X' + s.n).join(', '), from.map((s, k) => (k === 0 ? { c: ['no:' + stepName(s.n)], o: 'coil:' + nm } : { c: ['no:' + stepName(s.n)] })), links));
      });
    } catch (e) { return { error: e.message }; }
    // Behold brukerens egne symboler som ikke kolliderer med de genererte
    const used = new Set(syms.map(s => s.addr)), names = new Set(syms.map(s => s.name.toLowerCase()));
    (symbols || []).forEach(s => { const a = P.parseAddr(s.addr); if (a && !used.has(a) && !names.has(s.name.toLowerCase())) syms.push(s); });
    void userNames;
    return { networks: nets, symbols: syms };
  }

  /* ---------- Tegning og redigering ---------- */
  const S = (t, a, k) => EV.svg(t, a, k);
  const T = (x, y, t, style, anchor) => S('text', { x, y, text: t, style: style || 'font-size:11px', 'text-anchor': anchor || null });
  const CWd = 250, RHt = 124, X0 = 90, Y0 = 50, SW = 50, SH = 40;
  const sx = s => X0 + s.c * CWd, sy = s => Y0 + s.r * RHt;
  const clone = o => JSON.parse(JSON.stringify(o));
  const tr = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

  function valid(g) { return g && Array.isArray(g.steps) && Array.isArray(g.trans); }

  /** GRAFCET-fanen. api: {cpu() → GPLC som kjører nå eller null, symbols() → brukerens symboler, onChange(g), toLadder(prog)} */
  P.grafcetView = function (sc, api) {
    const key = 'grafcet:' + sc.id;
    let g = EV.store.get(key, null);
    if (!valid(g)) g = { steps: [{ n: 0, init: true, act: [], c: 0, r: 0 }], trans: [] };
    let sel = null, hist = [];
    const root = EV.el('div', { class: 'graf' });
    const help = EV.el('details', { class: 'graf-help figure' }, [EV.el('summary', { text: 'Slik leser du GRAFCET' }), EV.el('div', { class: 'prose', html:
      '<p>GRAFCET (IEC 60848) beskriver et forløp som <b>trinn</b> og <b>overganger</b>. Et trinn er en tilstand anlegget er i, og handlingene i boksen til høyre er på så lenge trinnet er aktivt.</p>' +
      '<ol><li>Ved start er <b>initialtrinnene</b> (dobbel ramme) aktive.</li><li>En overgang er <b>klar</b> når trinnet over den er aktivt.</li><li>En klar overgang <b>går</b> når betingelsen er sann.</li><li>Når den går, blir trinnet over inaktivt og trinnet under aktivt, samtidig.</li><li>Flere overganger som er klare og sanne, går samtidig.</li></ol>' +
      '<p>Skriv betingelser med <b>·</b> (eller *) for OG, <b>+</b> for ELLER og <b>/</b> foran et signal for IKKE. <b>↑S1</b> (eller ^S1) er positiv flanke. <b>X3</b> er sann når trinn 3 er aktivt, og <b>t/X3/5s</b> er sann når trinn 3 har vært aktivt i 5 s. Skriv <b>1</b> for en overgang som alltid går.</p>' +
      '<p>Flere uavhengige forløp (for eksempel porten og lyset) tegnes som egne små GRAFCET-er, hver med sitt initialtrinn. Har et trinn flere overganger ut (valg), bør betingelsene utelukke hverandre, ellers blir to trinn aktive samtidig.</p>' }) ]);
    const bar = EV.el('div', { class: 'row' });
    const host = EV.el('div', { class: 'graf-scroll' });
    const panel = EV.el('div', { class: 'graf-panel' });
    const errBox = EV.el('div', { class: 'pls-errors' });
    const msg = EV.el('div');
    const dl = EV.el('datalist', { id: 'graf-ops-' + sc.id });
    root.append(help, bar, host, errBox, panel, msg, dl);
    const btn = (t, f, cls) => EV.el('button', { type: 'button', class: 'btn ghost small' + (cls ? ' ' + cls : ''), onclick: f }, t);
    const undoB = btn('↶ Angre', () => { if (hist.length) { g = JSON.parse(hist.pop()); sel = null; changed(); } });
    bar.append(btn('+ Trinn', addStep), btn('+ Overgang', addTrans), undoB,
      btn('Tøm', () => { if (confirm('Slette hele GRAFCET-en?')) commit(() => { g = { steps: [{ n: 0, init: true, act: [], c: 0, r: 0 }], trans: [] }; sel = null; }); }),
      btn('Løsningsforslag', () => { if (!confirm('Vise løsningsforslaget? GRAFCET-en din blir erstattet (du kan angre).')) return; commit(() => { g = sc.grafcet(); sel = null; }); }),
      btn('Oversett til stigediagram', () => {
        const r = toLadder(g, sc.io, api.symbols());
        EV.clear(msg);
        if (r.error) { msg.append(EV.callout('trap', 'Kan ikke oversette', r.error)); return; }
        if (!confirm('Erstatte stigediagrammet med en oversettelse av GRAFCET-en? Det gamle programmet tas vare på, og du kan hente det tilbake under Program.')) return;
        api.toLadder(r);
        msg.append(EV.callout('aha', 'Oversatt til ' + r.networks.length + ' nettverk', 'Hvert trinn er blitt et merke (X0, X1 …). For hver overgang lages et hjelpemerke (Ovg1 …) som er sant når trinnet over er aktivt og betingelsen er sann. Deretter tilbakestilles trinnet over (R) og trinnet under settes (S). Til slutt styres utgangene av trinnene de står i. Se fanen Program, og velg «Stigediagram» ved PLS-en for å kjøre det.'));
      }));

    function save() { EV.store.set(key, g); }
    function commit(fn) { hist.push(JSON.stringify(g)); if (hist.length > 60) hist.shift(); fn(); changed(); }
    function changed() { save(); draw(); api.onChange(g); undoB.disabled = !hist.length; }
    function addStep() {
      const n = g.steps.length ? Math.max(...g.steps.map(s => s.n)) + 1 : 0;
      const base = sel && sel.k === 's' ? g.steps.find(s => s.n === sel.n) : null;
      const c = base ? base.c : 0, r = base ? base.r + 1 : (g.steps.length ? Math.max(...g.steps.map(s => s.r)) + 1 : 0);
      commit(() => { g.steps.push({ n, init: !g.steps.length, act: [], c, r }); if (base) g.trans.push({ id: nextT(), from: base.n, to: n, cond: '1' }); sel = { k: 's', n }; });
    }
    function nextT() { return g.trans.length ? Math.max(...g.trans.map(t => t.id)) + 1 : 1; }
    function addTrans() {
      if (!g.steps.length) return;
      const from = sel && sel.k === 's' ? sel.n : g.steps[0].n;
      const id = nextT();
      commit(() => { g.trans.push({ id, from, to: g.steps[0].n, cond: '1' }); sel = { k: 't', id }; });
    }

    let stepEls = {}, transEls = {};
    function transPos(t) {
      const a = g.steps.find(s => s.n === t.from), b = g.steps.find(s => s.n === t.to);
      if (!a) return null;
      const x = transPosLite(t), y = sy(a) + SH / 2 + 34;
      const down = !!b && b.r > a.r && sy(b) - SH / 2 > y + 10;
      const crowded = g.trans.some(o => o !== t && o.from === t.from && transPosLite(o) > x && transPosLite(o) - x < CWd);
      return { x, y, a, b, down, crowded };
    }
    function transPosLite(t) {
      const a = g.steps.find(s => s.n === t.from), b = g.steps.find(s => s.n === t.to); if (!a) return null;
      const sibs = g.trans.filter(x => x.from === t.from && x.c == null), i = sibs.indexOf(t);
      const below = b && b.r > a.r && b.c !== a.c;
      return t.c != null ? X0 + t.c * CWd : below ? sx(b) : sx(a) + Math.max(0, i - sibs.slice(0, i).filter(x => { const bb = g.steps.find(s => s.n === x.to); return bb && bb.r > a.r && bb.c !== a.c; }).length) * (CWd * 0.6);
    }
    function draw() {
      EV.clear(host); stepEls = {}; transEls = {};
      const comp = compile(g, sc.io, api.symbols());
      const maxC = Math.max(0, ...g.steps.map(s => s.c)), maxR = Math.max(0, ...g.steps.map(s => s.r));
      const Wd = X0 + (maxC + 1) * CWd + 60, Ht = Y0 + (maxR + 1) * RHt + 20;
      const svg = S('svg', { viewBox: `0 0 ${Wd} ${Ht}`, width: Wd, height: Ht, class: 'graf-svg', role: 'img', 'aria-label': 'GRAFCET-diagram' });
      host.append(svg);
      const lines = S('g'), top = S('g');
      const mid = 'gArr-' + sc.id;
      svg.append(S('defs', {}, [S('marker', { id: mid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, [S('path', { d: 'M0,0 L10,5 L0,10 z', class: 'garrow' })])]), lines, top);
      const L = (pts, cls) => lines.append(S('polyline', { points: pts.map(p => p.join(',')).join(' '), class: cls || 'gl', fill: 'none', 'marker-end': cls === 'gl arrow' ? 'url(#' + mid + ')' : null }));
      // Overganger med linjer
      g.trans.forEach(t => {
        const p = transPos(t); if (!p) return;
        const { a, b } = p, xa = sx(a), ya = sy(a) + SH / 2;
        // fra trinnet ned til overgangen
        if (p.x === xa) L([[xa, ya], [xa, p.y]]);
        else L([[xa, ya], [xa, ya + 14], [p.x, ya + 14], [p.x, p.y]]);
        // fra overgangen til neste trinn
        if (b) {
          const xb = sx(b), yb = sy(b) - SH / 2;
          if (p.down) {
            if (xb === p.x) L([[p.x, p.y], [xb, yb]], 'gl arrow');
            else L([[p.x, p.y], [p.x, yb - 16], [xb, yb - 16], [xb, yb]], 'gl arrow');
          } else {
            // Hopp tilbake eller sideveis: kort pil med målet skrevet ved siden av
            L([[p.x, p.y], [p.x, p.y + 22]], 'gl arrow');
            top.append(T(p.x + 6, p.y + 32, '→ trinn ' + b.n, 'font-size:11px;font-weight:700;fill:var(--accent)'));
          }
        }
        const ok = comp.trans.find(x => x.id === t.id);
        const tg = S('g', { class: 'gtrans' + (sel && sel.k === 't' && sel.id === t.id ? ' sel' : '') + (ok && !ok.ast ? ' bad' : ''), tabindex: 0, role: 'button', 'aria-label': 'Overgang T' + t.id + ': ' + t.cond });
        tg.append(S('rect', { x: p.x - 16, y: p.y - 10, width: 200, height: 20, class: 'ghit' }), S('line', { x1: p.x - 14, y1: p.y, x2: p.x + 14, y2: p.y, class: 'gbar' }),
          T(p.x + 20, p.y + 4, 'T' + t.id + '  ' + tr(t.cond || '', p.crowded ? 14 : 26), 'font-size:11px;font-family:var(--mono)'));
        tg.lastChild.append(S('title', { text: 'T' + t.id + ': ' + t.cond }));
        const pick = () => { sel = { k: 't', id: t.id }; draw(); };
        tg.addEventListener('click', pick); tg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
        top.append(tg); transEls[t.id] = tg;
      });
      // Innkommende hopp: liten pil over trinnet med hvilke overganger som går hit
      g.steps.forEach(b => {
        const jumps = g.trans.filter(t => t.to === b.n && transPos(t) && !transPos(t).down);
        if (!jumps.length) return;
        const xb = sx(b), yb = sy(b) - SH / 2;
        if (!g.trans.some(t => t.to === b.n && transPos(t) && transPos(t).down)) L([[xb, yb - 22], [xb, yb]], 'gl arrow');
        top.append(T(xb - 8, yb - 10, 'fra ' + jumps.map(t => 'T' + t.id).join(', '), 'font-size:10px;fill:var(--muted)', 'end'));
      });
      // Trinn med handlinger
      g.steps.forEach(s => {
        const x = sx(s), y = sy(s);
        const sg = S('g', { class: 'gstep' + (sel && sel.k === 's' && sel.n === s.n ? ' sel' : ''), tabindex: 0, role: 'button', 'aria-label': 'Trinn ' + s.n + (s.init ? ', initialtrinn' : '') });
        sg.append(S('rect', { x: x - SW / 2, y: y - SH / 2, width: SW, height: SH, class: 'gbox' }));
        if (s.init) sg.append(S('rect', { x: x - SW / 2 + 4, y: y - SH / 2 + 4, width: SW - 8, height: SH - 8, class: 'gbox inner' }));
        sg.append(T(x, y + 5, String(s.n), 'font-size:15px;font-weight:700', 'middle'), S('circle', { cx: x + SW / 2 - 8, cy: y + SH / 2 - 8, r: 4, class: 'gtoken' }));
        if (s.act && s.act.length) {
          const h = 22 * s.act.length;
          sg.append(S('line', { x1: x + SW / 2, y1: y, x2: x + SW / 2 + 18, y2: y, class: 'gl' }), S('rect', { x: x + SW / 2 + 18, y: y - h / 2, width: 128, height: h, class: 'gact' }));
          s.act.forEach((a, i) => sg.append(T(x + SW / 2 + 26, y - h / 2 + 15 + i * 22, tr(a, 16), 'font-size:11px;font-family:var(--mono)')));
        }
        const pick = () => { sel = { k: 's', n: s.n }; draw(); };
        sg.addEventListener('click', pick); sg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
        top.append(sg); stepEls[s.n] = sg;
      });
      EV.clear(errBox);
      if (comp.errors.length) errBox.append(EV.el('ul', {}, comp.errors.map(e => EV.el('li', { text: e.msg }))));
      drawPanel();
      EV.clear(dl);
      Object.values(P.symbolMap(sc.io, api.symbols())).forEach(s => dl.append(EV.el('option', { value: s.name })));
    }
    function field(label, input) { return EV.el('label', { class: 'graf-field' }, [EV.el('span', { text: label }), input]); }
    function num(v, f, min) { const i = EV.el('input', { type: 'number', value: v, min: min == null ? 0 : min, step: 1 }); i.addEventListener('change', () => { const x = Math.round(+i.value); if (isFinite(x) && x >= (min == null ? 0 : min)) f(x); else i.value = v; }); return i; }
    function stepSelect(v, f) { const s = EV.el('select'); g.steps.slice().sort((a, b) => a.n - b.n).forEach(st => s.append(EV.el('option', { value: st.n, selected: st.n === v }, 'Trinn ' + st.n))); s.addEventListener('change', () => f(+s.value)); return s; }
    function drawPanel() {
      EV.clear(panel);
      if (!sel) { panel.append(EV.el('p', { class: 'small muted', text: 'Klikk på et trinn eller en overgang for å endre det. «+ Trinn» lager et nytt trinn under det valgte, med en overgang imellom.' })); return; }
      if (sel.k === 's') {
        const s = g.steps.find(x => x.n === sel.n); if (!s) { sel = null; return drawPanel(); }
        const acts = EV.el('input', { type: 'text', value: (s.act || []).join(', '), placeholder: 'f.eks. K1_Opp, H1_Lys', list: dl.id, spellcheck: 'false' });
        acts.addEventListener('change', () => commit(() => { s.act = acts.value.split(/[,;]/).map(x => x.trim()).filter(Boolean); }));
        const init = EV.el('input', { type: 'checkbox', checked: !!s.init });
        init.addEventListener('change', () => commit(() => { s.init = init.checked; }));
        panel.append(EV.el('b', { text: 'Trinn ' + s.n }), EV.el('div', { class: 'graf-form' }, [
          field('Nummer', num(s.n, v => { if (g.steps.some(x => x.n === v && x !== s)) return draw(); commit(() => { g.trans.forEach(t => { if (t.from === s.n) t.from = v; if (t.to === s.n) t.to = v; }); g.steps.forEach(x => { /* oppdater X-referanser i betingelser */ }); g.trans.forEach(t => { t.cond = t.cond.replace(new RegExp('\\bX' + s.n + '\\b', 'g'), 'X' + v); }); s.n = v; sel = { k: 's', n: v }; }); })),
          field('Initialtrinn', init),
          field('Handlinger (på mens trinnet er aktivt)', acts),
          field('Kolonne', num(s.c, v => commit(() => { s.c = v; }))),
          field('Rad', num(s.r, v => commit(() => { s.r = v; })))]),
          EV.el('div', { class: 'row' }, [btn('Slett trinnet', () => commit(() => { g.steps = g.steps.filter(x => x !== s); g.trans = g.trans.filter(t => t.from !== s.n && t.to !== s.n); sel = null; }), 'danger')]));
      } else {
        const t = g.trans.find(x => x.id === sel.id); if (!t) { sel = null; return drawPanel(); }
        const cond = EV.el('input', { type: 'text', value: t.cond, spellcheck: 'false', class: 'mono', list: dl.id });
        const info = EV.el('div', { class: 'small' });
        const test = () => { try { parse(cond.value); info.textContent = ''; info.className = 'small'; } catch (e) { info.textContent = e.message; info.className = 'small bad'; } };
        cond.addEventListener('input', test); test();
        cond.addEventListener('change', () => commit(() => { t.cond = cond.value.trim(); }));
        const ins = s => EV.el('button', { type: 'button', class: 'chip', onclick: () => { const i = cond.selectionStart || cond.value.length; cond.value = cond.value.slice(0, i) + s + cond.value.slice(i); cond.focus(); test(); } }, s.trim());
        const colIn = EV.el('select');
        colIn.append(EV.el('option', { value: '', selected: t.c == null }, 'Automatisk'));
        for (let k = 0; k <= Math.max(...g.steps.map(s => s.c)) + 1; k += 0.5) colIn.append(EV.el('option', { value: k, selected: t.c === k }, 'Kolonne ' + String(k).replace('.', ',')));
        colIn.addEventListener('change', () => commit(() => { t.c = colIn.value === '' ? null : +colIn.value; }));
        panel.append(EV.el('b', { text: 'Overgang T' + t.id }), EV.el('div', { class: 'graf-form' }, [
          field('Fra trinn', stepSelect(t.from, v => commit(() => { t.from = v; }))),
          field('Til trinn', stepSelect(t.to, v => commit(() => { t.to = v; }))),
          field('Betingelse', EV.el('div', {}, [cond, EV.el('div', { class: 'row' }, [ins(' · '), ins(' + '), ins('/'), ins('↑'), ins('( '), ins(' )'), ins('t/X' + t.from + '/5s')]), info])),
          field('Plassering', colIn)]),
          EV.el('div', { class: 'row' }, [btn('Slett overgangen', () => commit(() => { g.trans = g.trans.filter(x => x !== t); sel = null; }), 'danger')]));
      }
    }
    draw(); undoB.disabled = true;
    return {
      el: root, get: () => clone(g),
      update(cpu) {
        Object.keys(stepEls).forEach(n => stepEls[n].classList.toggle('active', !!cpu && cpu.isActive(+n)));
        Object.keys(transEls).forEach(id => { const t = g.trans.find(x => x.id === +id); transEls[id].classList.toggle('ready', !!cpu && !!t && cpu.isActive(t.from)); transEls[id].classList.toggle('true', !!cpu && !!cpu.vals[id]); });
      },
      redraw: draw
    };
  };

  P.grafcet = { parse, compile, GPLC, toLadder, dnf };
  P.GPLC = GPLC;
})(window.EV);
