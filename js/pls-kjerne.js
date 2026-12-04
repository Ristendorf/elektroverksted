/* PLS-kjernen: ladder-program (Siemens-stil adresser), scan-syklus, timere og tellere,
   og en testrigg som kjører anlegg og program sammen uten skjerm. Ingen DOM her. */
(function (EV) {
  'use strict';
  const W = 6; // antall kontaktkolonner; kolonne W er utgangskolonnen
  const CONTACTS = ['no', 'nc', 'p', 'n', 'wire'], OUTPUTS = ['coil', 'set', 'reset', 'ton', 'tof', 'ctu'];
  const TYPE_NAME = { no: 'NO-kontakt', nc: 'NC-kontakt', p: 'Positiv flanke (P)', n: 'Negativ flanke (N)', wire: 'Leder', coil: 'Spole', set: 'Sett (S)', reset: 'Tilbakestill (R)', ton: 'Timer TON (tilkoblingsforsinket)', tof: 'Timer TOF (frakoblingsforsinket)', ctu: 'Teller CTU (opptelling)' };

  /** Normaliserer en adresse: «i0.0», «%I0.0», «t1» -> «I0.0», «T1». Ugyldig -> null */
  function parseAddr(s) {
    if (!s) return null;
    const x = String(s).trim().replace(/^%/, '').toUpperCase();
    let m = x.match(/^([IQM])(\d{1,2})\.([0-7])$/);
    if (m) { const byte = +m[2]; if ((m[1] === 'M' && byte <= 9) || byte <= 1) return m[1] + byte + '.' + m[3]; return null; }
    m = x.match(/^([TC])(\d{1,2})$/);
    if (m && +m[2] >= 1 && +m[2] <= 16) return m[1] + (+m[2]);
    return null;
  }
  /** Symboltabell: anleggets faste I/O + brukerens egne symboler */
  function symbolMap(io, user) {
    const map = {};
    (io || []).concat(user || []).forEach(s => { const a = parseAddr(s.addr); if (a && s.name) map[s.name.trim().toLowerCase()] = { addr: a, name: s.name.trim(), comment: s.comment || '' }; });
    return map;
  }
  function resolve(op, syms) {
    if (!op) return null;
    const a = parseAddr(op);
    if (a) return a;
    const s = syms[String(op).trim().toLowerCase()];
    return s ? s.addr : null;
  }
  function nameOf(addr, io, user) {
    const s = (io || []).concat(user || []).find(x => parseAddr(x.addr) === addr);
    return s ? s.name : null;
  }

  /** Lager et tomt nettverk */
  function emptyNet(rows) {
    rows = rows || 2;
    return { title: '', comment: '', cells: Array.from({ length: rows }, () => Array(W + 1).fill(null)), links: Array.from({ length: rows }, () => Array(W + 1).fill(false)) };
  }
  function emptyProgram() { return { networks: [emptyNet(2)], symbols: [] }; }

  /** Sjekker programmet og finner adressene. Gir {errors:[{n,r,c,msg}], nets} */
  function compile(prog, io) {
    const syms = symbolMap(io, prog.symbols), errors = [];
    const nets = prog.networks.map((net, n) => {
      const R = net.cells.length;
      const cells = net.cells.map((row, r) => row.map((cell, c) => {
        if (!cell) return null;
        const out = Object.assign({}, cell);
        const isOut = OUTPUTS.includes(cell.t);
        if (isOut && c !== W) errors.push({ n, r, c, msg: TYPE_NAME[cell.t] + ' må stå i kolonnen helt til høyre.' });
        if (!isOut && c === W) errors.push({ n, r, c, msg: TYPE_NAME[cell.t] + ' kan ikke stå i utgangskolonnen.' });
        if (cell.t === 'wire') return out;
        const a = resolve(cell.op, syms);
        if (!cell.op) errors.push({ n, r, c, msg: TYPE_NAME[cell.t] + ' mangler adresse.' });
        else if (!a) errors.push({ n, r, c, msg: '«' + cell.op + '» er ikke en gyldig adresse eller et symbol.' });
        else {
          const k = a[0];
          if (['coil', 'set', 'reset'].includes(cell.t) && k === 'I') errors.push({ n, r, c, msg: 'Du kan ikke skrive til en inngang (' + a + ').' });
          if (['coil', 'set'].includes(cell.t) && (k === 'T' || k === 'C')) errors.push({ n, r, c, msg: 'Timere og tellere styres med TON, TOF eller CTU. Bruk R for å nullstille en teller.' });
          if ((cell.t === 'ton' || cell.t === 'tof') && k !== 'T') errors.push({ n, r, c, msg: 'En timer må ha en timeradresse, for eksempel T1.' });
          if (cell.t === 'ctu' && k !== 'C') errors.push({ n, r, c, msg: 'En teller må ha en telleradresse, for eksempel C1.' });
          out.addr = a;
        }
        return out;
      }));
      // Rader med utgang: tomme ruter mellom siste kontakt og utgangen fungerer som leder
      const auto = cells.map(row => {
        const a = Array(W).fill(false);
        if (!row[W]) return a;
        let last = -1; for (let c = 0; c < W; c++) if (row[c]) last = c;
        if (last >= 0) for (let c = last + 1; c < W; c++) if (!row[c]) a[c] = true;
        return a;
      });
      return { cells, links: net.links, auto, R };
    });
    return { errors, nets };
  }

  /* ---------- PLS-en ---------- */
  function PLC(prog, io) {
    this.io = io || []; this.running = true;
    this.load(prog); this.reset();
  }
  PLC.prototype.load = function (prog) {
    this.prog = prog; const c = compile(prog, this.io); this.errors = c.errors; this.nets = c.nets;
    // Utganger, merker og timere som ikke lenger skrives av programmet, slippes (som ved nedlasting)
    const used = new Set();
    this.nets.forEach(net => net.cells.forEach(row => { const o = row[W]; if (o && o.addr) used.add(o.addr); }));
    if (this.bits) for (const key in this.bits) if (key[0] !== 'I' && !used.has(key)) delete this.bits[key];
    if (this.timers) for (const key in this.timers) if (!used.has(key)) delete this.timers[key];
    if (this.counters) for (const key in this.counters) if (!used.has(key)) delete this.counters[key];
    this.view = this.nets.map(net => ({ pin: net.cells.map(() => Array(W + 1).fill(false)), pout: net.cells.map(() => Array(W + 1).fill(false)), closed: net.cells.map(() => Array(W + 1).fill(false)) }));
  };
  PLC.prototype.reset = function () { this.bits = {}; this.timers = {}; this.counters = {}; this.edges = {}; this.scans = 0; };
  PLC.prototype.get = function (a) {
    if (a[0] === 'T') return !!(this.timers[a] && this.timers[a].q);
    if (a[0] === 'C') return !!(this.counters[a] && this.counters[a].q);
    return !!this.bits[a];
  };
  /** Én scan: les innganger, kjør nettverkene i rekkefølge, oppdater utganger. dt i sekunder. */
  PLC.prototype.scan = function (dt, inputs) {
    for (const k in this.bits) if (k[0] === 'I') delete this.bits[k];
    for (const k in inputs) if (inputs[k]) this.bits[k] = true;
    if (!this.running) { for (const k in this.bits) if (k[0] === 'Q') delete this.bits[k]; return; }
    this.scans++;
    this.nets.forEach((net, n) => {
      const V = this.view[n], R = net.R;
      let pow = net.cells.map(row => !!row[0]);
      for (let c = 0; c <= W; c++) {
        // Grener: rader som er koblet sammen på venstre kant av kolonne c deler strøm
        if (c > 0) pow = joinLinks(pow, net.links, c);
        if (c === W) break;
        const next = [];
        for (let r = 0; r < R; r++) {
          const cell = net.cells[r][c];
          let pass = false;
          if (cell) pass = this.contact(cell, n, r, c);
          else if (net.auto[r][c]) pass = true;
          V.pin[r][c] = pow[r]; V.closed[r][c] = pass; next[r] = pow[r] && pass; V.pout[r][c] = next[r];
        }
        pow = next;
      }
      for (let r = 0; r < R; r++) {
        const cell = net.cells[r][W]; V.pin[r][W] = pow[r];
        if (cell && cell.addr) this.output(cell, pow[r], dt);
        V.pout[r][W] = !!(cell && pow[r]);
      }
    });
  };
  function joinLinks(pow, links, c) {
    const out = pow.slice(), R = pow.length;
    let start = 0;
    while (start < R) {
      let end = start;
      while (end < R - 1 && links[end] && links[end][c]) end++;
      if (end > start) { const any = out.slice(start, end + 1).some(Boolean); for (let i = start; i <= end; i++) out[i] = any; }
      start = end + 1;
    }
    return out;
  }
  PLC.prototype.contact = function (cell, n, r, c) {
    if (cell.t === 'wire') return true;
    if (!cell.addr) return false;
    const v = this.get(cell.addr);
    if (cell.t === 'no') return v;
    if (cell.t === 'nc') return !v;
    const key = n + ':' + r + ':' + c, prev = !!this.edges[key];
    this.edges[key] = v;
    return cell.t === 'p' ? v && !prev : !v && prev;
  };
  PLC.prototype.output = function (cell, p, dt) {
    const a = cell.addr;
    switch (cell.t) {
      case 'coil': if (p) this.bits[a] = true; else delete this.bits[a]; break;
      case 'set': if (p && a[0] !== 'C' && a[0] !== 'T') this.bits[a] = true; break;
      case 'reset':
        if (!p) break;
        if (a[0] === 'C') { const k = this.counters[a]; if (k) { k.cv = 0; k.q = false; } }
        else if (a[0] === 'T') { const k = this.timers[a]; if (k) { k.et = 0; k.q = false; } }
        else delete this.bits[a];
        break;
      case 'ton': case 'tof': {
        const T = this.timers[a] || (this.timers[a] = { et: 0, q: false, pt: 0, type: cell.t });
        T.pt = Math.max(0, +cell.pt || 0); T.type = cell.t; T.in = p;
        if (cell.t === 'ton') { if (p) { T.et = Math.min(T.pt, T.et + dt); T.q = T.et >= T.pt; } else { T.et = 0; T.q = false; } }
        else { if (p) { T.et = 0; T.q = true; } else if (T.q) { T.et = Math.min(T.pt, T.et + dt); if (T.et >= T.pt) T.q = false; } }
        break;
      }
      case 'ctu': {
        const K = this.counters[a] || (this.counters[a] = { cv: 0, q: false, prev: false });
        K.pv = Math.max(0, Math.round(+cell.pv || 0));
        if (p && !K.prev) K.cv = Math.min(32767, K.cv + 1);
        K.prev = p; K.q = K.cv >= K.pv;
        break;
      }
    }
  };

  /* ---------- Testrigg: anlegg + PLS uten skjerm ---------- */
  const SCAN = 0.01;
  function Sim(scenario, prog, opts) {
    this.sc = scenario; this.plant = scenario.plant(opts);
    if (opts && opts.wires && P.wire) this.plant = P.wire(scenario, opts.wires, this.plant); this.plc = prog && prog.kind === 'grafcet' ? new P.GPLC(prog, scenario.io, prog.symbols) : new PLC(prog, scenario.io); this.t = 0;
    this.log = [];
  }
  Sim.prototype.step = function () {
    const inp = this.plant.inputs(), ev = this.plant.skapEv ? this.plant.skapEv() : null;
    if (ev && !ev.plcOn) { if (this.plc.reset) this.plc.reset(); } else this.plc.scan(SCAN, inp);
    const out = {}; this.sc.io.forEach(s => { const a = parseAddr(s.addr); if (a[0] === 'Q') out[a] = this.plc.get(a); });
    this.plant.step(SCAN, out);
    this.t += SCAN;
    return out;
  };
  /** Kjør i sek sekunder. each(out, sim) kalles hver scan; returnerer den en tekst, stopper testen med den feilen. */
  Sim.prototype.run = function (sek, each) {
    const n = Math.round(sek / SCAN);
    for (let i = 0; i < n; i++) { const o = this.step(); if (each) { const e = each(o, this); if (e) throw new TestFail(e); } }
  };
  Sim.prototype.press = function (btn, sek, each) { this.plant.set(btn, true); this.run(sek || 0.3, each); this.plant.set(btn, false); };
  Sim.prototype.q = function (a) { return this.plc.get(parseAddr(a)); };
  function TestFail(msg) { this.msg = msg; }

  /** Kjører alle kravene i et scenario. Gir [{title, ok, detail}] */
  function runTests(scenario, prog, extra) {
    return scenario.tests.map(t => {
      const sim = new Sim(scenario, prog, Object.assign({}, t.start, extra));
      try {
        let res; try { res = t.run(sim); } catch (e) { if (!(e instanceof TestFail) || !sim.plant.fault) throw e; }
        if (sim.plant.fault) return { title: t.title, ok: false, detail: sim.plant.fault };
        return res ? { title: t.title, ok: false, detail: res } : { title: t.title, ok: true };
      } catch (e) {
        if (e instanceof TestFail) return { title: t.title, ok: false, detail: e.msg };
        return { title: t.title, ok: false, detail: 'Feil i testen: ' + e.message };
      }
    });
  }

  const P = EV.PLS = { W, CONTACTS, OUTPUTS, TYPE_NAME, parseAddr, symbolMap, resolve, nameOf, emptyNet, emptyProgram, compile, PLC, Sim, runTests, SCAN, scenarios: [] };
})(window.EV);
