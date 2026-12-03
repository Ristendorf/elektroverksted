/* Kretsløser for likestrøm (nodespenningsanalyse).
 *
 * Kretsen er en liste med elementer. Hvert element går fra punkt a til punkt b
 * (rutenettkoordinater [x, y]).
 *
 *   wire       ledning (ideell)
 *   switch     bryter, props.closed
 *   battery    spenningskilde med indre resistans, props.E, props.Ri. Pluss ligger i b.
 *   resistor   motstand, props.R, props.Pmax (tåleevne i W)
 *   lamp       glødelampe, props.U og props.P (merkeverdier) → R = U²/P
 *   voltmeter  props: ingen. Rød probe (V) i b, svart (COM) i a. Ri = 10 MΩ
 *   ammeter    props.range (A), props.blown (sikring gått). Rød i b, COM i a
 *   ohmmeter   måler resistansen mellom a og b når kretsen er spenningsløs
 *
 * Metode:
 *  1. Ledninger, lukkede brytere og amperemetre slår punkter sammen til «noder».
 *  2. Batterier gjøres om til Norton-ekvivalent (strømkilde E/Ri parallelt med Ri),
 *     slik at matrisen bare inneholder konduktanser. Det gjør løseren robust.
 *  3. Hver sammenhengende del får sin egen referansenode (0 V).
 *  4. Til slutt regnes strømmen i hver ledning ut, slik at strømprikker og
 *     amperemetre viser riktig verdi.
 */
