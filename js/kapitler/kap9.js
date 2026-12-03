/* Kapittel 9 – Sammensatte kretser */
(function (EV) {
  'use strict';
  const el = EV.el, svg = EV.svg, num = EV.num, si = EV.si, Y = EV.sym, T = Y.text, C = EV.cx;
  const v = t => el('span', { class: 'v', text: t });
  const PI2 = 2 * Math.PI;

  /* ================================================================
     Figur 1: parallellkrets R ∥ L ∥ C
     ================================================================ */
  function parallelFigure(host) {
    const f = EV.figure('Parallellkrets: R, L og C', 'I en parallellkrets er <b>spenningen</b> felles og brukes som referanse. Strømmen i R er i fase med U, strømmen i L ligger 90° etter, og strømmen i C 90° foran. Hovedstrømmen er den geometriske summen.');
    let U = 60, fr = 50, R = 240, L = 0.6, Cu = 8, on = { R: true, L: true, C: true };
    const s = svg('svg', { viewBox: '0 0 600 260', class: 'fig', role: 'img', 'aria-label': 'Parallellkrets og strømvisere' });
    const g = svg('g'); s.appendChild(g);
    const outs = { IR: v(''), IL: v(''), IC: v(''), I: v(''), cos: v(''), Z: v('') };
    const box = k => el('label', { class: 'small' }, [el('input', { type: 'checkbox', checked: true, onchange: e => { on[k] = e.target.checked; draw(); } }), ' ' + k]);
    const ctrls = el('div', { class: 'controls' }, [
      el('div', { class: 'row' }, [box('R'), box('L'), box('C')]),
      EV.slider({ label: 'Spenning U', min: 10, max: 400, step: 1, value: U, unit: 'V', oninput: x => { U = x; draw(); } }).el,
      EV.slider({ label: 'Resistans R', min: 10, max: 2000, log: true, value: R, unit: 'Ω', oninput: x => { R = x; draw(); } }).el,
      EV.slider({ label: 'Induktans L', min: 0.05, max: 5, log: true, value: L, unit: 'H', oninput: x => { L = x; draw(); } }).el,
      EV.slider({ label: 'Kapasitans C', min: 1, max: 100, log: true, value: Cu, fmt: x => si(x * 1e-6, 'F'), oninput: x => { Cu = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('I<sub>R</sub> = U/R', outs.IR), EV.stat('I<sub>L</sub> = U/X<sub>L</sub>', outs.IL), EV.stat('I<sub>C</sub> = U/X<sub>C</sub>', outs.IC), EV.stat('Hovedstrøm I', outs.I, 'hi'), EV.stat('cos φ', outs.cos), EV.stat('Z = U/I', outs.Z)])
    ]);
    const calc = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const XL = PI2 * fr * L, XC = 1 / (PI2 * fr * Cu * 1e-6);
      const IR = on.R ? U / R : 0, IL = on.L ? U / XL : 0, IC = on.C ? U / XC : 0, I = Math.hypot(IR, IL - IC);
      outs.IR.textContent = si(IR, 'A'); outs.IL.textContent = si(IL, 'A'); outs.IC.textContent = si(IC, 'A'); outs.I.textContent = si(I, 'A');
      outs.cos.textContent = I > 0 ? num(IR / I, 3) + (IL > IC ? ' ind.' : IC > IL ? ' kap.' : '') : '–'; outs.Z.textContent = I > 0 ? si(U / I, 'Ω') : '∞';
      EV.clear(g);
      g.append(Y.acSource(40, 130, null), T(64, 134, num(U) + ' V', 'font-size:12px'), Y.wire([[40, 114], [40, 40], [300, 40]]), Y.wire([[40, 146], [40, 220], [300, 220]]), Y.arrow(80, 28, 130, 28, 'I'));
      [['R', 140], ['L', 210], ['C', 280]].forEach(([k, x]) => {
        const op = on[k] ? 1 : 0.2;
        g.append(Y.wire([[x, 40], [x, 104]], { opacity: op }), Y.wire([[x, 156], [x, 220]], { opacity: op }), Y.dot(x, 40), Y.dot(x, 220));
        if (k === 'R') g.append(Y.resistor(x, 130, false, 'R', null, { opacity: op }));
        else if (k === 'L') g.append(Y.coil(x, 130, false, 'L', null, { opacity: op }));
        else g.append(Y.wire([[x, 104], [x, 125]], { opacity: op }), Y.wire([[x, 135], [x, 156]], { opacity: op }), Y.capacitor(x, 130, false, 'C', null, { opacity: op }));
      });
      const ox = 380, oy = 130, k = 85 / Math.max(I, IR, IL, IC, 1e-9);
      g.append(T(480, 20, 'Strømviserne (U er referanse)', 'font-size:12px;font-weight:600', 'middle'), Y.arrow(ox, oy, 590, oy, 'U', 'var(--muted)'));
      const vecs = [];
      if (IR) vecs.push({ re: IR, im: 0, color: 'var(--ink-2)', label: 'Iʀ', ly: 18 });
      if (IL) vecs.push({ re: 0, im: -IL, color: 'var(--hot)', label: 'Iʟ', x0: ox + IR * k, y0: oy, lx: -22, ly: 4 });
      if (IC) vecs.push({ re: 0, im: IC, color: 'var(--accent)', label: 'Iᴄ', x0: ox + IR * k + 10, y0: oy + IL * k, lx: 6, ly: 12 });
      vecs.push({ re: IR, im: IC - IL, color: 'var(--good)', label: 'I', lx: -18 });
      EV.phasors(g, ox, oy, vecs, k);
      calc.innerHTML = `X<sub>L</sub> = ${si(XL, 'Ω')}, X<sub>C</sub> = ${si(XC, 'Ω')}. I = √(I<sub>R</sub>² + (I<sub>L</sub> − I<sub>C</sub>)²) = √(${num(IR, 3)}² + ${num(IL - IC, 3)}²) = <b>${si(I, 'A')}</b>. Vanlig sum ville gitt ${si(IR + IL + IC, 'A')}.`;
    }
    draw();
  }

  /* ================================================================
     Figur 2: RC-filter
     ================================================================ */
  function filterFigure(host) {
    const f = EV.figure('RC-filter: lavpass og høypass', 'En RC-krets kan slippe gjennom lave eller høye frekvenser. Ved <b>grensefrekvensen</b> f<sub>g</sub> er X<sub>C</sub> = R, og utgangsspenningen er 0,707 av inngangen (−3 dB).');
    let type = 'lav', R = 680, Cn = 100, fr = 1000;
    const s = svg('svg', { viewBox: '0 0 600 270', class: 'fig', role: 'img', 'aria-label': 'Frekvensgang for RC-filter' });
    const g = svg('g'); s.appendChild(g);
    const outs = { fg: v(''), a: v(''), ph: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented([{ value: 'lav', label: 'Lavpass (C etter R)' }, { value: 'hoy', label: 'Høypass (R etter C)' }], type, x => { type = x; draw(); }),
      EV.slider({ label: 'R', min: 100, max: 100000, log: true, value: R, unit: 'Ω', oninput: x => { R = x; draw(); } }).el,
      EV.slider({ label: 'C', min: 1, max: 10000, log: true, value: Cn, fmt: x => si(x * 1e-9, 'F'), oninput: x => { Cn = x; draw(); } }).el,
      EV.slider({ label: 'Signalfrekvens f', min: 10, max: 100000, log: true, value: fr, unit: 'Hz', oninput: x => { fr = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('f<sub>g</sub> = 1/(2π·R·C)', outs.fg, 'hi'), EV.stat('U<sub>ut</sub>/U<sub>inn</sub> ved f', outs.a), EV.stat('Faseforskyvning', outs.ph)])
    ]);
    const calc = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const Cf = Cn * 1e-9, fg = 1 / (PI2 * R * Cf);
      const amp = x => { const r = x / fg; return type === 'lav' ? 1 / Math.sqrt(1 + r * r) : r / Math.sqrt(1 + r * r); };
      const ph = x => type === 'lav' ? -EV.deg(Math.atan(x / fg)) : 90 - EV.deg(Math.atan(x / fg));
      outs.fg.textContent = si(fg, 'Hz'); outs.a.textContent = num(amp(fr), 3); outs.ph.textContent = num(ph(fr), 3) + '°';
      EV.clear(g);
      // Lite skjema
      const sx = 60;
      g.append(Y.terminal(sx, 40, ''), T(sx - 10, 45, 'inn', 'font-weight:700', 'end'), Y.terminal(sx, 110, ''), Y.wire([[sx, 110], [200, 110]]), Y.terminal(200, 40, 'ut'), Y.terminal(200, 110, ''));
      if (type === 'lav') g.append(Y.wire([[sx, 40], [74, 40]]), Y.resistor(100, 40, true, 'R', null), Y.wire([[126, 40], [200, 40]]), Y.wire([[160, 40], [160, 70]]), Y.capacitor(160, 75, false, 'C', null), Y.wire([[160, 80], [160, 110]]), Y.dot(160, 40), Y.dot(160, 110));
      else g.append(Y.wire([[sx, 40], [95, 40]]), Y.capacitor(100, 40, true, 'C', null), Y.wire([[105, 40], [200, 40]]), Y.wire([[160, 40], [160, 49]]), Y.resistor(160, 75, false, 'R', null), Y.wire([[160, 101], [160, 110]]), Y.dot(160, 40), Y.dot(160, 110));
      const { fx, fy } = EV.plot(g, { x0: 260, y0: 230, w: 320, h: 200, xs: [10, 100000], ys: [0, 1.05], logx: true, yl: 'Uut/Uinn', curves: [{ fn: amp, n: 300 }] });
      [10, 100, 1000, 10000, 100000].forEach(x => g.appendChild(T(fx(x), 246, si(x, 'Hz'), 'font-size:10px', 'middle')));
      g.append(svg('line', { x1: fx(10), y1: fy(0.707), x2: fx(100000), y2: fy(0.707), stroke: 'var(--muted)', 'stroke-dasharray': '2 4' }), T(fx(100000), fy(0.707) - 4, '0,707', 'font-size:11px', 'end'));
      if (fg >= 10 && fg <= 100000) g.append(svg('line', { x1: fx(fg), y1: fy(0), x2: fx(fg), y2: fy(1.05), stroke: 'var(--good)', 'stroke-dasharray': '4 4' }), T(fx(fg) + 4, fy(1.0) + 14, 'fg', 'font-size:12px;fill:var(--good);font-weight:700'));
      g.append(svg('circle', { cx: fx(fr), cy: fy(amp(fr)), r: 5, fill: 'var(--hot)' }));
      calc.innerHTML = `f<sub>g</sub> = 1/(2π·${num(R, 3)}·${num(Cf, 3)}) = <b>${si(fg, 'Hz')}</b>. ` + (type === 'lav' ? 'Lave frekvenser slipper gjennom, høye dempes. Kalles også integreringsledd (utgangen tas over C).' : 'Høye frekvenser slipper gjennom, lave dempes. Kalles også differensieringsledd (utgangen tas over R).');
    }
    draw();
  }

  /* ================================================================
     Figur 3: fasekompensering
     ================================================================ */
  function compFigure(host) {
    const f = EV.figure('Fasekompensering', 'En kondensator parallelt med lasten leverer reaktiv effekt lokalt. Da slipper nettet å levere den, og strømmen i kabelen går ned. Den aktive effekten P er den samme.');
    let P = 6300, c1 = 0.6, c2 = 0.95, U = 230;
    const s = svg('svg', { viewBox: '0 0 600 260', class: 'fig', role: 'img', 'aria-label': 'Effekttrekant før og etter kompensering' });
    const g = svg('g'); s.appendChild(g);
    const outs = { QC: v(''), C: v(''), I1: v(''), I2: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'Aktiv effekt P', min: 500, max: 20000, step: 100, value: P, unit: 'W', oninput: x => { P = x; draw(); } }).el,
      EV.slider({ label: 'Spenning U', min: 200, max: 420, step: 1, value: U, unit: 'V', oninput: x => { U = x; draw(); } }).el,
      EV.slider({ label: 'cos φ<sub>1</sub> før', min: 0.3, max: 0.99, step: 0.01, value: c1, fmt: x => num(x, 3), oninput: x => { c1 = x; draw(); } }).el,
      EV.slider({ label: 'cos φ<sub>2</sub> ønsket', min: 0.3, max: 1, step: 0.01, value: c2, fmt: x => num(x, 3), oninput: x => { c2 = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('Q<sub>C</sub> = P·(tan φ<sub>1</sub> − tan φ<sub>2</sub>)', outs.QC, 'hi'), EV.stat('C = Q<sub>C</sub>/(2π·f·U²)', outs.C, 'hi'), EV.stat('Strøm før', outs.I1), EV.stat('Strøm etter', outs.I2)])
    ]);
    const calc = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const t1 = Math.tan(Math.acos(c1)), t2 = Math.tan(Math.acos(Math.min(c2, 1))), QC = Math.max(0, P * (t1 - t2)), Cf = QC / (PI2 * 50 * U * U);
      const Q1 = P * t1, Q2 = Q1 - QC, I1 = P / (U * c1), I2 = Math.hypot(P, Q2) / U;
      outs.QC.textContent = si(QC, 'VAr'); outs.C.textContent = si(Cf, 'F'); outs.I1.textContent = si(I1, 'A'); outs.I2.textContent = si(I2, 'A');
      EV.clear(g);
      const k = Math.min(300 / P, 210 / Math.max(Q1, 1)), ox = 60, oy = 235;
      const px = ox + P * k;
      g.append(
        Y.arrow(ox, oy, px, oy, null, 'var(--good)'), T((ox + px) / 2, oy + 18, 'P = ' + si(P, 'W'), 'font-size:12px;font-weight:700;fill:var(--good)', 'middle'),
        Y.arrow(px, oy, px, oy - Q1 * k, null, 'var(--hot)'), T(px + 8, oy - Q1 * k / 2, 'Q₁ = ' + si(Q1, 'VAr'), 'font-size:12px;fill:var(--hot)'),
        Y.arrow(ox, oy, px, oy - Q1 * k, null, 'var(--muted)'), T(ox + (px - ox) * 0.35 - 10, oy - Q1 * k * 0.35 - 10, 'S₁', 'font-size:12px;fill:var(--muted)', 'end'),
        Y.arrow(px + 110, oy - Q1 * k, px + 110, oy - Q2 * k, null, 'var(--accent)'), T(px + 118, oy - (Q1 + Q2) / 2 * k, 'Qc = ' + si(QC, 'VAr'), 'font-size:12px;fill:var(--accent)'),
        Y.arrow(ox, oy, px, oy - Q2 * k, null, 'var(--ink)'), T((ox + px) / 2 + 10, oy - Q2 * k / 2 + 16, 'S₂', 'font-size:12px;font-weight:700')
      );
      calc.innerHTML = EV.steps([
        `tan φ<sub>1</sub> = ${num(t1, 4)}, tan φ<sub>2</sub> = ${num(t2, 4)}`,
        `Q<sub>C</sub> = P·(tan φ<sub>1</sub> − tan φ<sub>2</sub>) = ${num(P)}·${num(t1 - t2, 4)} = <b>${si(QC, 'VAr')}</b>`,
        `C = Q<sub>C</sub>/(2π·f·U²) = ${num(QC, 4)}/(2π·50·${num(U)}²) = <b>${si(Cf, 'F')}</b>`,
        `Strømmen går fra ${si(I1, 'A')} til ${si(I2, 'A')}.`
      ]);
    }
    draw();
  }

  /* ================================================================
     Figur 4: resonans
     ================================================================ */
  function resFigure(host) {
    const f = EV.figure('Resonans', 'Ved resonansfrekvensen er X<sub>L</sub> = X<sub>C</sub>, og de opphever hverandre. I en <b>seriekrets</b> blir Z minst og strømmen størst. I en <b>parallellkrets</b> blir Z størst og hovedstrømmen minst.');
    let mode = 'serie', R = 20, L = 0.1, Cu = 10, fr = 100;
    const U = 10;
    const s = svg('svg', { viewBox: '0 0 600 260', class: 'fig', role: 'img', 'aria-label': 'Strøm eller impedans mot frekvens' });
    const g = svg('g'); s.appendChild(g);
    const outs = { f0: v(''), I: v(''), UL: v(''), Z: v('') };
    const fS = EV.slider({ label: 'Frekvens f', min: 20, max: 1000, log: true, value: fr, unit: 'Hz', oninput: x => { fr = x; draw(); } });
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented([{ value: 'serie', label: 'Serieresonans' }, { value: 'parallell', label: 'Parallellresonans' }], mode, x => { mode = x; draw(); }),
      EV.slider({ label: 'R', min: 1, max: 1000, log: true, value: R, unit: 'Ω', oninput: x => { R = x; draw(); } }).el,
      EV.slider({ label: 'L', min: 0.01, max: 1, log: true, value: L, unit: 'H', oninput: x => { L = x; draw(); } }).el,
      EV.slider({ label: 'C', min: 1, max: 100, log: true, value: Cu, fmt: x => si(x * 1e-6, 'F'), oninput: x => { Cu = x; draw(); } }).el,
      fS.el,
      el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn ghost', onclick: () => fS.set(1 / (PI2 * Math.sqrt(L * Cu * 1e-6))) }, 'Gå til f₀')]),
      el('div', { class: 'stats' }, [EV.stat('f<sub>0</sub> = 1/(2π·√(L·C))', outs.f0, 'hi'), EV.stat('Z', outs.Z), EV.stat('Strøm fra kilden (10 V)', outs.I), EV.stat('U<sub>L</sub> (= U<sub>C</sub> ved f<sub>0</sub>)', outs.UL)])
    ]);
    const calc = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const Cf = Cu * 1e-6, f0 = 1 / (PI2 * Math.sqrt(L * Cf));
      const Zs = x => { const X = PI2 * x * L - 1 / (PI2 * x * Cf); return Math.hypot(R, X); };
      const Zp = x => { const y = C.add(C.c(1 / R, 0), C.c(0, PI2 * x * Cf - 1 / (PI2 * x * L))); return 1 / C.abs(y); };
      const Z = mode === 'serie' ? Zs(fr) : Zp(fr), I = U / Z, XL = PI2 * fr * L;
      outs.f0.textContent = si(f0, 'Hz'); outs.Z.textContent = si(Z, 'Ω'); outs.I.textContent = si(I, 'A');
      outs.UL.textContent = mode === 'serie' ? si(I * XL, 'V') : si(U, 'V') + ' (felles)';
      EV.clear(g);
      const fn = x => U / (mode === 'serie' ? Zs(x) : Zp(x));
      let ymax = 0; for (let i = 0; i <= 200; i++) ymax = Math.max(ymax, fn(20 * Math.pow(50, i / 200)));
      const { fx, fy } = EV.plot(g, { x0: 50, y0: 225, w: 520, h: 195, xs: [20, 1000], ys: [0, ymax * 1.1], logx: true, yl: 'I fra kilden', curves: [{ fn, n: 400 }] });
      [20, 50, 100, 200, 500, 1000].forEach(x => g.appendChild(T(fx(x), 242, x + ' Hz', 'font-size:10px', 'middle')));
      if (f0 >= 20 && f0 <= 1000) g.append(svg('line', { x1: fx(f0), y1: fy(0), x2: fx(f0), y2: fy(ymax * 1.1), stroke: 'var(--good)', 'stroke-dasharray': '4 4' }), T(fx(f0) + 4, 30, 'f₀', 'font-weight:700;fill:var(--good)'));
      if (fr >= 20 && fr <= 1000) g.append(svg('circle', { cx: fx(fr), cy: fy(I), r: 5, fill: 'var(--hot)' }));
      calc.innerHTML = mode === 'serie'
        ? `f<sub>0</sub> = 1/(2π·√(${num(L, 3)}·${num(Cf, 3)})) = <b>${si(f0, 'Hz')}</b>. Ved f<sub>0</sub> er Z = R og I = U/R = ${si(U / R, 'A')}. Spenningen over L og C kan da bli <b>mye større enn U</b>: U<sub>L</sub> = I·X<sub>L</sub> = ${si(U / R * PI2 * f0 * L, 'V')}.`
        : `Ved f<sub>0</sub> = ${si(f0, 'Hz')} opphever I<sub>L</sub> og I<sub>C</sub> hverandre. Hovedstrømmen er da bare I<sub>R</sub> = U/R = ${si(U / R, 'A')}, men det går en stor strøm som pendler mellom L og C.`;
    }
    draw();
  }

  /* ================================================================
     Labb: fasekompenser en motor
     ================================================================ */
  function labSection(host) {
    const P = 6300, cos1 = 0.6, U = 230, BANK = [0, 25, 50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 700, 800];
    let ci = 0;
    host.appendChild(el('p', { html: `En motor bruker P = ${num(P)} W med cos φ = ${num(cos1)} på ${U} V (samme tall som i boka, men med dagens 230 V). Velg kondensator i trinn og se hva som skjer med strømmen og cos φ.` }));
    const f = EV.figure('Kompenseringsanlegget', null);
    const s = svg('svg', { viewBox: '0 0 600 230', class: 'fig', role: 'img', 'aria-label': 'Motor med kondensator i parallell' });
    const g = svg('g'); s.appendChild(g);
    const outs = { C: v(''), I: v(''), cos: v(''), Q: v('') };
    const cS = EV.slider({ label: 'Kondensatorbatteri', min: 0, max: BANK.length - 1, step: 1, value: 0, fmt: i => BANK[i] + ' µF', oninput: x => { ci = x; update(); } });
    const ctrls = el('div', { class: 'controls' }, [cS.el,
      el('div', { class: 'stats' }, [EV.stat('Strøm i kabelen', outs.I, 'hi'), EV.stat('cos φ mot nettet', outs.cos, 'hi'), EV.stat('Q fra nettet', outs.Q), EV.stat('Q<sub>C</sub> fra kondensatoren', outs.C)])]);
    const note = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, note]), ctrls]));
    host.appendChild(f);
    const tasks = EV.taskList([
      { text: 'Finn den <b>minste</b> kondensatoren som gir cos φ ≥ 0,95 (induktiv).', hint: 'Regn ut Q<sub>C</sub> = P·(tan φ<sub>1</sub> − tan φ<sub>2</sub>) og C = Q<sub>C</sub>/(2π·f·U²). Velg nærmeste trinn over.', check: st => st.minOk },
      { text: 'Finn trinnet som gir cos φ nærmest 1 (full kompensering).', hint: 'Full kompensering: Q<sub>C</sub> = Q<sub>1</sub> = P·tan φ<sub>1</sub> = 8,4 kVAr.', check: st => st.full },
      { text: '<b>Overkompenser</b>: velg så stor kondensator at kretsen blir kapasitiv. Hva skjer med strømmen?', hint: 'Gå over 500 µF. Strømmen øker igjen, og cos φ blir kapasitiv.', check: st => st.over }
    ], 'Oppgaver i labben');
    host.appendChild(tasks.el);
    const st = { minOk: false, full: false, over: false };
    const qc = c => PI2 * 50 * c * 1e-6 * U * U;
    const Q1 = P * Math.tan(Math.acos(cos1));
    const best = BANK.reduce((b, c, i) => { const q = Q1 - qc(c); const cs = P / Math.hypot(P, q); return cs > b.cs ? { i, cs } : b; }, { i: 0, cs: 0 }).i;
    const minI = BANK.findIndex(c => { const q = Q1 - qc(c); return q >= 0 && P / Math.hypot(P, q) >= 0.95; });
    function update() {
      const Cuf = BANK[ci], QC = qc(Cuf), Q = Q1 - QC, S = Math.hypot(P, Q), I = S / U, cos = P / S;
      outs.C.textContent = si(QC, 'VAr'); outs.I.textContent = si(I, 'A'); outs.cos.textContent = num(cos, 3) + (Q > 1 ? ' ind.' : Q < -1 ? ' kap.' : ''); outs.Q.textContent = si(Q, 'VAr');
      if (ci === minI) st.minOk = true;
      if (ci === best) st.full = true;
      if (Q < -200) st.over = true;
      EV.clear(g);
      g.append(Y.acSource(50, 115, null), T(50, 155, U + ' V', 'font-size:12px', 'middle'), Y.wire([[50, 99], [50, 40], [470, 40], [470, 80]]), Y.wire([[50, 131], [50, 200], [470, 200], [470, 150]]),
        svg('circle', { cx: 470, cy: 115, r: 34, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2.5 }), T(470, 121, 'M', 'font-size:22px;font-weight:800', 'middle'), T(470, 168, num(P / 1000) + ' kW, cos φ ' + num(cos1), 'font-size:11px', 'middle'),
        Y.wire([[330, 40], [330, 110]], { opacity: Cuf ? 1 : 0.25 }), Y.wire([[330, 120], [330, 200]], { opacity: Cuf ? 1 : 0.25 }), Y.capacitor(330, 115, false, 'C', Cuf + ' µF', { opacity: Cuf ? 1 : 0.25 }), Y.dot(330, 40), Y.dot(330, 200),
        Y.arrow(110, 26, 200, 26, null, cos < 0.95 && Q > 0 ? 'var(--hot)' : 'var(--good)'), T(210, 30, 'I = ' + si(I, 'A'), 'font-size:13px;font-weight:700'));
      const w = EV.clamp(2 + I / 6, 2, 10);
      g.append(Y.wire([[60, 40], [320, 40]], { color: 'color-mix(in oklab, var(--hot) ' + Math.round(EV.clamp((I - 25) / 25, 0, 1) * 100) + '%, var(--wire))', width: w }));
      note.innerHTML = Q > 1 ? 'Kretsen er fortsatt induktiv. Nettet leverer fortsatt noe reaktiv effekt.' : Q < -1 ? 'Overkompensert: kondensatoren leverer mer reaktiv effekt enn motoren trenger. Strømmen øker igjen, og spenningen kan stige. Kompenser til ca. 0,95 induktiv.' : 'Fullt kompensert: nettet leverer bare aktiv effekt.';
      tasks.update(st);
    }
    update();
  }

  /* ================================================================
     Oppgaver
     ================================================================ */
  const R = EV.rnd;
  const GEN = [
    { id: 'rcpar', title: 'R og C parallelt', gen() {
      const U = R.pick([60, 100, 230]), Rr = R.pick([100, 240, 470]), Cu = R.pick([4, 8, 10, 20]);
      const XC = 1 / (PI2 * 50 * Cu * 1e-6), IR = U / Rr, IC = U / XC;
      return { q: `En motstand på <b>${Rr} Ω</b> og en kondensator på <b>${Cu} µF</b> står parallelt på <b>${U} V, 50 Hz</b>. Finn I<sub>R</sub>, I<sub>C</sub> og hovedstrømmen.`,
        ask: [{ label: 'I<sub>R</sub>', unit: 'A', value: IR }, { label: 'I<sub>C</sub>', unit: 'A', value: IC }, { label: 'I', unit: 'A', value: Math.hypot(IR, IC) }],
        solution: EV.steps([`X<sub>C</sub> = 1/(2π·50·${Cu}·10⁻⁶) = ${num(XC, 4)} Ω`, `I<sub>R</sub> = U/R = <b>${num(IR, 4)} A</b>, I<sub>C</sub> = U/X<sub>C</sub> = <b>${num(IC, 4)} A</b>`, `I = √(I<sub>R</sub>² + I<sub>C</sub>²) = <b>${num(Math.hypot(IR, IC), 4)} A</b>`]) };
    } },
    { id: 'rlpar', title: 'R og L parallelt', gen() {
      const U = R.pick([100, 230]), Rr = R.pick([50, 100, 200]), L = R.pick([0.1, 0.2, 0.5]);
      const XL = PI2 * 50 * L, IR = U / Rr, IL = U / XL, I = Math.hypot(IR, IL);
      return { q: `R = <b>${Rr} Ω</b> og en ren spole L = <b>${num(L)} H</b> står parallelt på <b>${U} V, 50 Hz</b>. Finn hovedstrømmen og cos φ.`,
        ask: [{ label: 'I', unit: 'A', value: I }, { label: 'cos φ', unit: '', value: IR / I }],
        solution: EV.steps([`X<sub>L</sub> = 2π·50·${num(L)} = ${num(XL, 4)} Ω`, `I<sub>R</sub> = ${num(IR, 4)} A, I<sub>L</sub> = ${num(IL, 4)} A`, `I = √(I<sub>R</sub>² + I<sub>L</sub>²) = <b>${num(I, 4)} A</b>, cos φ = I<sub>R</sub>/I = <b>${num(IR / I, 3)}</b>`]) };
    } },
    { id: 'greiner', title: 'Hovedstrøm fra greinstrømmer', gen() {
      const IR1 = R.pick([1.8, 2, 2.4]), IR2 = R.pick([1, 1.5, 2]), IL = R.pick([2.4, 3, 4]), IC = R.pick([0.5, 1, 1.5]);
      const I = Math.hypot(IR1 + IR2, IL - IC);
      return { q: `En spole har resistiv del <b>${num(IR1)} A</b> og reaktiv del <b>${num(IL)} A</b>. Parallelt står en motstand med <b>${num(IR2)} A</b> og en kondensator med <b>${num(IC)} A</b>. Hva er hovedstrømmen?`,
        ask: [{ label: 'I', unit: 'A', value: I }],
        solution: EV.steps([`ΣI<sub>R</sub> = ${num(IR1)} + ${num(IR2)} = ${num(IR1 + IR2)} A`, `I<sub>L</sub> − I<sub>C</sub> = ${num(IL)} − ${num(IC)} = ${num(IL - IC)} A`, `I = √(${num(IR1 + IR2)}² + ${num(IL - IC)}²) = <b>${num(I, 4)} A</b>`]) };
    } },
    { id: 'dekomp', title: 'Spolestrøm i deler', gen() {
      const I1 = R.pick([2, 3, 4, 5]), c = R.pick([0.5, 0.6, 0.8]);
      return { q: `En spole trekker <b>${I1} A</b> med cos φ<sub>1</sub> = <b>${num(c)}</b>. Del strømmen i en resistiv og en reaktiv del.`,
        ask: [{ label: 'I<sub>R</sub>', unit: 'A', value: I1 * c }, { label: 'I<sub>XL</sub>', unit: 'A', value: I1 * Math.sqrt(1 - c * c) }],
        solution: EV.steps([`I<sub>R</sub> = I<sub>1</sub>·cos φ<sub>1</sub> = <b>${num(I1 * c, 4)} A</b> (i fase med U)`, `I<sub>XL</sub> = I<sub>1</sub>·sin φ<sub>1</sub> = <b>${num(I1 * Math.sqrt(1 - c * c), 4)} A</b> (90° etter U)`]) };
    } },
    { id: 'fg', title: 'Grensefrekvens', gen() {
      const Rr = R.pick([680, 1000, 2200, 4700, 10000]), Cn = R.pick([1, 10, 47, 100, 220]);
      const fg = 1 / (PI2 * Rr * Cn * 1e-9);
      return { q: `Et RC-filter har R = <b>${si(Rr, 'Ω')}</b> og C = <b>${Cn} nF</b>. Hva er grensefrekvensen? Hva er U<sub>ut</sub> ved f<sub>g</sub> når U<sub>inn</sub> = 10 V?`,
        ask: [{ label: 'f<sub>g</sub>', unit: 'Hz', value: fg }, { label: 'U<sub>ut</sub>', unit: 'V', value: 10 / Math.SQRT2 }],
        solution: EV.steps([`f<sub>g</sub> = 1/(2π·R·C) = 1/(2π·${Rr}·${Cn}·10⁻⁹) = <b>${si(fg, 'Hz')}</b>`, `Ved f<sub>g</sub> er U<sub>ut</sub> = 0,707·U<sub>inn</sub> = <b>7,07 V</b>`]) };
    } },
    { id: 'kompQ', title: 'Fasekompensering', gen() {
      const P = R.pick([3000, 5000, 6300, 10000, 15000]), c1 = R.pick([0.6, 0.65, 0.7, 0.75]), c2 = R.pick([0.9, 0.95, 1]), U = R.pick([230, 400]);
      const QC = P * (Math.tan(Math.acos(c1)) - Math.tan(Math.acos(c2))), Cf = QC / (PI2 * 50 * U * U);
      return { q: `En last på <b>${num(P)} W</b> med cos φ = <b>${num(c1)}</b> skal kompenseres til cos φ = <b>${num(c2)}</b> med en kondensator på <b>${U} V, 50 Hz</b>. Finn Q<sub>C</sub> og C.`,
        ask: [{ label: 'Q<sub>C</sub>', unit: 'VAr', value: QC }, { label: 'C', unit: 'F', value: Cf }],
        solution: EV.steps([`tan φ<sub>1</sub> = ${num(Math.tan(Math.acos(c1)), 4)}, tan φ<sub>2</sub> = ${num(Math.tan(Math.acos(c2)), 4)}`, `Q<sub>C</sub> = P·(tan φ<sub>1</sub> − tan φ<sub>2</sub>) = <b>${num(QC, 4)} VAr</b>`, `C = Q<sub>C</sub>/(2π·f·U²) = <b>${si(Cf, 'F')}</b>`]) };
    } },
    { id: 'nettstrom', title: 'Strøm fra nettet', gen() {
      const P = R.pick([3000, 6300, 9000]), c = R.pick([0.6, 0.7, 0.8]), U = 230;
      return { q: `En last på <b>${num(P)} W</b> har cos φ = <b>${num(c)}</b>. Hvor stor er S og strømmen fra nettet på 230 V?`,
        ask: [{ label: 'S', unit: 'VA', value: P / c }, { label: 'I', unit: 'A', value: P / c / U }],
        solution: EV.steps([`S = P/cos φ = <b>${num(P / c, 4)} VA</b>`, `I = S/U = <b>${num(P / c / U, 4)} A</b>`]) };
    } },
    { id: 'f0', title: 'Resonansfrekvens', gen() {
      const L = R.pick([0.01, 0.05, 0.1, 0.5]), Cu = R.pick([1, 4.7, 10, 47, 100]);
      const f0 = 1 / (PI2 * Math.sqrt(L * Cu * 1e-6));
      return { q: `En spole på <b>${num(L)} H</b> og en kondensator på <b>${num(Cu)} µF</b>. Hva er resonansfrekvensen?`,
        ask: [{ label: 'f<sub>0</sub>', unit: 'Hz', value: f0 }],
        solution: EV.steps([`f<sub>0</sub> = 1/(2π·√(L·C)) = 1/(2π·√(${num(L)}·${num(Cu)}·10⁻⁶)) = <b>${si(f0, 'Hz')}</b>`]) };
    } },
    { id: 'serieres', title: 'Serieresonans', gen() {
      const U = R.pick([10, 12, 24]), Rr = R.pick([5, 10, 20]), L = R.pick([0.1, 0.2]), Cu = R.pick([10, 22, 47]);
      const f0 = 1 / (PI2 * Math.sqrt(L * Cu * 1e-6)), I = U / Rr, UL = I * PI2 * f0 * L;
      return { q: `En seriekrets med R = <b>${Rr} Ω</b>, L = <b>${num(L)} H</b> og C = <b>${Cu} µF</b> får <b>${U} V</b> ved resonansfrekvensen. Finn I og spenningen over spolen.`,
        ask: [{ label: 'I', unit: 'A', value: I }, { label: 'U<sub>L</sub>', unit: 'V', value: UL }],
        solution: EV.steps([`Ved resonans er Z = R: I = U/R = <b>${num(I, 4)} A</b>`, `f<sub>0</sub> = ${num(f0, 4)} Hz, X<sub>L</sub> = 2π·f<sub>0</sub>·L = ${num(PI2 * f0 * L, 4)} Ω`, `U<sub>L</sub> = I·X<sub>L</sub> = <b>${num(UL, 4)} V</b>. Det er mer enn U! U<sub>C</sub> er like stor og motsatt rettet.`]) };
    } },
    { id: 'rlserie', title: 'Spole med seriemotstand', gen() {
      const U = R.pick([220, 230]), I = R.pick([4, 5, 5.9, 7]), Rr = R.pick([15, 20, 25]);
      const Z = U / I;
      const XL = Math.sqrt(Z * Z - Rr * Rr);
      return { q: `En spole i serie med en motstand er koblet til <b>${U} V</b> og trekker <b>${num(I)} A</b>. Samlet resistans (motstand + tråd) er <b>${Rr} Ω</b>. Finn Z, X<sub>L</sub> og φ.`,
        ask: [{ label: 'Z', unit: 'Ω', value: Z }, { label: 'X<sub>L</sub>', unit: 'Ω', value: XL }, { label: 'φ', unit: '°', value: EV.deg(Math.acos(Rr / Z)) }],
        solution: EV.steps([`Z = U/I = <b>${num(Z, 4)} Ω</b>`, `X<sub>L</sub> = √(Z² − R²) = <b>${num(XL, 4)} Ω</b>`, `cos φ = R/Z = ${num(Rr / Z, 3)}, φ = <b>${num(EV.deg(Math.acos(Rr / Z)), 3)}°</b>`]) };
    } }
  ];

  /* ================================================================
     Kapittelet
     ================================================================ */
  function render(main, ch) {
    EV.chapterPage(main, ch, [
      { id: 'parallell', kicker: '9.1', title: 'Parallellkretser', render(s) {
        s.append(
          el('div', { class: 'table-wrap' }, el('table', {}, [el('thead', {}, el('tr', {}, ['', 'Seriekrets', 'Parallellkrets'].map(t => el('th', { text: t })))),
            el('tbody', {}, [['Felles størrelse (referanse)', 'Strømmen I', 'Spenningen U'], ['I fase med referansen', 'U<sub>R</sub>', 'I<sub>R</sub>'], ['Summeres geometrisk', 'Spenningene', 'Strømmene'], ['Trekant', 'Spenningstrekant og impedanstrekant', 'Strømtrekant']].map(r => el('tr', {}, r.map(c => el('td', { html: c })))))]))
        );
        parallelFigure(s);
        s.append(
          el('p', { html: '<b>En ekte spole parallelt med noe annet:</b> del spolestrømmen I<sub>1</sub> i en resistiv del I<sub>R</sub> = I<sub>1</sub>·cos φ<sub>1</sub> og en reaktiv del I<sub>XL</sub> = I<sub>1</sub>·sin φ<sub>1</sub>. Legg sammen alle resistive deler for seg og alle reaktive deler for seg, og bruk Pytagoras: I = √(ΣI<sub>R</sub>² + (I<sub>L</sub> − I<sub>C</sub>)²).' }),
          EV.callout('book', 'Boka s. 153, figur 209', 'R<sub>1</sub> står som 8 Ω, men skal være 6 Ω (figur 210 og regnestykket bruker R<sub>1</sub> = 6 Ω, X<sub>L</sub> = 8 Ω, Z = 10 Ω, cos φ<sub>1</sub> = 0,6). Frekvensen står som 58 Hz, trolig 50 Hz.'),
          EV.callout('note', 'Avrundinger i boka', 's. 152: cos φ = 0,25/0,2915 = 0,858 og φ = 31,0° (boka 0,861 og 30,6°). s. 155: I = √(4,8² + 2,95²) = 5,63 A, mens boka oppgir 5,7 A (målt).')
        );
      } },
      { id: 'filter', kicker: '9.2', title: 'Filtre', render(s) {
        s.append(el('p', { html: 'Fordi X<sub>C</sub> endrer seg med frekvensen, kan en motstand og en kondensator dele spenningen ulikt for ulike frekvenser. Det brukes til å fjerne støy, skille signaler og i måleinstrumenter.' }));
        filterFigure(s);
        s.append(EV.callout('book', 'Boka s. 151', '«Ved ca. 2,5 Hz» skal være ca. 2,5 <b>kHz</b>. Regnet ut: f<sub>g</sub> = 1/(2π·680 Ω·0,1 µF) = 2,34 kHz, og figur 206 har kHz på aksen. Prøv R = 680 Ω og C = 100 nF i figuren.'));
      } },
      { id: 'kompensering', kicker: '9.3', title: 'Fasekompensering', render(s) {
        s.append(
          el('p', { html: 'Motorer og andre induktive laster trenger reaktiv effekt. En kondensator parallelt med lasten kan levere den. Da får nettet bedre cos φ, strømmen går ned, og tapene i kabler og transformatorer blir mindre.' }),
          EV.formula('Q<sub>C</sub> = P·(tan φ<sub>1</sub> − tan φ<sub>2</sub>) &nbsp;&nbsp;&nbsp; C = Q<sub>C</sub> / (2π·f·U²)')
        );
        compFigure(s);
        s.append(
          EV.callout('book', 'Boka s. 157', '«C = 215 µF for full kompensering» stemmer ikke med regnestykket. Full kompensering krever Q<sub>C</sub> = 8,4 kVAr, som gir C = 8400/(2π·50·220²) ≈ <b>552 µF</b>. De 416 µF på s. 158 gjelder kompensering til cos φ = 0,95. Og i figur 221 skal «tan φ<sub>1</sub> = (Q<sub>L</sub> − Q<sub>C</sub>)/P» være <b>tan φ<sub>2</sub></b>.'),
          EV.callout('trap', 'Ikke overkompenser', 'Kompenseres det for mye, blir anlegget kapasitivt. Strømmen øker igjen, og spenningen kan stige. Vanlig mål er cos φ ≈ 0,95 induktiv.'),
          EV.callout('safety', 'Kondensatorbatterier', 'Kompenseringskondensatorer har utladingsmotstander, men kan likevel holde farlig spenning en stund etter frakobling. Mål før du tar på.')
        );
      } },
      { id: 'resonans', kicker: '9.4', title: 'Resonans', render(s) {
        s.append(EV.formula('f<sub>0</sub> = 1 / (2π·√(L·C))', 'Der er X<sub>L</sub> = X<sub>C</sub>'));
        resFigure(s);
        s.append(
          el('ul', {}, [
            el('li', { html: '<b>Serieresonans:</b> Z = R er lavest, I er størst. U<sub>L</sub> og U<sub>C</sub> er like store, motsatt rettet, og kan være mange ganger større enn U.' }),
            el('li', { html: '<b>Parallellresonans:</b> Z er høyest, og tilført strøm er minst. Det går en stor strøm som pendler mellom L og C.' })
          ]),
          EV.callout('book', 'Boka s. 161', 'Z = √(R² + (X<sub>C</sub> − X<sub>C</sub>)²) skal være Z = √(R² + (X<sub>L</sub> − X<sub>C</sub>)²).'),
          EV.callout('note', 'Resonans i praksis', 'Kompenseringsanlegg kan komme i resonans med nettets induktans ved en overharmonisk frekvens. Derfor brukes ofte reaktorer (spoler) i serie med kondensatorene i anlegg med mange frekvensomformere. Se kapittel 12.')
        );
      } },
      { id: 'labb', kicker: 'Labb', title: 'Fasekompenser motoren', kind: 'lab', render: labSection },
      { id: 'fallgruver', kicker: 'Fallgruver', title: 'Dette går ofte galt', render(s) {
        s.appendChild(EV.traps([
          ['Greinstrømmer summeres geometrisk', 'I = √(I<sub>R</sub>² + (I<sub>L</sub> − I<sub>C</sub>)²), ikke I<sub>R</sub> + I<sub>L</sub> + I<sub>C</sub>.'],
          ['Riktig referanse', 'Serie: strømmen er referanse. Parallell: spenningen er referanse.'],
          ['U² i kompenseringsformelen', 'C = Q<sub>C</sub>/(2π·f·U²). Husk kvadratet, og bruk spenningen over kondensatoren.'],
          ['tan, ikke cos', 'Q<sub>C</sub> = P·(tan φ<sub>1</sub> − tan φ<sub>2</sub>). Finn vinklene fra cos φ først.'],
          ['f<sub>g</sub> og f<sub>0</sub>', 'f<sub>g</sub> er grensefrekvensen i et RC-filter (U<sub>ut</sub> = 0,707·U<sub>inn</sub>). f<sub>0</sub> er resonansfrekvensen der X<sub>L</sub> = X<sub>C</sub>.'],
          ['Lavpass og høypass', 'Lavpass: C etter R, utgang over C. Høypass: R etter C, utgang over R.']
        ]));
      } },
      { id: 'oppgaver', kicker: 'Øving', title: 'Regneoppgaver', render(s) {
        const q = el('div'); s.appendChild(q);
        new EV.Quiz(q, { key: 'kap9', generators: GEN });
      } },
      { id: 'formler', kicker: 'Oppsummering', title: 'Formler i kapittel 9', render(s) {
        s.append(EV.formulaTable([
          ['Greinstrømmer', 'I<sub>R</sub> = U/R, I<sub>L</sub> = U/X<sub>L</sub>, I<sub>C</sub> = U/X<sub>C</sub>', 'A'],
          ['Hovedstrøm', 'I = √(ΣI<sub>R</sub>² + (I<sub>L</sub> − I<sub>C</sub>)²)', 'A'],
          ['Spolestrøm i deler', 'I<sub>R</sub> = I<sub>1</sub>·cos φ<sub>1</sub>, I<sub>XL</sub> = I<sub>1</sub>·sin φ<sub>1</sub>', 'A'],
          ['Effektfaktor fra måling', 'cos φ = P/(U·I)', '–'],
          ['Grensefrekvens RC', 'f<sub>g</sub> = 1/(2π·R·C)', 'Hz'],
          ['Kompensering', 'Q<sub>C</sub> = P·(tan φ<sub>1</sub> − tan φ<sub>2</sub>)', 'VAr'],
          ['Kondensator', 'C = Q<sub>C</sub>/(2π·f·U²)', 'F'],
          ['Resonansfrekvens', 'f<sub>0</sub> = 1/(2π·√(L·C))', 'Hz'],
          ['Serieresonans', 'Z = R, I = U/R', 'Ω, A']
        ]));
      } }
    ]);
  }

  EV.registerChapter('kap9', {
    generators: GEN,
    lead: 'Når R, L og C kombineres i serie og parallell, får vi filtre, resonans og fasekompensering. Her regner du greinstrømmer, kompenserer en motor og finner resonansfrekvensen.',
    question: 'Hvordan kan en kondensator gjøre strømmen til en motor mindre?',
    render
  });
})(window.EV);
