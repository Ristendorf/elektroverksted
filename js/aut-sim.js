/* Automasjon – simuleringskjerne for reguleringssløyfer (ingen DOM).
   Prosessmodeller, transmitter med måleområde, PID-regulator med direkte/omvendt
   virkning, reguleringsventil med sikker stilling (FC/FO) og vurdering av trenden.
   Brukes av oppdragene og fagprøven, og testes i tests/aut-sim.test.js. */
window.EV = window.EV || {};
(function (EV) {
  'use strict';
  const A = EV.AUT = EV.AUT || {};

  /* ---------- Prosessmodeller ----------
     Hver modell har: tag, navn, enhet, område [lo, hi] (fysisk), start, dt (s),
     gain: fortegnet på prosessforsterkningen (+1: mer pådrag gir høyere PV),
     step(st, pos, dt, dist) → oppdaterer st.pv. pos = faktisk ventilåpning 0–100 %. */
  function fopdt(o) {
    // Første ordens prosess med dødtid: PV går mot base + K·pos + dist
    return Object.assign({
      init(st) { st.pv = o.start; st.buf = []; st.x = o.start; },
      step(st, pos, dt, dist) {
        st.buf.push(pos);
        const n = Math.max(1, Math.round(o.dead / dt));
        while (st.buf.length > n) st.buf.shift();
        const u = st.buf.length >= n ? st.buf[0] : st.buf[0];
        const target = o.base + o.K * u + (dist || 0);
        st.x += (target - st.x) * (1 - Math.exp(-dt / o.tau));
        st.pv = st.x;
      }
    }, o, { gain: Math.sign(o.K) });
  }

  const MODELS = {
    // Nivå i TK-101. Ventilen sitter på utløpet: mer åpning → lavere nivå (negativ forsterkning).
    nivaaUt: {
      tag: 'LIC-101', navn: 'Nivå i tank TK-101 (ventil på utløpet)', enhet: 'm', omr: [0, 4], start: 2, dt: 0.5, gain: -1,
      area: 1.5, qin: 0.02, cv: 0.02 / (0.5 * Math.SQRT2),
      init(st) { st.pv = this.start; },
      step(st, pos, dt, dist) {
        const qin = this.qin * (1 + (dist || 0));
        const qout = this.cv * (pos / 100) * Math.sqrt(Math.max(0, st.pv));
        st.pv = Math.max(0, Math.min(4.6, st.pv + (qin - qout) / this.area * dt));
      }
    },
    // Samme tank, men ventilen sitter på innløpet: mer åpning → høyere nivå.
    nivaaInn: {
      tag: 'LIC-102', navn: 'Nivå i tank TK-102 (ventil på innløpet)', enhet: 'm', omr: [0, 4], start: 2, dt: 0.5, gain: 1,
      area: 1.5, qmax: 0.04, kout: 0.02 / Math.SQRT2,
      init(st) { st.pv = this.start; },
      step(st, pos, dt, dist) {
        const qin = this.qmax * pos / 100;
        const qout = this.kout * (1 + (dist || 0)) * Math.sqrt(Math.max(0, st.pv));
        st.pv = Math.max(0, Math.min(4.6, st.pv + (qin - qout) / this.area * dt));
      }
    },
    // Varmeveksler med dampventil: mer damp → høyere temperatur.
    temp: fopdt({ tag: 'TIC-201', navn: 'Temperatur ut av varmeveksler E-201 (dampventil)', enhet: '°C', omr: [0, 150], start: 20, base: 20, K: 0.9, tau: 40, dead: 6, dt: 0.5 }),
    // Kjøler med kjølevannsventil: mer kjølevann → lavere temperatur.
    kjoling: fopdt({ tag: 'TIC-202', navn: 'Temperatur i kjøler E-202 (kjølevannsventil)', enhet: '°C', omr: [0, 100], start: 70, base: 70, K: -0.5, tau: 30, dead: 4, dt: 0.5 }),
    // Trykk i tank med avlastningsventil til fakkel/avløp: mer åpning → lavere trykk.
    trykk: fopdt({ tag: 'PIC-301', navn: 'Trykk i separator V-301 (ventil på gassutløpet)', enhet: 'bar', omr: [0, 10], start: 8, base: 9, K: -0.08, tau: 6, dead: 1, dt: 0.1 }),
    // Strømning i rør: mer åpning → mer strømning.
    stromning: fopdt({ tag: 'FIC-401', navn: 'Strømning til blandetank (reguleringsventil)', enhet: 'm³/h', omr: [0, 60], start: 0, base: 0, K: 0.5, tau: 1.5, dead: 0.3, dt: 0.05 }),
    // Turtall på pumpe via frekvensomformer: mer pådrag → høyere turtall.
    turtall: fopdt({ tag: 'SIC-501', navn: 'Turtall på pumpe P-501 (frekvensomformer)', enhet: 'o/min', omr: [0, 1500], start: 0, base: 0, K: 14.7, tau: 1.2, dead: 0.1, dt: 0.05 })
  };
  Object.keys(MODELS).forEach(k => { MODELS[k].id = k; });

  /* ---------- Transmitter ----------
     Måleområde lo–hi = 4–20 mA. Utenfor området metter signalet (NAMUR NE 43: 3,8–20,5 mA). */
  function toPct(v, lo, hi) { return (v - lo) / (hi - lo) * 100; }
  function measure(pv, lo, hi) {
    const p = toPct(pv, lo, hi);
    const ma = Math.max(3.8, Math.min(20.5, 4 + 16 * p / 100));
    return { ma, pct: (ma - 4) / 16 * 100 };
  }
  const mA = pct => 4 + 16 * pct / 100;

  /* ---------- PID ----------
     Standardform: OP = bias + Kp·(e + 1/Ti·∫e dt + Td·de/dt), alt i prosent av måleområdet.
     Omvendt virkning (reverse): e = SP − PV. Direkte virkning (direct): e = PV − SP.
     Derivatet tas på målingen (ikke avviket), så et settpunktsprang gir ikke spark.
     Integralet stopper når utgangen er i metning (enkel anti-windup). */
  function makePID(c) {
    return {
      kp: c.kp, ti: c.ti, td: c.td || 0, action: c.action, bias: c.bias == null ? 50 : c.bias,
      i: 0, prev: null, op: c.bias == null ? 50 : c.bias,
      update(spPct, pvPct, dt) {
        const e = this.action === 'direkte' ? pvPct - spPct : spPct - pvPct;
        const sign = this.action === 'direkte' ? 1 : -1;
        const d = this.prev == null ? 0 : sign * (pvPct - this.prev) / dt;
        this.prev = pvPct;
        const p = this.kp * e;
        const dd = this.kp * this.td * d;
        let iNew = this.i;
        if (this.ti > 0) iNew += this.kp * e * dt / this.ti;
        let op = this.bias + p + iNew + dd;
        const sat = op > 100 || op < 0;
        if (!sat || (op > 100 && e < 0) || (op < 0 && e > 0)) this.i = iNew;
        op = this.bias + p + this.i + dd;
        this.op = Math.max(0, Math.min(100, op));
        return this.op;
      }
    };
  }

  /* ---------- Kjøring ----------
     cfg: { model, lo, hi, action, fail:'FC'|'FO', kp, ti, td, sp, bias, manual:false }
     scen: { dur, events:[{t, sp}|{t, dist}|{t, luft:false}] } */
  function run(cfg, scen) {
    const m = typeof cfg.model === 'string' ? MODELS[cfg.model] : cfg.model;
    const st = {}; m.init(st);
    if (cfg.pv0 != null) { st.pv = cfg.pv0; if ('x' in st) st.x = cfg.pv0; }
    const lo = cfg.lo == null ? m.omr[0] : cfg.lo, hi = cfg.hi == null ? m.omr[1] : cfg.hi;
    const pid = makePID({ kp: cfg.kp, ti: cfg.ti, td: cfg.td, action: cfg.action, bias: cfg.bias });
    const dt = m.dt, dur = scen.dur;
    let sp = cfg.sp, dist = 0, air = true, pos = cfg.bias == null ? 50 : cfg.bias;
    const ev = (scen.events || []).slice().sort((a, b) => a.t - b.t);
    const out = { t: [], pv: [], sp: [], op: [], pos: [], ma: [], lo, hi, model: m, events: ev };
    const every = Math.max(1, Math.round((dur / dt) / 600));
    let k = 0;
    const steps = Math.round(dur / dt);
    for (k = 0; k <= steps; k++) {
      const t = k * dt;
      for (const e of ev) if (e.t >= t - dt / 2 && e.t < t + dt / 2) {
        if (e.sp != null) sp = e.sp;
        if (e.dist != null) dist = e.dist;
        if (e.luft != null) air = e.luft;
      }
      const meas = measure(st.pv, lo, hi);
      const op = cfg.manual ? (cfg.bias == null ? 50 : cfg.bias) : pid.update(toPct(sp, lo, hi), meas.pct, dt);
      // Ventilen: posisjoneren følger signalet; uten luft går den til sikker stilling
      const want = air ? op : (cfg.fail === 'FO' ? 100 : 0);
      pos += (want - pos) * (1 - Math.exp(-dt / 0.8));
      m.step(st, pos, dt, dist);
      if (k % every === 0) { out.t.push(t); out.pv.push(st.pv); out.sp.push(sp); out.op.push(op); out.pos.push(pos); out.ma.push(meas.ma); }
    }
    out.metrics = metrics(out, scen);
    return out;
  }

  /* ---------- Vurdering av trenden ----------
     Ser på et settpunktsprang (første sp-hendelse) og eventuelt en forstyrrelse. */
  function metrics(tr, scen) {
    const ev = (scen.events || []);
    const spEv = ev.find(e => e.sp != null);
    const distEv = ev.find(e => e.dist != null);
    const span = tr.hi - tr.lo;
    const res = { overshoot: 0, settle: Infinity, osc: 0, sse: 0, runaway: false, iae: 0, distDev: 0 };
    // Det som skjer etter en lufttest (ventilen går til sikker stilling) teller ikke i vurderingen
    const airEv = ev.find(e => e.luft === false);
    let n = tr.t.length;
    if (airEv) { const k = tr.t.findIndex(t => t >= airEv.t); if (k > 1) n = k; }
    const endPv = tr.pv[n - 1], endSp = tr.sp[n - 1];
    res.sse = Math.abs(endPv - endSp) / span * 100;
    // Løper løpsk: PV ender langt unna SP og pådraget ligger i metning
    const endOp = tr.op[n - 1];
    res.runaway = res.sse > 15 && (endOp <= 0.5 || endOp >= 99.5);
    for (let i = 1; i < n; i++) res.iae += Math.abs(tr.pv[i] - tr.sp[i]) * (tr.t[i] - tr.t[i - 1]);
    if (spEv) {
      const t0 = spEv.t, tEnd = distEv && distEv.t > t0 ? distEv.t : Infinity;
      const i0 = tr.t.findIndex(t => t >= t0);
      const spOld = i0 > 0 ? tr.sp[i0 - 1] : tr.sp[0];
      const step = spEv.sp - spOld;
      if (Math.abs(step) > 1e-9) {
        let peak = 0, cross = 0, lastSide = null, settleT = null;
        const band = Math.max(Math.abs(step) * 0.05, span * 0.005);
        for (let i = i0; i < n && tr.t[i] < tEnd; i++) {
          const dev = (tr.pv[i] - spEv.sp) * Math.sign(step);
          peak = Math.max(peak, dev);
          const side = Math.sign(tr.pv[i] - spEv.sp);
          if (side !== 0 && lastSide !== null && side !== lastSide && Math.abs(tr.pv[i] - spEv.sp) > band * 0.2) cross++;
          if (side !== 0) lastSide = side;
          if (Math.abs(tr.pv[i] - spEv.sp) > band) settleT = null; else if (settleT === null) settleT = tr.t[i];
        }
        res.overshoot = Math.max(0, peak / Math.abs(step) * 100);
        res.settle = settleT === null ? Infinity : settleT - t0;
        res.osc = Math.floor(cross / 2);
      }
    }
    if (distEv) {
      const i0 = tr.t.findIndex(t => t >= distEv.t);
      let dev = 0;
      for (let i = Math.max(0, i0); i < n; i++) dev = Math.max(dev, Math.abs(tr.pv[i] - tr.sp[i]));
      res.distDev = dev / span * 100;
    }
    return res;
  }

  /** Riktig virkning: prosess med positiv forsterkning trenger omvendt regulator, og omvendt. */
  function rightAction(model) { const m = typeof model === 'string' ? MODELS[model] : model; return m.gain > 0 ? 'omvendt' : 'direkte'; }

  /** Kriterier: { overshoot: maks %, settle: maks s, osc: maks antall, sse: maks %, distDev: maks % } */
  function check(metr, crit) {
    const out = [];
    if (crit.runaway !== false) out.push({ id: 'run', tekst: 'Sløyfa løper ikke løpsk', ok: !metr.runaway, verdi: metr.runaway ? 'løper løpsk' : 'stabil' });
    if (crit.overshoot != null) out.push({ id: 'os', tekst: 'Oversving under ' + crit.overshoot + ' %', ok: metr.overshoot <= crit.overshoot, verdi: fmt(metr.overshoot) + ' %' });
    if (crit.settle != null) out.push({ id: 'st', tekst: 'Innsvingt (±5 %) innen ' + crit.settle + ' s', ok: metr.settle <= crit.settle, verdi: isFinite(metr.settle) ? fmt(metr.settle) + ' s' : 'ikke innsvingt' });
    if (crit.osc != null) out.push({ id: 'osc', tekst: 'Høyst ' + crit.osc + ' svingninger', ok: metr.osc <= crit.osc, verdi: String(metr.osc) });
    if (crit.sse != null) out.push({ id: 'sse', tekst: 'Stasjonært avvik under ' + crit.sse + ' %', ok: metr.sse <= crit.sse, verdi: fmt(metr.sse) + ' %' });
    if (crit.distDev != null) out.push({ id: 'dd', tekst: 'Avvik ved forstyrrelse under ' + crit.distDev + ' % av området', ok: metr.distDev <= crit.distDev, verdi: fmt(metr.distDev) + ' %' });
    return out;
  }
  function fmt(v) { return isFinite(v) ? (Math.round(v * 10) / 10).toString().replace('.', ',') : '–'; }

  A.sim = { MODELS, run, metrics, check, rightAction, measure, mA, toPct, makePID };
})(window.EV);