(function (EV) {
  'use strict';

  const VOLTMETER_R = 10e6;
  const SHORT_TYPES = { wire: 1, switch: 1, ammeter: 1 };

  function key(p) { return p[0] + ',' + p[1]; }

  function lampR(p) { return (p.U * p.U) / Math.max(p.P, 1e-9); }

  function isShort(el) {
    if (el.type === 'wire') return true;
    if (el.type === 'switch') return !!el.props.closed;
    if (el.type === 'ammeter') return !el.props.blown;
    return false;
  }

  /** Konduktans for elementer som går inn i nodematrisen */
  function conductance(el) {
    switch (el.type) {
      case 'resistor': return 1 / Math.max(el.props.R, 1e-6);
      case 'lamp': return 1 / Math.max(lampR(el.props), 1e-6);
      case 'voltmeter': return 1 / VOLTMETER_R;
      case 'battery': return 1 / Math.max(el.props.Ri, 1e-4);
      default: return 0;
    }
  }

  /* ---------- Union-find ---------- */
  function UF() { this.p = new Map(); }
  UF.prototype.find = function (x) {
    if (!this.p.has(x)) this.p.set(x, x);
    let r = x;
    while (this.p.get(r) !== r) r = this.p.get(r);
    while (this.p.get(x) !== r) { const n = this.p.get(x); this.p.set(x, r); x = n; }
    return r;
  };
  UF.prototype.union = function (a, b) { const ra = this.find(a), rb = this.find(b); if (ra !== rb) this.p.set(ra, rb); };

  /* ---------- Gauss-eliminasjon med delvis pivotering ---------- */
  function gauss(A, b) {
    const n = b.length;
    for (let c = 0; c < n; c++) {
      let piv = c, best = Math.abs(A[c][c]);
      for (let r = c + 1; r < n; r++) { const v = Math.abs(A[r][c]); if (v > best) { best = v; piv = r; } }
      if (best < 1e-300) continue;
      if (piv !== c) { const t = A[c]; A[c] = A[piv]; A[piv] = t; const tb = b[c]; b[c] = b[piv]; b[piv] = tb; }
      const d = A[c][c];
      for (let r = c + 1; r < n; r++) {
        const f = A[r][c] / d;
        if (f === 0) continue;
        const Ar = A[r], Ac = A[c];
        for (let k = c; k < n; k++) Ar[k] -= f * Ac[k];
        b[r] -= f * b[c];
      }
    }
    const x = new Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) {
      let s = b[r];
      for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k];
      x[r] = Math.abs(A[r][r]) < 1e-300 ? 0 : s / A[r][r];
    }
    return x;
  }

  /**
   * Løser en ren konduktansmatrise.
   * branches: [{n1, n2, g, j}]  g = konduktans mellom n1 og n2, j = strøm fra n1 til n2 i kilden
   *           (en strømkilde j driver strøm inn i n2 og ut av n1)
   * refs: Set med noder som holdes på 0 V
   */
  function nodal(nodes, branches, refs) {
    const idx = new Map();
    nodes.forEach(n => { if (!refs.has(n)) idx.set(n, idx.size); });
    const N = idx.size;
    const A = Array.from({ length: N }, () => new Float64Array(N));
    const b = new Float64Array(N);
    for (const br of branches) {
      const i = idx.has(br.n1) ? idx.get(br.n1) : -1;
      const k = idx.has(br.n2) ? idx.get(br.n2) : -1;
      if (br.g) {
        if (i >= 0) A[i][i] += br.g;
        if (k >= 0) A[k][k] += br.g;
        if (i >= 0 && k >= 0) { A[i][k] -= br.g; A[k][i] -= br.g; }
      }
      if (br.j) {
        if (i >= 0) b[i] -= br.j;
        if (k >= 0) b[k] += br.j;
      }
    }
    const x = gauss(A.map(r => Array.from(r)), Array.from(b));
    const V = new Map();
    nodes.forEach(n => V.set(n, refs.has(n) ? 0 : x[idx.get(n)]));
    return V;
  }

  /** Finner sammenhengende grupper av noder via grener med g > 0 */
  function groups(nodes, branches) {
    const uf = new UF();
    nodes.forEach(n => uf.find(n));
    for (const br of branches) if (br.g > 0 && br.n1 !== br.n2) uf.union(br.n1, br.n2);
    return uf;
  }

  /**
   * Hovedløsning. Returnerer
   * { el: Map(id → {I, Va, Vb, P, reading, status, msg}), pointV: Map(key → V), vmax, warnings: [] }
   * I er strømmen gjennom elementet fra a til b (teknisk strømretning).
   */
  function solveOnce(circuit, opts) {
    opts = opts || {};
    const els = circuit.elements;
    const passive = !!opts.passive; // batterier uten kilde (for ohmmeteret)

    // 1. Noder: punkter slått sammen av korte elementer
    const uf = new UF();
    for (const el of els) {
      uf.find(key(el.a)); uf.find(key(el.b));
      if (isShort(el)) uf.union(key(el.a), key(el.b));
    }
    const nodeOf = p => uf.find(key(p));
    const nodeSet = new Set();
    for (const el of els) { nodeSet.add(nodeOf(el.a)); nodeSet.add(nodeOf(el.b)); }
    const nodes = Array.from(nodeSet);

    // 2. Grener til matrisen
    const branches = [];
    for (const el of els) {
      const g = conductance(el);
      if (!g) continue;
      const br = { el, n1: nodeOf(el.a), n2: nodeOf(el.b), g, j: 0 };
      if (el.type === 'battery' && !passive) br.j = el.props.E * g; // strømkilde fra a (−) til b (+)
      branches.push(br);
    }
    if (opts.extra) branches.push(...opts.extra);

    // 3. Referanse per sammenhengende gruppe. Velg batteriets minuspol om mulig.
    const gr = groups(nodes, branches);
    const refOfGroup = new Map();
    for (const el of els) if (el.type === 'battery') {
      const r = gr.find(nodeOf(el.a));
      if (!refOfGroup.has(r)) refOfGroup.set(r, nodeOf(el.a));
    }
    for (const n of nodes) { const r = gr.find(n); if (!refOfGroup.has(r)) refOfGroup.set(r, n); }
    if (opts.ref) refOfGroup.set(gr.find(opts.ref), opts.ref);
    const refs = new Set(refOfGroup.values());

    const V = nodal(nodes, branches, refs);
    return { uf, nodeOf, nodes, branches, V, gr };
  }

  function solve(circuit) {
    const els = circuit.elements;
    const warnings = [];
    let pass, out;

    // Amperemetre med for stor strøm: sikringen går, og vi løser på nytt
    for (let iter = 0; iter < 6; iter++) {
      pass = solveOnce(circuit);
      out = finish(circuit, pass);
      let blew = false;
      for (const el of els) if (el.type === 'ammeter' && !el.props.blown) {
        const r = out.el.get(el.id);
        if (Math.abs(r.I) > (el.props.range || 10)) { el.props.blown = true; blew = true; }
      }
      if (!blew) break;
    }

    const { nodeOf, V, gr } = pass;

    // Ohmmetre
    for (const el of els) if (el.type === 'ohmmeter') {
      const r = out.el.get(el.id);
      const na = nodeOf(el.a), nb = nodeOf(el.b);
      if (na === nb) { r.reading = 0; r.status = 'ok'; continue; }
      const connected = gr.find(na) === gr.find(nb);
      const vOpen = connected ? V.get(nb) - V.get(na) : 0;
      if (!connected) { r.reading = Infinity; r.status = 'ok'; continue; }
      // Send 1 A inn i b og ut av a i den spenningsløse kretsen, og les av spenningen
      const p2 = solveOnce(circuit, { passive: true, ref: na, extra: [{ n1: na, n2: nb, g: 0, j: 1 }] });
      // Spenning på målestedet, eller et batteri som ligger i målestrømmens vei?
      let sourceInPath = false;
      for (const b of circuit.elements) if (b.type === 'battery' && b.props.E) {
        const Ib = (p2.V.get(p2.nodeOf(b.a)) - p2.V.get(p2.nodeOf(b.b))) / Math.max(b.props.Ri, 1e-4);
        if (Math.abs(Ib) > 1e-4) sourceInPath = true;
      }
      if (Math.abs(vOpen) > 0.02 || sourceInPath) {
        r.reading = null; r.status = 'live';
        r.msg = 'Det er spenning i kretsen! Et ohmmeter skal bare brukes på en spenningsløs komponent. Åpne bryteren eller koble fra batteriet først.';
        continue;
      }
      const R = p2.V.get(nb) - p2.V.get(na);
      r.reading = R > 1e9 ? Infinity : R;
      r.status = 'ok';
    }

    // Advarsler om koblingsfeil
    detectMistakes(circuit, pass, out, warnings);

    out.warnings = warnings;
    return out;
  }

  function finish(circuit, pass) {
    const { nodeOf, V, uf } = pass;
    const res = new Map();
    const pointV = new Map();
    let vmin = Infinity, vmax = -Infinity;

    for (const el of circuit.elements) {
      const Va = V.get(nodeOf(el.a)) || 0, Vb = V.get(nodeOf(el.b)) || 0;
      let I = 0;
      switch (el.type) {
        case 'resistor': I = (Va - Vb) / Math.max(el.props.R, 1e-6); break;
        case 'lamp': I = (Va - Vb) / Math.max(lampR(el.props), 1e-6); break;
        case 'voltmeter': I = (Va - Vb) / VOLTMETER_R; break;
        case 'battery': I = (el.props.E - (Vb - Va)) / Math.max(el.props.Ri, 1e-4); break;
      }
      res.set(el.id, { I, Va, Vb, P: 0, reading: null, status: 'ok', msg: '' });
      for (const p of [el.a, el.b]) {
        const v = V.get(nodeOf(p)) || 0;
        pointV.set(key(p), v);
        if (v < vmin) vmin = v;
        if (v > vmax) vmax = v;
      }
    }

    // Strøm i ledninger, brytere og amperemetre: løs et lite nett per node
    // der hver ledning har lik (liten) resistans og komponentene leverer strøm inn/ut.
    const inj = new Map();
    const addInj = (p, v) => inj.set(key(p), (inj.get(key(p)) || 0) + v);
    for (const el of circuit.elements) {
      if (isShort(el)) continue;
      const r = res.get(el.id);
      if (!r.I) continue;
      addInj(el.a, -r.I); // strømmen forlater ledningsnettet i a
      addInj(el.b, r.I);  // og kommer tilbake i b
    }
    const shortEls = circuit.elements.filter(isShort);
    if (shortEls.length) {
      const pts = new Set();
      shortEls.forEach(el => { pts.add(key(el.a)); pts.add(key(el.b)); });
      const ptsArr = Array.from(pts);
      const refs = new Set();
      const seen = new Set();
      for (const p of ptsArr) { const r = uf.find(p); if (!seen.has(r)) { seen.add(r); refs.add(p); } }
      const branches = shortEls.map(el => ({ n1: key(el.a), n2: key(el.b), g: 1, j: 0 }));
      // Injeksjoner som strømkilder mot referansen i samme node
      const refOf = new Map();
      for (const p of refs) refOf.set(uf.find(p), p);
      for (const p of ptsArr) {
        const j = inj.get(p);
        if (j) branches.push({ n1: refOf.get(uf.find(p)), n2: p, g: 0, j });
      }
      const W = nodal(ptsArr, branches, refs);
      for (const el of shortEls) {
        const r = res.get(el.id);
        r.I = (W.get(key(el.a)) - W.get(key(el.b))) * 1;
      }
    }

    // Avlesninger og effekt
    for (const el of circuit.elements) {
      const r = res.get(el.id);
      const U = r.Va - r.Vb;
      switch (el.type) {
        case 'resistor':
          r.P = U * r.I;
          if (el.props.Pmax && r.P > el.props.Pmax) { r.status = 'hot'; r.msg = 'Motstanden får ' + EV.si(r.P, 'W') + ', men tåler bare ' + EV.si(el.props.Pmax, 'W') + '. Den blir varm og kan brenne.'; }
          break;
        case 'lamp':
          r.P = U * r.I;
          r.glow = EV.clamp(r.P / el.props.P, 0, 1.6);
          if (r.P > el.props.P * 1.3) { r.status = 'hot'; r.msg = 'Lampa får mer effekt enn merkeeffekten og blir overbelastet.'; }
          break;
        case 'battery': {
          const Uk = r.Vb - r.Va;
          r.P = Uk * r.I;
          r.Uk = Uk;
          if (el.props.E > 0 && Uk < 0.3 * el.props.E && r.I > 0) {
            r.status = 'short';
            r.msg = 'Kortslutning! Klemmespenningen har falt til ' + EV.si(Uk, 'V') + ' og strømmen er ' + EV.si(r.I, 'A') + '. Bare den indre resistansen begrenser strømmen.';
          }
          break;
        }
        case 'voltmeter': r.reading = r.Vb - r.Va; break;
        case 'ammeter':
          if (el.props.blown) { r.reading = null; r.status = 'blown'; r.msg = 'Sikringen i amperemeteret har gått. Klikk på instrumentet for å bytte sikring.'; }
          else r.reading = -r.I; // strøm inn i rød (b) og ut av COM (a)
          break;
      }
    }

    return { el: res, pointV, vmin: isFinite(vmin) ? vmin : 0, vmax: isFinite(vmax) ? vmax : 0, warnings: [] };
  }

  /** Ser etter typiske koblingsfeil med instrumentene */
  function detectMistakes(circuit, pass, out, warnings) {
    const els = circuit.elements;
    // a) Amperemeter som kortslutter en komponent (koblet parallelt)
    const ammeters = els.filter(e => e.type === 'ammeter' && !e.props.blown);
    if (ammeters.length) {
      const uf = new UF();
      for (const el of els) {
        uf.find(key(el.a)); uf.find(key(el.b));
        if (isShort(el) && el.type !== 'ammeter') uf.union(key(el.a), key(el.b));
      }
      for (const am of ammeters) {
        for (const el of els) {
          if (!['resistor', 'lamp', 'battery'].includes(el.type)) continue;
          const na = uf.find(key(el.a)), nb = uf.find(key(el.b));
          if (na === nb) continue;
          const a1 = uf.find(key(am.a)), b1 = uf.find(key(am.b));
          if ((na === a1 && nb === b1) || (na === b1 && nb === a1)) {
            warnings.push({ id: am.id, text: 'Amperemeteret ligger parallelt med ' + (el.name || el.type) + ' og kortslutter den. Et amperemeter har nesten ingen indre resistans og skal kobles i serie.' });
            out.el.get(am.id).status = 'parallel';
          }
        }
      }
    }
    // b) Voltmeter i serie: alt rundt voltmeteret har like liten strøm som voltmeteret selv
    for (const vm of els.filter(e => e.type === 'voltmeter')) {
      const r = out.el.get(vm.id);
      if (Math.abs(r.reading) < 0.05) continue;
      const na = pass.nodeOf(vm.a), nb = pass.nodeOf(vm.b);
      let touching = 0, big = false;
      for (const el of els) {
        if (el === vm || !['resistor', 'lamp'].includes(el.type)) continue;
        const ea = pass.nodeOf(el.a), eb = pass.nodeOf(el.b);
        if (ea === na || eb === na || ea === nb || eb === nb) {
          touching++;
          if (Math.abs(out.el.get(el.id).I) > Math.abs(r.I) * 20 + 1e-9) big = true;
        }
      }
      if (touching && !big) {
        r.status = 'series';
        warnings.push({ id: vm.id, text: 'Voltmeteret ligger i serie med kretsen. Det har svært stor indre resistans (10 MΩ), så nesten ingen strøm går, og det viser nesten hele kildespenningen. Over en åpen bryter er dette en vanlig feilsøkingsmåling.' });
      }
    }
    for (const el of els) {
      const r = out.el.get(el.id);
      if (r.msg && ['short', 'hot', 'blown', 'live'].includes(r.status)) warnings.push({ id: el.id, text: r.msg });
    }
  }

  EV.solver = { solve, lampR, VOLTMETER_R, key };
})(window.EV);
