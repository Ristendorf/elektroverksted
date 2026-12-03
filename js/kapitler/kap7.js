/* Kapittel 7 – Vekselspenning, grunnbegreper */
(function (EV) {
  'use strict';
  const el = EV.el, svg = EV.svg, num = EV.num, si = EV.si, Y = EV.sym, T = Y.text, C = EV.cx;
  const v = t => el('span', { class: 'v', text: t });
  const PI2 = 2 * Math.PI, SQ2 = Math.SQRT2;

  /* ================================================================
     Figur 1: generatoren lager en sinus
     ================================================================ */
  function genFigure(host) {
    const f = EV.figure('Fra roterende spole til sinuskurve', 'En spole som roterer med jevn fart i et magnetfelt, får indusert e = U<sub>m</sub>·sin α. Spenningen er størst når spolesidene skjærer feltlinjene vinkelrett, og null når de går langs dem.');
    let speed = 0.5, Um = 325, alpha = 0, playing = true;
    const s = svg('svg', { viewBox: '0 0 600 240', class: 'fig', role: 'img', 'aria-label': 'Roterende viser og sinuskurve' });
    const dyn = svg('g'); s.appendChild(dyn);
    const outs = { a: v(''), e: v('') };
    const play = el('button', { type: 'button', class: 'btn ghost', onclick: () => { playing = !playing; play.textContent = playing ? 'Pause' : 'Spill av'; } }, 'Pause');
    const aS = EV.slider({ label: 'Vinkel α', min: 0, max: 360, step: 1, value: 0, fmt: x => num(x) + '°', oninput: x => { playing = false; play.textContent = 'Spill av'; alpha = EV.rad(x); draw(); } });
    const ctrls = el('div', { class: 'controls' }, [
      el('div', { class: 'row' }, [play]),
      EV.slider({ label: 'Fart', min: 0.1, max: 2, step: 0.1, value: speed, fmt: x => num(x) + '×', oninput: x => { speed = x; } }).el,
      aS.el,
      el('div', { class: 'stats' }, [EV.stat('Vinkel α', outs.a), EV.stat('e = U<sub>m</sub>·sin α', outs.e, 'hi')])
    ]);
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s]), ctrls]));
    host.appendChild(f);
    function draw() {
      const cx = 110, cy = 120, r = 80, e = Um * Math.sin(alpha);
      EV.clear(dyn);
      dyn.append(svg('circle', { cx, cy, r, fill: 'none', stroke: 'var(--line)', 'stroke-width': 1.5 }),
        T(cx - r - 6, cy + 5, 'N', 'font-weight:800;fill:var(--hot)', 'end'), T(cx + r + 6, cy + 5, 'S', 'font-weight:800;fill:var(--accent)'));
      const px = cx + r * Math.cos(alpha), py = cy - r * Math.sin(alpha);
      dyn.append(Y.arrow(cx, cy, px, py, null, 'var(--hot)'), svg('line', { x1: px, y1: py, x2: 240, y2: py, stroke: 'var(--hot)', 'stroke-dasharray': '3 4', opacity: 0.6 }));
      const x0 = 240, w = 340, fx = a => x0 + a / PI2 * w, fy = u => cy - u / Um * r;
      dyn.append(svg('line', { x1: x0, y1: cy, x2: x0 + w, y2: cy, class: 'axis' }), svg('line', { x1: x0, y1: cy - r - 10, x2: x0, y2: cy + r + 10, class: 'axis' }));
      const pts = [], ptsF = [];
      for (let i = 0; i <= 120; i++) { const a = PI2 * i / 120; pts.push(fx(a).toFixed(1) + ',' + fy(Um * Math.sin(a)).toFixed(1)); if (a <= alpha) ptsF.push(pts[pts.length - 1]); }
      dyn.append(svg('polyline', { points: pts.join(' '), fill: 'none', stroke: 'var(--line)', 'stroke-width': 2 }));
      if (ptsF.length > 1) dyn.append(svg('polyline', { points: ptsF.join(' ') + ' ' + fx(alpha).toFixed(1) + ',' + fy(e).toFixed(1), fill: 'none', stroke: 'var(--hot)', 'stroke-width': 3 }));
      dyn.append(svg('circle', { cx: fx(alpha), cy: fy(e), r: 5, fill: 'var(--hot)' }));
      [90, 180, 270, 360].forEach(d => dyn.append(T(fx(EV.rad(d)), cy + r + 26, d + '°', 'font-size:11px', 'middle')));
      dyn.append(T(x0 + 4, cy - r - 14, 'Uₘ = ' + Um + ' V', 'font-size:12px'));
      outs.a.textContent = num(EV.deg(alpha), 3) + '°'; outs.e.textContent = num(e, 3) + ' V';
    }
    EV.animate(s, dt => { if (!playing) return; alpha = (alpha + dt * speed * 2) % PI2; aS.set(EV.deg(alpha), true); draw(); });
    draw();
  }

  /* ================================================================
     Figur 2: størrelsene på en sinus
     ================================================================ */
  function sineFigure(host) {
    const f = EV.figure('Toppverdi, effektivverdi og momentanverdi', 'Instrumentet viser <b>effektivverdien</b> U. Toppverdien er √2 ganger større. Flytt tidsmarkøren og se momentanverdien u = U<sub>m</sub>·sin(ωt).');
    let U = 230, fr = 50, tms = 2;
    const s = svg('svg', { viewBox: '0 0 600 260', class: 'fig', role: 'img', 'aria-label': 'Sinuskurve med toppverdi, effektivverdi og tidsmarkør' });
    const g = svg('g'); s.appendChild(g);
    const outs = { Um: v(''), Upp: v(''), T: v(''), w: v(''), u: v('') };
    const tS = EV.slider({ label: 'Tid t', min: 0, max: 20, step: 0.1, value: tms, fmt: x => num(x, 3) + ' ms', oninput: x => { tms = x; draw(); } });
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'Effektivverdi U', min: 1, max: 400, step: 1, value: U, unit: 'V', oninput: x => { U = x; draw(); } }).el,
      EV.slider({ label: 'Frekvens f', min: 10, max: 200, step: 1, value: fr, unit: 'Hz', oninput: x => { fr = x; draw(); } }).el,
      tS.el,
      el('div', { class: 'stats' }, [EV.stat('Toppverdi U<sub>m</sub> = √2·U', outs.Um), EV.stat('Topp-til-topp U<sub>pp</sub>', outs.Upp), EV.stat('Periodetid T = 1/f', outs.T), EV.stat('ω = 2π·f', outs.w), EV.stat('u ved markøren', outs.u, 'hi')])
    ]);
    const calc = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const Um = SQ2 * U, Tp = 1 / fr, w = PI2 * fr, t = tms / 1000, u = Um * Math.sin(w * t), win = 0.04;
      outs.Um.textContent = si(Um, 'V'); outs.Upp.textContent = si(2 * Um, 'V'); outs.T.textContent = si(Tp, 's'); outs.w.textContent = num(w, 4) + ' rad/s'; outs.u.textContent = si(u, 'V');
      EV.clear(g);
      const ymax = SQ2 * 400 * 1.05;
      const { fx, fy } = EV.plot(g, { x0: 50, y0: 240, w: 530, h: 220, xs: [0, win], ys: [-ymax, ymax], xl: 't', curves: [{ fn: x => Um * Math.sin(w * x), n: 400 }] });
      g.append(
        svg('line', { x1: fx(0), y1: fy(Um), x2: fx(win), y2: fy(Um), stroke: 'var(--hot)', 'stroke-dasharray': '4 4' }), T(fx(win), fy(Um) - 4, 'Uₘ = ' + num(Um, 3) + ' V', 'font-size:12px;fill:var(--hot)', 'end'),
        svg('line', { x1: fx(0), y1: fy(U), x2: fx(win), y2: fy(U), stroke: 'var(--good)', 'stroke-dasharray': '6 4' }), T(fx(win), fy(U) + 14, 'U = ' + num(U) + ' V (effektivverdi)', 'font-size:12px;fill:var(--good)', 'end'),
        svg('line', { x1: fx(t), y1: fy(-ymax), x2: fx(t), y2: fy(ymax), stroke: 'var(--muted)', 'stroke-width': 1.5 }), svg('circle', { cx: fx(t), cy: fy(u), r: 5, fill: 'var(--hot)' })
      );
      if (Tp <= win) g.append(svg('line', { x1: fx(0), y1: fy(-Um) + 14, x2: fx(Tp), y2: fy(-Um) + 14, stroke: 'var(--accent)', 'stroke-width': 2 }), T(fx(Tp / 2), fy(-Um) + 28, 'T = ' + si(Tp, 's'), 'font-size:12px;fill:var(--accent)', 'middle'));
      [0, 10, 20, 30, 40].forEach(ms => g.appendChild(T(fx(ms / 1000), 256, ms + ' ms', 'font-size:10px', 'middle')));
      calc.innerHTML = `u = U<sub>m</sub>·sin(ω·t) = ${num(Um, 4)}·sin(${num(w, 4)}·${num(t, 4)}) = ${num(Um, 4)}·sin(${num(w * t, 4)} rad) = <b>${si(u, 'V')}</b>. Kalkulatoren må stå på <b>RAD</b>.`;
    }
    draw();
  }

  /* ================================================================
     Figur 3: kurveformer og True RMS
     ================================================================ */
  function waveFigure(host) {
    const f = EV.figure('Kurveform, effektivverdi og True RMS', 'Effektivverdien er den likespenningen som gir samme varme i en motstand. For sinus er U = U<sub>m</sub>/√2, men ikke for andre kurveformer. Et vanlig instrument måler middelverdien og ganger med 1,11. Det stemmer bare for sinus.');
    const SH = { sinus: x => Math.sin(x), firkant: x => Math.sin(x) >= 0 ? 1 : -1, trekant: x => { const p = ((x / PI2) % 1 + 1) % 1; return p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4; },
      puls: x => { const s0 = Math.sin(x); return Math.sign(s0) * Math.pow(Math.abs(s0), 9); } };
    let shape = 'sinus', Um = 100;
    const s = svg('svg', { viewBox: '0 0 600 220', class: 'fig', role: 'img', 'aria-label': 'Kurveform' });
    const g = svg('g'); s.appendChild(g);
    const outs = { rms: v(''), mid: v(''), ff: v(''), cf: v(''), avg: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented([{ value: 'sinus', label: 'Sinus' }, { value: 'firkant', label: 'Firkant' }, { value: 'trekant', label: 'Trekant' }, { value: 'puls', label: 'Pulsstrøm' }], shape, x => { shape = x; draw(); }),
      EV.slider({ label: 'Toppverdi', min: 1, max: 400, step: 1, value: Um, unit: 'V', oninput: x => { Um = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('Effektivverdi (True RMS)', outs.rms, 'hi'), EV.stat('Middelverdi (halv periode)', outs.mid), EV.stat('Formfaktor RMS/middel', outs.ff), EV.stat('Toppfaktor topp/RMS', outs.cf), EV.stat('Vanlig instrument viser', outs.avg)])
    ]);
    const note = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, note]), ctrls]));
    host.appendChild(f);
    function draw() {
      const fn = SH[shape], N = 4000;
      let sq = 0, ab = 0;
      for (let i = 0; i < N; i++) { const y = Um * fn(PI2 * (i + 0.5) / N); sq += y * y; ab += Math.abs(y); }
      const rms = Math.sqrt(sq / N), mid = ab / N, shown = 1.11 * mid;
      outs.rms.textContent = si(rms, 'V'); outs.mid.textContent = si(mid, 'V'); outs.ff.textContent = num(rms / mid, 3); outs.cf.textContent = num(Um / rms, 3); outs.avg.textContent = si(shown, 'V');
      EV.clear(g);
      const { fx, fy } = EV.plot(g, { x0: 40, y0: 205, w: 540, h: 190, xs: [0, 2 * PI2], ys: [-420, 420], curves: [{ fn: x => Um * fn(x), n: 600 }] });
      g.append(svg('line', { x1: fx(0), y1: fy(rms), x2: fx(2 * PI2), y2: fy(rms), stroke: 'var(--good)', 'stroke-dasharray': '6 4' }), T(fx(2 * PI2), fy(rms) - 5, 'RMS', 'font-size:12px;fill:var(--good)', 'end'));
      const err = (shown - rms) / rms * 100;
      note.innerHTML = Math.abs(err) < 0.5 ? 'For sinus viser både vanlig instrument og True RMS riktig.' : `Det vanlige instrumentet viser <b>${num(err, 3)} %</b> feil. Ved forvrengt kurveform (frekvensomformere, LED-drivere, PC-er) må du bruke et <b>True RMS</b>-instrument.`;
    }
    draw();
  }

  /* ================================================================
     Figur 4: faseforskyvning
     ================================================================ */
  function phaseFigure(host) {
    const f = EV.figure('Faseforskyvning', 'Spenning og strøm trenger ikke å ha toppene sine samtidig. Forskyvningen måles som en <b>vinkel</b> φ. Ved 50 Hz er en hel periode 20 ms = 360°.');
    let phi = 45;
    const s = svg('svg', { viewBox: '0 0 600 240', class: 'fig', role: 'img', 'aria-label': 'Spenning og strøm med faseforskyvning, og viserdiagram' });
    const g = svg('g'); s.appendChild(g);
    const outs = { dt: v(''), kind: v('') };
    const pS = EV.slider({ label: 'φ (strømmen etter spenningen)', min: -90, max: 90, step: 1, value: phi, fmt: x => num(x) + '°', oninput: x => { phi = x; draw(); } });
    const ctrls = el('div', { class: 'controls' }, [
      pS.el,
      el('div', { class: 'row' }, [['Motstand', 0], ['Ren spole', 90], ['Ren kondensator', -90], ['Motor', 37]].map(([n, p]) => el('button', { type: 'button', class: 'btn ghost', onclick: () => pS.set(p) }, n))),
      el('div', { class: 'stats' }, [EV.stat('Tidsforskyvning Δt = φ/360°·T', outs.dt, 'hi'), EV.stat('Lasten er', outs.kind)])
    ]);
    const note = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, note]), ctrls]));
    host.appendChild(f);
    function draw() {
      const p = EV.rad(phi), Tp = 0.02;
      outs.dt.textContent = num(Math.abs(phi) / 360 * 20, 3) + ' ms';
      outs.kind.textContent = phi > 0.5 ? 'induktiv (I etter U)' : phi < -0.5 ? 'kapasitiv (I foran U)' : 'resistiv (i fase)';
      EV.clear(g);
      const { fx, fy } = EV.plot(g, { x0: 30, y0: 220, w: 360, h: 200, xs: [0, 0.03], ys: [-1.2, 1.2], curves: [{ fn: t => Math.sin(PI2 * 50 * t), color: 'var(--hot)' }, { fn: t => 0.7 * Math.sin(PI2 * 50 * t - p), color: 'var(--accent)' }] });
      g.append(T(40, 22, 'u', 'font-weight:700;fill:var(--hot)'), T(56, 22, 'i', 'font-weight:700;fill:var(--accent)'));
      if (Math.abs(phi) > 2) {
        const t1 = 0.005, t2 = 0.005 + phi / 360 * Tp;
        g.append(svg('line', { x1: fx(t1), y1: fy(1.12), x2: fx(t2), y2: fy(1.12), stroke: 'var(--good)', 'stroke-width': 3 }), T((fx(t1) + fx(t2)) / 2, fy(1.12) - 6, 'Δt', 'font-size:12px;fill:var(--good)', 'middle'));
      }
      // Viserdiagram
      const cx = 490, cy = 120;
      g.append(svg('circle', { cx, cy, r: 3, fill: 'var(--ink)' }), T(cx, 30, 'Viserdiagram', 'font-size:12px;font-weight:600', 'middle'));
      EV.phasors(g, cx, cy, [{ re: 1, im: 0, color: 'var(--hot)', label: 'U' }, { re: 0.7 * Math.cos(-p), im: 0.7 * Math.sin(-p), color: 'var(--accent)', label: 'I' }], 90);
      if (Math.abs(phi) > 2) g.append(svg('path', { d: `M${cx + 40},${cy} A40,40 0 0 ${phi > 0 ? 1 : 0} ${cx + 40 * Math.cos(p)},${cy + 40 * Math.sin(p)}`, fill: 'none', stroke: 'var(--good)', 'stroke-width': 2 }), T(cx + 46, cy + (phi > 0 ? 22 : -14), 'φ', 'font-weight:700;fill:var(--good)'));
      note.innerHTML = `φ = 360°·Δt/T = 360°·${num(Math.abs(phi) / 360 * 20, 3)}/20 = <b>${num(Math.abs(phi))}°</b>. Viserne roterer mot klokka, så den som ligger foran i dreieretningen, kommer først.`;
    }
    draw();
  }

  /* ================================================================
     Figur 5: reaktans mot frekvens
     ================================================================ */
  function reactFigure(host) {
    const f = EV.figure('Reaktans: spole og kondensator mot frekvens', 'En spole hindrer vekselstrøm mer jo høyere frekvensen er. En kondensator hindrer mindre jo høyere frekvensen er. På likestrøm (f = 0) er spolen en kortslutning og kondensatoren et brudd.');
    let L = 100, Cu = 10, fr = 50;
    const s = svg('svg', { viewBox: '0 0 600 250', class: 'fig', role: 'img', 'aria-label': 'Graf over XL og XC mot frekvens' });
    const g = svg('g'); s.appendChild(g);
    const outs = { XL: v(''), XC: v(''), f0: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'Induktans L', min: 1, max: 1000, log: true, value: L, fmt: x => si(x / 1000, 'H'), oninput: x => { L = x; draw(); } }).el,
      EV.slider({ label: 'Kapasitans C', min: 0.1, max: 1000, log: true, value: Cu, fmt: x => si(x * 1e-6, 'F'), oninput: x => { Cu = x; draw(); } }).el,
      EV.slider({ label: 'Frekvens f', min: 1, max: 1000, log: true, value: fr, unit: 'Hz', oninput: x => { fr = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('X<sub>L</sub> = 2π·f·L', outs.XL, 'hi'), EV.stat('X<sub>C</sub> = 1/(2π·f·C)', outs.XC, 'hi'), EV.stat('Der de er like (kapittel 9)', outs.f0)])
    ]);
    const calc = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const Lh = L / 1000, Cf = Cu * 1e-6, XL = PI2 * fr * Lh, XC = 1 / (PI2 * fr * Cf), f0 = 1 / (PI2 * Math.sqrt(Lh * Cf));
      outs.XL.textContent = si(XL, 'Ω'); outs.XC.textContent = si(XC, 'Ω'); outs.f0.textContent = si(f0, 'Hz');
      EV.clear(g);
      const ymax = Math.max(50, Math.min(5000, Math.max(XL, XC) * 1.6));
      const { fx, fy } = EV.plot(g, { x0: 50, y0: 220, w: 520, h: 190, xs: [1, 1000], ys: [0, ymax], logx: true, xl: 'f (Hz, log)', yl: 'X (Ω)', curves: [{ fn: x => PI2 * x * Lh, color: 'var(--hot)' }, { fn: x => 1 / (PI2 * x * Cf), color: 'var(--accent)' }] });
      [1, 10, 100, 1000].forEach(x => g.appendChild(T(fx(x), 236, si(x, 'Hz'), 'font-size:11px', 'middle')));
      g.append(svg('line', { x1: fx(fr), y1: fy(0), x2: fx(fr), y2: fy(ymax), stroke: 'var(--muted)', 'stroke-dasharray': '3 4' }),
        svg('circle', { cx: fx(fr), cy: fy(Math.min(XL, ymax)), r: 5, fill: 'var(--hot)' }), svg('circle', { cx: fx(fr), cy: fy(Math.min(XC, ymax)), r: 5, fill: 'var(--accent)' }),
        T(560, 40, 'X_L (spole)', 'font-size:12px;fill:var(--hot);font-weight:600', 'end'), T(120, 40, 'X_C (kondensator)', 'font-size:12px;fill:var(--accent);font-weight:600'));
      calc.innerHTML = EV.steps([`X<sub>L</sub> = 2π·${num(fr, 3)}·${num(Lh, 3)} = <b>${si(XL, 'Ω')}</b>`, `X<sub>C</sub> = 1/(2π·${num(fr, 3)}·${num(Cf, 3)}) = <b>${si(XC, 'Ω')}</b>`]);
    }
    draw();
  }

  /* ================================================================
     Figur 6: seriekrets RL, RC og RLC
     ================================================================ */
  function seriesFigure(host) {
    const f = EV.figure('Seriekrets på vekselspenning', 'I en seriekrets er strømmen felles. Spenningene over R, L og C er faseforskjøvet og må legges sammen <b>geometrisk</b>. Derfor blir summen av delspenningene større enn U.');
    let mode = 'RL', U = 230, fr = 50, R = 30, L = 127, Cu = 80;
    const s = svg('svg', { viewBox: '0 0 600 280', class: 'fig', role: 'img', 'aria-label': 'Seriekrets og viserdiagram' });
    const g = svg('g'); s.appendChild(g);
    const outs = { Z: v(''), I: v(''), phi: v(''), UR: v(''), UL: v(''), UC: v(''), zc: v('') };
    const lS = EV.slider({ label: 'Induktans L', min: 1, max: 1000, log: true, value: L, fmt: x => si(x / 1000, 'H'), oninput: x => { L = x; draw(); } });
    const cS = EV.slider({ label: 'Kapasitans C', min: 1, max: 1000, log: true, value: Cu, fmt: x => si(x * 1e-6, 'F'), oninput: x => { Cu = x; draw(); } });
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented([{ value: 'RL', label: 'R + L' }, { value: 'RC', label: 'R + C' }, { value: 'RLC', label: 'R + L + C' }], mode, x => { mode = x; draw(); }),
      EV.slider({ label: 'Spenning U', min: 10, max: 400, step: 1, value: U, unit: 'V', oninput: x => { U = x; draw(); } }).el,
      EV.slider({ label: 'Frekvens f', min: 10, max: 500, step: 1, value: fr, unit: 'Hz', oninput: x => { fr = x; draw(); } }).el,
      EV.slider({ label: 'Resistans R', min: 1, max: 500, log: true, value: R, unit: 'Ω', oninput: x => { R = x; draw(); } }).el,
      lS.el, cS.el,
      el('div', { class: 'stats' }, [EV.stat('Impedans Z', outs.Z, 'hi'), EV.stat('Strøm I = U/Z', outs.I), EV.stat('φ og cos φ', outs.phi), EV.stat('U<sub>R</sub> = I·R', outs.UR), EV.stat('U<sub>L</sub> = I·X<sub>L</sub>', outs.UL), EV.stat('U<sub>C</sub> = I·X<sub>C</sub>', outs.UC), EV.stat('Kompleks form', outs.zc)])
    ]);
    const calc = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const hasL = mode !== 'RC', hasC = mode !== 'RL';
      lS.el.style.display = hasL ? '' : 'none'; cS.el.style.display = hasC ? '' : 'none';
      outs.UL.parentNode.style.display = hasL ? '' : 'none'; outs.UC.parentNode.style.display = hasC ? '' : 'none';
      const XL = hasL ? PI2 * fr * L / 1000 : 0, XC = hasC ? 1 / (PI2 * fr * Cu * 1e-6) : 0, X = XL - XC;
      const Z = Math.hypot(R, X), I = U / Z, phi = Math.atan2(X, R), UR = I * R, UL = I * XL, UC = I * XC;
      outs.Z.textContent = si(Z, 'Ω'); outs.I.textContent = si(I, 'A'); outs.phi.textContent = num(EV.deg(phi), 3) + '°, ' + num(Math.cos(phi), 3);
      outs.UR.textContent = si(UR, 'V'); outs.UL.textContent = si(UL, 'V'); outs.UC.textContent = si(UC, 'V');
      outs.zc.textContent = `${num(R, 3)} ${X >= 0 ? '+' : '−'} j${num(Math.abs(X), 3)} Ω`;
      EV.clear(g);
      // Skjema
      const comps = ['R'].concat(hasL ? ['L'] : [], hasC ? ['C'] : []);
      g.append(Y.acSource(40, 130, null), T(64, 128, num(U) + ' V', 'font-size:12px'), T(64, 144, num(fr) + ' Hz', 'font-size:12px'), Y.wire([[40, 114], [40, 50], [70, 50]]), Y.wire([[40, 146], [40, 220], [260, 220], [260, 50]]));
      let x = 70;
      const step = 190 / comps.length;
      comps.forEach(c => {
        const cxp = x + step / 2;
        g.append(Y.wire([[x, 50], [cxp - 26, 50]]), Y.wire([[cxp + 26, 50], [x + step, 50]]));
        if (c === 'R') g.append(Y.resistor(cxp, 50, true, 'R', null)); else if (c === 'L') g.append(Y.coil(cxp, 50, true, 'L', null)); else g.append(Y.wire([[cxp - 26, 50], [cxp - 5, 50]]), Y.wire([[cxp + 5, 50], [cxp + 26, 50]]), Y.capacitor(cxp, 50, true, 'C', null));
        x += step;
      });
      g.append(Y.wire([[x, 50], [260, 50]]), Y.arrow(110, 232, 170, 232, 'I = ' + si(I, 'A')));
      // Viserdiagram for spenninger: I langs x-aksen
      const ox = 330, oy = 160, k = 110 / Math.max(U, UR, UL, UC);
      g.append(T(450, 20, 'Spenningsviserne (I er referanse)', 'font-size:12px;font-weight:600', 'middle'), svg('line', { x1: ox, y1: oy, x2: 590, y2: oy, class: 'axis' }));
      const vecs = [{ re: UR, im: 0, color: 'var(--ink-2)', label: 'U_R', ly: 18 }];
      if (hasL) vecs.push({ re: 0, im: UL, color: 'var(--hot)', label: 'U_L', x0: ox + UR * k, y0: oy });
      if (hasC) vecs.push({ re: 0, im: -UC, color: 'var(--accent)', label: 'U_C', x0: ox + UR * k, y0: oy - UL * k, lx: 6, ly: 14 });
      vecs.push({ re: UR, im: UL - UC, color: 'var(--good)', label: 'U', lx: -22 });
      EV.phasors(g, ox, oy, vecs, k);
      calc.innerHTML = EV.steps([
        (hasL ? `X<sub>L</sub> = 2π·f·L = ${si(XL, 'Ω')}` : '') + (hasL && hasC ? ', ' : '') + (hasC ? `X<sub>C</sub> = 1/(2π·f·C) = ${si(XC, 'Ω')}` : ''),
        mode === 'RLC' ? `Z = √(R² + (X<sub>L</sub> − X<sub>C</sub>)²) = √(${num(R, 3)}² + ${num(X, 4)}²) = <b>${si(Z, 'Ω')}</b>` : `Z = √(R² + X²) = √(${num(R, 3)}² + ${num(Math.abs(X), 4)}²) = <b>${si(Z, 'Ω')}</b>`,
        `I = U/Z = <b>${si(I, 'A')}</b>, cos φ = R/Z = <b>${num(R / Z, 3)}</b>`,
        `Kontroll: U = √(U<sub>R</sub>² + (U<sub>L</sub> − U<sub>C</sub>)²) = ${num(Math.hypot(UR, UL - UC), 4)} V. Vanlig sum ville gitt ${num(UR + UL + UC, 4)} V, som er feil.`
      ]);
    }
    draw();
  }

  /* ================================================================
     Labb: oscilloskopet
     ================================================================ */
  function labSection(host) {
    const VD = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200], TD = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50];
    let sig, vi = 9, ti = 6, pos = 0, answers = { pp: null, f: null, U: null };
    const newSig = () => { sig = { Um: EV.rnd.pick([1.2, 3.5, 8, 17, 24, 56, 120, 325]) * EV.rnd.pick([0.8, 1, 1.25]), f: EV.rnd.pick([50, 60, 120, 250, 400, 1000, 2500]) }; answers = { pp: null, f: null, U: null }; [ppI, fI, uI].forEach(i => { i.value = ''; i.classList.remove('ok', 'invalid'); }); };
    host.appendChild(el('p', { html: 'Et ukjent signal er koblet til oscilloskopet. Still inn VOLT/DIV og TIME/DIV slik at du ser kurven godt. Tell rutene, og regn ut topp-til-topp-verdi, frekvens og effektivverdi. Skjermen har 10 ruter bortover og 8 ruter oppover.' }));
    const f = EV.figure('Oscilloskop', null);
    const W = 500, H = 400, gx = 50, gy = 50;
    const s = svg('svg', { viewBox: `0 0 ${W + 100} ${H + 100}`, class: 'fig scope', role: 'img', 'aria-label': 'Oscilloskopskjerm' });
    const g = svg('g'); s.appendChild(g);
    const vLbl = el('span', { class: 'lcd' }), tLbl = el('span', { class: 'lcd' });
    const knob = (lbl, dec, inc, out) => el('div', { class: 'field' }, [el('span', { text: lbl }), el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn ghost', onclick: dec, 'aria-label': lbl + ' ned' }, '−'), out, el('button', { type: 'button', class: 'btn ghost', onclick: inc, 'aria-label': lbl + ' opp' }, '+')])]);
    const inp = (ph) => el('input', { type: 'text', placeholder: ph, style: 'width:8em' });
    const ppI = inp('U_pp i V'), fI = inp('f i Hz'), uI = inp('U i V');
    const check = () => {
      const t = (i, val, key) => { const x = EV.parseNum(i.value); answers[key] = isFinite(x) ? x : null; i.classList.toggle('ok', isFinite(x) && Math.abs(x - val) / val < 0.04); i.classList.toggle('invalid', i.value !== '' && !(isFinite(x) && Math.abs(x - val) / val < 0.04)); };
      t(ppI, 2 * sig.Um, 'pp'); t(fI, sig.f, 'f'); t(uI, sig.Um / SQ2, 'U'); update();
    };
    [ppI, fI, uI].forEach(i => i.addEventListener('change', check));
    const ctrls = el('div', { class: 'controls' }, [
      knob('VOLT/DIV', () => { vi = Math.max(0, vi - 1); update(); }, () => { vi = Math.min(VD.length - 1, vi + 1); update(); }, vLbl),
      knob('TIME/DIV', () => { ti = Math.max(0, ti - 1); update(); }, () => { ti = Math.min(TD.length - 1, ti + 1); update(); }, tLbl),
      EV.slider({ label: 'Vertikal posisjon', min: -4, max: 4, step: 0.1, value: 0, fmt: x => num(x, 2) + ' ruter', oninput: x => { pos = x; update(); } }).el,
      el('label', { class: 'field' }, [el('span', { html: 'Topp-til-topp U<sub>pp</sub>' }), ppI]),
      el('label', { class: 'field' }, [el('span', { text: 'Frekvens f' }), fI]),
      el('label', { class: 'field' }, [el('span', { text: 'Effektivverdi U' }), uI]),
      el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn', onclick: check }, 'Sjekk svarene'), el('button', { type: 'button', class: 'btn ghost', onclick: () => { newSig(); update(); } }, 'Nytt signal')])
    ]);
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s]), ctrls]));
    host.appendChild(f);
    const tasks = EV.taskList([
      { text: 'Still VOLT/DIV slik at kurven fyller mellom 4 og 8 ruter i høyden, uten å gå utenfor skjermen.', hint: 'Topp-til-topp i ruter = U<sub>pp</sub>/(VOLT/DIV). Juster til det blir mellom 4 og 8.', check: st => st.divs >= 4 && st.divs <= 8 },
      { text: 'Still TIME/DIV slik at du ser mellom 1 og 4 hele perioder.', hint: 'Antall perioder på skjermen = 10·TIME/DIV/T.', check: st => st.periods >= 1 && st.periods <= 4 },
      { text: 'Les av og skriv inn <b>topp-til-topp-spenningen</b>.', hint: 'U<sub>pp</sub> = antall ruter fra bunn til topp × VOLT/DIV.', check: st => st.ok.pp },
      { text: 'Finn <b>frekvensen</b>.', hint: 'Tell rutene for én periode. T = ruter × TIME/DIV, og f = 1/T.', check: st => st.ok.f },
      { text: 'Regn ut <b>effektivverdien</b> U.', hint: 'U = U<sub>pp</sub>/(2·√2).', check: st => st.ok.U }
    ], 'Oppgaver i labben');
    host.appendChild(tasks.el);
    function update() {
      const vd = VD[vi], td = TD[ti] / 1000;
      vLbl.textContent = si(vd, 'V'); tLbl.textContent = si(td, 's');
      EV.clear(g);
      g.appendChild(svg('rect', { x: gx, y: gy, width: W, height: H, fill: '#0b1410', rx: 6 }));
      for (let i = 0; i <= 10; i++) g.appendChild(svg('line', { x1: gx + i * W / 10, y1: gy, x2: gx + i * W / 10, y2: gy + H, stroke: '#244a34', 'stroke-width': i === 5 ? 1.5 : 1 }));
      for (let j = 0; j <= 8; j++) g.appendChild(svg('line', { x1: gx, y1: gy + j * H / 8, x2: gx + W, y2: gy + j * H / 8, stroke: '#244a34', 'stroke-width': j === 4 ? 1.5 : 1 }));
      for (let i = 0; i <= 50; i++) { g.appendChild(svg('line', { x1: gx + i * W / 50, y1: gy + H / 2 - 4, x2: gx + i * W / 50, y2: gy + H / 2 + 4, stroke: '#2f6b48' })); }
      for (let j = 0; j <= 40; j++) { g.appendChild(svg('line', { x1: gx + W / 2 - 4, y1: gy + j * H / 40, x2: gx + W / 2 + 4, y2: gy + j * H / 40, stroke: '#2f6b48' })); }
      const pts = [];
      for (let i = 0; i <= 1000; i++) {
        const t = i / 1000 * 10 * td, u = sig.Um * Math.sin(PI2 * sig.f * t);
        const y = gy + H / 2 - (u / vd + pos) * H / 8;
        pts.push((gx + i / 1000 * W).toFixed(1) + ',' + EV.clamp(y, gy - 2, gy + H + 2).toFixed(1));
      }
      g.appendChild(svg('polyline', { points: pts.join(' '), fill: 'none', stroke: '#7dfca0', 'stroke-width': 2.2 }));
      g.append(T(gx, gy + H + 26, 'CH1 ' + si(vd, 'V') + '/div', 'font-size:14px;fill:var(--ink-2)'), T(gx + W, gy + H + 26, si(td, 's') + '/div', 'font-size:14px;fill:var(--ink-2)', 'end'));
      const divs = 2 * sig.Um / vd, periods = 10 * td * sig.f;
      const ok = { pp: answers.pp != null && Math.abs(answers.pp - 2 * sig.Um) / (2 * sig.Um) < 0.04, f: answers.f != null && Math.abs(answers.f - sig.f) / sig.f < 0.04, U: answers.U != null && Math.abs(answers.U - sig.Um / SQ2) / (sig.Um / SQ2) < 0.04 };
      tasks.update({ divs, periods, ok });
    }
    newSig(); update();
  }

  /* ================================================================
     Oppgaver
     ================================================================ */
  const R = EV.rnd;
  const GEN = [
    { id: 'topp', title: 'Toppverdi og effektivverdi', gen() {
      const U = R.pick([12, 24, 42, 110, 230, 400, 690]);
      return { q: `Et voltmeter viser <b>${U} V</b> sinusspenning. Hva er toppverdien og topp-til-topp-verdien?`,
        ask: [{ label: 'U<sub>m</sub>', unit: 'V', value: SQ2 * U }, { label: 'U<sub>pp</sub>', unit: 'V', value: 2 * SQ2 * U }],
        solution: EV.steps([`U<sub>m</sub> = √2·U = 1,414·${U} = <b>${num(SQ2 * U, 4)} V</b>`, `U<sub>pp</sub> = 2·U<sub>m</sub> = <b>${num(2 * SQ2 * U, 4)} V</b>`]) };
    } },
    { id: 'pp', title: 'Fra oscilloskop til effektivverdi', gen() {
      const div = R.pick([4, 5, 6, 7]) + R.pick([0, 0.4, 0.6]), vd = R.pick([0.5, 1, 2, 5, 10, 50]);
      const Upp = div * vd;
      return { q: `På oscilloskopet er kurven <b>${num(div)} ruter</b> fra bunn til topp, og VOLT/DIV står på <b>${si(vd, 'V')}</b>. Hva er topp-til-topp-verdien og effektivverdien?`,
        ask: [{ label: 'U<sub>pp</sub>', unit: 'V', value: Upp }, { label: 'U', unit: 'V', value: Upp / (2 * SQ2) }],
        solution: EV.steps([`U<sub>pp</sub> = ${num(div)}·${num(vd)} = <b>${num(Upp, 4)} V</b>`, `U = U<sub>pp</sub>/(2·√2) = <b>${num(Upp / (2 * SQ2), 4)} V</b>`]) };
    } },
    { id: 'periode', title: 'Periodetid og frekvens', gen() {
      const div = R.pick([2, 2.5, 4, 5, 8]), td = R.pick([0.1, 0.2, 0.5, 1, 2, 5]);
      const Tp = div * td / 1000;
      return { q: `Én periode er <b>${num(div)} ruter</b> lang, og TIME/DIV står på <b>${num(td)} ms</b>. Finn periodetid, frekvens og vinkelfrekvens.`,
        ask: [{ label: 'T', unit: 's', value: Tp }, { label: 'f', unit: 'Hz', value: 1 / Tp }, { label: 'ω', unit: 'rad/s', value: PI2 / Tp }],
        solution: EV.steps([`T = ${num(div)}·${num(td)} ms = <b>${si(Tp, 's')}</b>`, `f = 1/T = <b>${si(1 / Tp, 'Hz')}</b>`, `ω = 2π·f = <b>${num(PI2 / Tp, 4)} rad/s</b>`]) };
    } },
    { id: 'polpar', title: 'Frekvens fra generatoren', gen() {
      const p = R.pick([1, 2, 3, 4, 6]), fr = R.pick([50, 60]);
      const n = 60 * fr / p;
      return { q: `En generator har <b>${2 * p} poler</b> (${p} polpar) og skal gi <b>${fr} Hz</b>. Hvilket turtall må den ha? Hvilken frekvens får du hvis turtallet faller med 2 %?`,
        ask: [{ label: 'n', unit: 'o/min', value: n }, { label: 'f ved −2 %', unit: 'Hz', value: fr * 0.98 }],
        solution: EV.steps([`f = p·n/60 med p = antall polpar, så n = 60·f/p = 60·${fr}/${p} = <b>${num(n)} o/min</b>`, `Frekvensen følger turtallet: f = ${fr}·0,98 = <b>${num(fr * 0.98, 4)} Hz</b>`]) };
    } },
    { id: 'momentan', title: 'Momentanverdi', gen() {
      const Im = R.pick([5, 10, 14.1, 20]), fr = R.pick([50, 60]), ms = R.pick([1, 2, 3, 4, 7]);
      const i = Im * Math.sin(PI2 * fr * ms / 1000);
      return { q: `En strøm har toppverdi <b>${num(Im)} A</b> og frekvens <b>${fr} Hz</b>. Hvor stor er momentanverdien <b>${ms} ms</b> etter nullgjennomgangen?`,
        ask: [{ label: 'i', unit: 'A', value: i }],
        solution: EV.steps([`ω = 2π·${fr} = ${num(PI2 * fr, 4)} rad/s`, `i = I<sub>m</sub>·sin(ω·t) = ${num(Im)}·sin(${num(PI2 * fr * ms / 1000, 4)} rad) = <b>${num(i, 4)} A</b>`, 'Kalkulatoren på RAD!']) };
    } },
    { id: 'fase', title: 'Faseforskyvning fra tid', gen() {
      const fr = R.pick([50, 60, 100]), dt = R.pick([1, 1.5, 2, 2.5, 4]) * (fr === 50 ? 1 : 0.5);
      const phi = 360 * dt / 1000 * fr;
      return { q: `Strømmen ligger <b>${num(dt)} ms</b> etter spenningen. Frekvensen er <b>${fr} Hz</b>. Hvor stor er faseforskyvningen?`,
        ask: [{ label: 'φ', unit: '°', value: phi }],
        solution: EV.steps([`T = 1/f = ${num(1000 / fr, 4)} ms`, `φ = 360°·Δt/T = 360°·${num(dt)}/${num(1000 / fr, 4)} = <b>${num(phi, 4)}°</b>`]) };
    } },
    { id: 'rms', title: 'Effektivverdi av målinger', gen() {
      const vals = [R.pick([2, 3, 4]), R.pick([5, 6]), R.pick([6, 7, 8]), R.pick([5, 6]), R.pick([2, 3, 4]), 0];
      const rms = Math.sqrt(vals.reduce((a, x) => a + x * x, 0) / vals.length);
      return { q: `En strøm er målt i seks like store tidsintervaller over en halv periode: <b>${vals.join(', ')} A</b>. Hva er effektivverdien?`,
        ask: [{ label: 'I', unit: 'A', value: rms }],
        solution: EV.steps([`I = √((i<sub>1</sub>² + i<sub>2</sub>² + … + i<sub>n</sub>²)/n)`, `I = √((${vals.map(x => x + '²').join(' + ')})/${vals.length}) = √(${vals.reduce((a, x) => a + x * x, 0)}/${vals.length}) = <b>${num(rms, 4)} A</b>`]) };
    } },
    { id: 'lambda', title: 'Bølgelengde', gen() {
      const fr = R.pick([50, 1e6, 100e6, 433e6, 2.4e9]);
      return { q: `Hvor lang er bølgelengden for et signal på <b>${si(fr, 'Hz')}</b> som går med lysets hastighet (3·10⁸ m/s)?`,
        ask: [{ label: 'λ', unit: 'm', value: 3e8 / fr }],
        solution: EV.steps([`λ = v/f = 3·10⁸/${num(fr)} = <b>${si(3e8 / fr, 'm')}</b>`]) };
    } },
    { id: 'xl', title: 'Induktiv reaktans', gen() {
      const L = R.pick([0.05, 0.1, 0.2, 0.5, 1]), fr = R.pick([50, 60, 100, 400]), U = R.pick([12, 24, 230]);
      const XL = PI2 * fr * L;
      return { q: `En ren spole på <b>${num(L)} H</b> kobles til <b>${U} V, ${fr} Hz</b>. Finn reaktansen og strømmen.`,
        ask: [{ label: 'X<sub>L</sub>', unit: 'Ω', value: XL }, { label: 'I', unit: 'A', value: U / XL }],
        solution: EV.steps([`X<sub>L</sub> = 2π·f·L = 2π·${fr}·${num(L)} = <b>${si(XL, 'Ω')}</b>`, `I = U/X<sub>L</sub> = ${U}/${num(XL, 4)} = <b>${si(U / XL, 'A')}</b>`]) };
    } },
    { id: 'xc', title: 'Kapasitiv reaktans', gen() {
      const Cu = R.pick([1, 4.7, 8, 10, 47, 100]), fr = R.pick([50, 60, 1000]), U = R.pick([24, 230]);
      const XC = 1 / (PI2 * fr * Cu * 1e-6);
      return { q: `En kondensator på <b>${num(Cu)} µF</b> kobles til <b>${U} V, ${fr} Hz</b>. Finn reaktansen og strømmen.`,
        ask: [{ label: 'X<sub>C</sub>', unit: 'Ω', value: XC }, { label: 'I', unit: 'A', value: U / XC }],
        solution: EV.steps([`X<sub>C</sub> = 1/(2π·f·C) = 1/(2π·${fr}·${num(Cu)}·10⁻⁶) = <b>${si(XC, 'Ω')}</b>`, `I = U/X<sub>C</sub> = <b>${si(U / XC, 'A')}</b>`]) };
    } },
    { id: 'zrl', title: 'Impedans R + L', gen() {
      const Rr = R.pick([10, 20, 30, 40, 60]), XL = R.pick([20, 30, 40, 80]), U = R.pick([100, 230]);
      const Z = Math.hypot(Rr, XL);
      return { q: `En seriekrets har R = <b>${Rr} Ω</b> og X<sub>L</sub> = <b>${XL} Ω</b>, og er koblet til <b>${U} V</b>. Finn Z, I, cos φ og φ.`,
        ask: [{ label: 'Z', unit: 'Ω', value: Z }, { label: 'I', unit: 'A', value: U / Z }, { label: 'cos φ', unit: '', value: Rr / Z }, { label: 'φ', unit: '°', value: EV.deg(Math.atan2(XL, Rr)) }],
        solution: EV.steps([`Z = √(R² + X<sub>L</sub>²) = √(${Rr}² + ${XL}²) = <b>${num(Z, 4)} Ω</b>`, `I = U/Z = <b>${num(U / Z, 4)} A</b>`, `cos φ = R/Z = <b>${num(Rr / Z, 3)}</b>, φ = <b>${num(EV.deg(Math.atan2(XL, Rr)), 3)}°</b>`]) };
    } },
    { id: 'zrlc', title: 'Impedans R + L + C', gen() {
      const Rr = R.pick([20, 30, 40]), XL = R.pick([50, 60, 80, 100]), XC = R.pick([20, 30, 40, 120]);
      const Z = Math.hypot(Rr, XL - XC);
      return { q: `R = <b>${Rr} Ω</b>, X<sub>L</sub> = <b>${XL} Ω</b> og X<sub>C</sub> = <b>${XC} Ω</b> er koblet i serie. Hva er impedansen? Er kretsen induktiv eller kapasitiv?`,
        ask: [{ label: 'Z', unit: 'Ω', value: Z }],
        solution: EV.steps([`Z = √(R² + (X<sub>L</sub> − X<sub>C</sub>)²) = √(${Rr}² + ${XL - XC}²) = <b>${num(Z, 4)} Ω</b>`, XL > XC ? 'X<sub>L</sub> > X<sub>C</sub>: kretsen er <b>induktiv</b>.' : 'X<sub>C</sub> > X<sub>L</sub>: kretsen er <b>kapasitiv</b>.']) };
    } },
    { id: 'delspenning', title: 'Delspenninger', gen() {
      const UR = R.pick([60, 78, 120, 152]), UX = R.pick([45, 62.5, 80, 159]);
      return { q: `I en seriekrets med motstand og spole måles U<sub>R</sub> = <b>${num(UR)} V</b> og U<sub>L</sub> = <b>${num(UX)} V</b> (ren spole). Hva er den tilførte spenningen?`,
        ask: [{ label: 'U', unit: 'V', value: Math.hypot(UR, UX) }],
        solution: EV.steps([`Spenningene står 90° på hverandre: U = √(U<sub>R</sub>² + U<sub>L</sub>²) = √(${num(UR)}² + ${num(UX)}²) = <b>${num(Math.hypot(UR, UX), 4)} V</b>`, `Ikke ${num(UR + UX)} V!`]) };
    } },
    { id: 'spolemaling', title: 'Spole med trådresistans', gen() {
      const U = R.pick([10, 12, 24]), I = R.pick([0.4, 0.5, 0.56, 0.8]), Rr = R.pick([8, 10, 12, 15]);
      const Z = U / I;
      if (Z <= Rr) return GEN[12].gen();
      const XL = Math.sqrt(Z * Z - Rr * Rr);
      return { q: `En spole kobles til <b>${U} V, 50 Hz</b> og trekker <b>${num(I)} A</b>. Med ohmmeter måles trådresistansen til <b>${Rr} Ω</b>. Finn Z, X<sub>L</sub> og L.`,
        ask: [{ label: 'Z', unit: 'Ω', value: Z }, { label: 'X<sub>L</sub>', unit: 'Ω', value: XL }, { label: 'L', unit: 'H', value: XL / (PI2 * 50) }],
        solution: EV.steps([`Z = U/I = ${U}/${num(I)} = <b>${num(Z, 4)} Ω</b>`, `X<sub>L</sub> = √(Z² − R²) = √(${num(Z, 4)}² − ${Rr}²) = <b>${num(XL, 4)} Ω</b>`, `L = X<sub>L</sub>/(2π·f) = <b>${si(XL / (PI2 * 50), 'H')}</b>`]) };
    } }
  ];

  /* ================================================================
     Kapittelet
     ================================================================ */
  function render(main, ch) {
    EV.chapterPage(main, ch, [
      { id: 'sinus', kicker: '7.1', title: 'Hvordan vekselspenning lages', render(s) {
        s.append(el('p', { html: 'En generator har en spole som roterer i et magnetfelt (eller en magnet som roterer inni en spole). Når spolen dreier, endrer fluksen seg hele tiden, og spenningen blir en <b>sinuskurve</b>. Med N vindinger og fart v på spolesidene er e = 2·N·B·l·v når spolesidene skjærer feltet vinkelrett.' }));
        genFigure(s);
        s.append(
          EV.formula('f = p·n / 60', 'p = antall <b>polpar</b>, n = turtall i o/min. Med p = antall <b>poler</b> blir det f = p·n/120.'),
          EV.callout('trap', 'Poler eller polpar?', 'Bøkene bruker p ulikt. En generator med 2 poler (1 polpar) må gå 3000 o/min for å gi 50 Hz: f = 1·3000/60 = 50 Hz, eller f = 2·3000/120 = 50 Hz. Sjekk alltid hva p betyr i oppgaven.'),
          EV.callout('note', 'Generator under last', 'Spenningen faller når generatoren belastes, også ved konstant turtall. Det skyldes indre impedans og ankerreaksjon. I kraftverk holder en turtallsregulator frekvensen og en spenningsregulator (AVR) spenningen oppe.')
        );
      } },
      { id: 'storrelser', kicker: '7.2', title: 'Størrelsene på en vekselspenning', render(s) {
        s.append(
          el('div', { class: 'table-wrap' }, el('table', {}, [el('thead', {}, el('tr', {}, ['Størrelse', 'Symbol og formel', '230 V / 50 Hz'].map(t => el('th', { text: t })))),
            el('tbody', {}, [
              ['Periodetid', 'T = 1/f', '20 ms'], ['Frekvens', 'f = 1/T', '50 Hz'], ['Vinkelfrekvens', 'ω = 2π·f', '314 rad/s'],
              ['Effektivverdi', 'U = U<sub>m</sub>/√2', '230 V'], ['Toppverdi', 'U<sub>m</sub> = √2·U', '325 V'], ['Topp-til-topp', 'U<sub>pp</sub> = 2·U<sub>m</sub>', '650 V'],
              ['Momentanverdi', 'u = U<sub>m</sub>·sin(ωt)', 'varierer'], ['Middelverdi (halv periode)', 'U<sub>mid</sub> = 2·U<sub>m</sub>/π', '207 V']
            ].map(r => el('tr', {}, r.map(c => el('td', { html: c })))))])),
          EV.callout('tip', 'Små og store bokstaver', 'Små bokstaver (u, i) er momentanverdier. Store bokstaver (U, I) er effektivverdier. U<sub>m</sub> og I<sub>m</sub> er toppverdier. Regn alltid med effektivverdier, så gjelder likestrømsformlene direkte for resistive kretser.')
        );
        sineFigure(s);
        s.append(
          EV.callout('book', 'Boka s. 116', '«Effektverdien» skal være <b>effektivverdien</b>. U = U<sub>m</sub>/√2 gjelder bare ren sinus. Og 220 V er utdatert: nettspenningen i Norge er 230 V, med toppverdi ca. 325 V.')
        );
        waveFigure(s);
        s.append(EV.callout('book', 'Boka s. 115', 'Viserinstrumenter viser riktig effektivverdi bare ved ren sinus. Ved forvrengt kurveform trenger du et True RMS-instrument.'));
      } },
      { id: 'fase', kicker: '7.3', title: 'Faseforskyvning og visere', render(s) {
        s.append(el('p', { html: 'En sinusstørrelse kan tegnes som en <b>viser</b>: en pil som roterer mot klokka med vinkelfrekvensen ω. Lengden er verdien (vi bruker effektivverdien), og vinkelen mellom to visere er faseforskyvningen φ. Visere legges sammen som vektorer, ikke med vanlig pluss.' }));
        phaseFigure(s);
        s.append(EV.callout('book', 'Boka s. 113, figur 150', 'Faseforskyvning er en <b>vinkel</b>, ikke en tid. 2,5 ms ved 50 Hz tilsvarer φ = 360°·2,5/20 = 45°.'));
      } },
      { id: 'reaktans', kicker: '7.4', title: 'Spole og kondensator på vekselspenning', render(s) {
        s.append(
          el('ul', {}, [
            el('li', { html: '<b>Motstand:</b> strøm og spenning i fase (φ = 0°).' }),
            el('li', { html: '<b>Ren spole:</b> strømmen ligger 90° <b>etter</b> spenningen. Reaktans X<sub>L</sub> = 2π·f·L.' }),
            el('li', { html: '<b>Ren kondensator:</b> strømmen ligger 90° <b>foran</b> spenningen. Reaktans X<sub>C</sub> = 1/(2π·f·C).' })
          ])
        );
        reactFigure(s);
      } },
      { id: 'impedans', kicker: '7.5', title: 'Impedans i seriekretser', render(s) {
        s.append(
          el('p', { html: '<b>Impedans Z</b> er det totale hinderet for vekselstrøm, i Ω. Fordi spenningen over R er i fase med strømmen og spenningen over X står 90° på, legges de sammen med Pytagoras:' }),
          EV.formula('Z = √(R² + (X<sub>L</sub> − X<sub>C</sub>)²) &nbsp;&nbsp;&nbsp; I = U/Z &nbsp;&nbsp;&nbsp; cos φ = R/Z', 'Med bare spole eller bare kondensator: Z = √(R² + X²)')
        );
        seriesFigure(s);
        s.append(
          EV.callout('book', 'Boka s. 121', '«U<sub>R</sub> og U<sub>L</sub> kan ikke måles» gjelder når R er spolens egen trådresistans. Er R en egen motstand i serie, kan du måle U<sub>R</sub> direkte.'),
          el('h3', { text: 'Komplekse tall' }),
          el('p', { html: 'Med komplekse tall kan du regne med visere som tall. Realdelen er resistansen, og imaginærdelen (merket j) er reaktansen: Z = R + jX<sub>L</sub> for en spole og Z = R − jX<sub>C</sub> for en kondensator. j² = −1. Impedanser i serie legges sammen del for del.' }),
          EV.callout('book', 'Boka s. 127', 'Ved divisjon er nevneren feil. (c + jd)(c − jd) = c² − j²d² = <b>c² + d²</b>, fordi j² = −1. Riktig: (a + jb)/(c + jd) = (ac + bd)/(c² + d²) − j·(ad − bc)/(c² + d²).'),
          EV.callout('book', 'Boka s. 128–130', 'Figur 183 på s. 128 bruker 220 V. Utregningene stemmer for 220 V, men nettspenningen i dag er 230 V. På s. 129 skal Z = R − jXx være Z = R − jX<sub>C</sub>. På s. 130 blir U<sub>R</sub> = 218 V fordi boka regner med I = 1,4543 A. Med avrundet I = 1,45 A får du 217,5 V. Hold flere desimaler i mellomregningene.')
        );
      } },
      { id: 'labb', kicker: 'Labb', title: 'Mål med oscilloskopet', kind: 'lab', render: labSection },
      { id: 'fallgruver', kicker: 'Fallgruver', title: 'Dette går ofte galt', render(s) {
        s.appendChild(EV.traps([
          ['RAD og DEG', 'sin(ωt) regnes i radianer. Bruker du vinkel i grader (u = U<sub>m</sub>·sin α), må kalkulatoren stå på DEG.'],
          ['Oscilloskopet viser ikke effektivverdi', 'Du leser toppverdi eller topp-til-topp. Del på √2 eller 2·√2.'],
          ['Delspenninger', 'I en vekselstrømskrets er U ≠ U<sub>R</sub> + U<sub>L</sub>. Bruk Pytagoras.'],
          ['X<sub>L</sub> og X<sub>C</sub> trekkes fra hverandre', 'I en RLC-krets virker de mot hverandre: Z = √(R² + (X<sub>L</sub> − X<sub>C</sub>)²).'],
          ['µF i formelen', 'X<sub>C</sub> = 1/(2π·f·C) med C i farad. 10 µF = 10·10⁻⁶ F.'],
          ['ω og f', 'ω = 2π·f er vinkelfrekvens i rad/s, ikke frekvens.'],
          ['True RMS', 'Ved forvrengt kurveform viser bare et True RMS-instrument riktig.']
        ]));
      } },
      { id: 'oppgaver', kicker: 'Øving', title: 'Regneoppgaver', render(s) {
        const q = el('div'); s.appendChild(q);
        new EV.Quiz(q, { key: 'kap7', generators: GEN });
      } },
      { id: 'formler', kicker: 'Oppsummering', title: 'Formler i kapittel 7', render(s) {
        s.append(EV.formulaTable([
          ['Frekvens og periodetid', 'f = 1/T', 'Hz'],
          ['Vinkelfrekvens', 'ω = 2π·f', 'rad/s'],
          ['Momentanverdi', 'u = U<sub>m</sub>·sin(ωt + φ)', 'V'],
          ['Effektivverdi (sinus)', 'U = U<sub>m</sub>/√2 ≈ 0,707·U<sub>m</sub>', 'V'],
          ['Fra topp-til-topp', 'U = U<sub>pp</sub>/(2·√2)', 'V'],
          ['Effektivverdi, vilkårlig kurve', 'I = √((i<sub>1</sub>² + … + i<sub>n</sub>²)/n)', 'A'],
          ['Middelverdi, halv periode', 'U<sub>mid</sub> = 2·U<sub>m</sub>/π ≈ 0,637·U<sub>m</sub>', 'V'],
          ['Formfaktor og toppfaktor (sinus)', '1,11 og 1,414', '–'],
          ['Faseforskyvning', 'φ = 360°·Δt/T', '°'],
          ['Bølgelengde', 'λ = v/f', 'm'],
          ['Induktiv reaktans', 'X<sub>L</sub> = 2π·f·L', 'Ω'],
          ['Kapasitiv reaktans', 'X<sub>C</sub> = 1/(2π·f·C)', 'Ω'],
          ['Impedans, serie', 'Z = √(R² + (X<sub>L</sub> − X<sub>C</sub>)²)', 'Ω'],
          ['Ohms lov for AC', 'U = I·Z', 'V'],
          ['Fasevinkel', 'cos φ = R/Z, tan φ = X/R', '–'],
          ['Spenningstrekant', 'U = √(U<sub>R</sub>² + (U<sub>L</sub> − U<sub>C</sub>)²)', 'V']
        ]));
      } }
    ]);
  }

  EV.registerChapter('kap7', {
    generators: GEN,
    lead: 'Fra roterende spole til stikkontakt: sinus, effektivverdi, oscilloskop, fase og hvordan spoler og kondensatorer oppfører seg når strømmen skifter retning 50 ganger i sekundet.',
    question: 'Hvorfor er det 325 V i stikkontakten når voltmeteret viser 230 V?',
    render
  });
})(window.EV);
