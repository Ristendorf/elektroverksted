/* Kapittel 4 – Effekt og energi i likestrømskretser */
(function (EV) {
  'use strict';
  const el = EV.el, svg = EV.svg, num = EV.num, si = EV.si, Y = EV.sym;
  const v = t => el('span', { class: 'v', text: t });
  const txt = (x, y, t, style, anchor) => svg('text', { x, y, text: t, style: style || 'font-size:13px', 'text-anchor': anchor || null });

  /** Enkel graf: akser og kurve. Returnerer skaleringsfunksjoner. */
  function plot(g, o) {
    const { x0, y0, w, h } = o;
    const lx = o.logx;
    const fx = x => x0 + (lx ? Math.log(x / o.xs[0]) / Math.log(o.xs[1] / o.xs[0]) : (x - o.xs[0]) / (o.xs[1] - o.xs[0])) * w;
    const fy = y => y0 - (y - o.ys[0]) / (o.ys[1] - o.ys[0]) * h;
    g.append(
      svg('line', { x1: x0, y1: y0, x2: x0 + w, y2: y0, class: 'axis' }), svg('line', { x1: x0, y1: y0, x2: x0, y2: y0 - h, class: 'axis' }),
      txt(x0 + w, y0 + 18, o.xl || '', null, 'end'), txt(x0 + 4, y0 - h - 6, o.yl || '')
    );
    (o.curves || []).forEach(c => {
      const pts = [];
      for (let i = 0; i <= 120; i++) {
        const x = lx ? o.xs[0] * Math.pow(o.xs[1] / o.xs[0], i / 120) : o.xs[0] + (o.xs[1] - o.xs[0]) * i / 120;
        pts.push(fx(x).toFixed(1) + ',' + fy(c.fn(x)).toFixed(1));
      }
      g.appendChild(svg('polyline', { points: pts.join(' '), fill: 'none', stroke: c.color || 'var(--accent)', 'stroke-width': 2.5, 'stroke-dasharray': c.dash || null }));
    });
    return { fx, fy };
  }

  function meter(x, y, letter, color) {
    return svg('g', {}, [
      svg('circle', { cx: x, cy: y, r: 16, fill: 'var(--surface)', stroke: color || 'var(--ink)', 'stroke-width': 2 }),
      txt(x, y + 5, letter, 'font-weight:700;font-size:14px;fill:' + (color || 'var(--ink)'), 'middle')
    ]);
  }

  /* ================================================================
     Figur 1: effekt i en motstand
     ================================================================ */
  function powerFigure(host) {
    const f = EV.figure('Effekt i en motstand', 'Effekten øker med <b>kvadratet</b> av spenningen. Dobbel spenning gir fire ganger så stor effekt i samme motstand.');
    let U = 230, R = 52.9;
    const s = svg('svg', { viewBox: '0 0 600 260', class: 'fig', role: 'img', 'aria-label': 'Graf over effekt mot spenning for en motstand' });
    const g = svg('g'); s.appendChild(g);
    const outs = { I: v(''), P: v(''), W: v('') };
    const sU = EV.slider({ label: 'Spenning U', min: 0, max: 250, step: 1, value: U, unit: 'V', oninput: x => { U = x; draw(); } });
    const ctrls = el('div', { class: 'controls' }, [
      sU.el,
      EV.slider({ label: 'Resistans R', min: 1, max: 1000, log: true, value: R, unit: 'Ω', oninput: x => { R = x; draw(); } }).el,
      el('div', { class: 'row' }, [
        el('button', { type: 'button', class: 'btn ghost', onclick: () => sU.set(230) }, '230 V'),
        el('button', { type: 'button', class: 'btn ghost', onclick: () => sU.set(207) }, '207 V (−10 %)'),
        el('button', { type: 'button', class: 'btn ghost', onclick: () => sU.set(115) }, 'Halv spenning')
      ]),
      el('div', { class: 'stats' }, [EV.stat('Strøm I = U/R', outs.I), EV.stat('Effekt P = U²/R', outs.P, 'hi'), EV.stat('Energi på 1 time', outs.W)])
    ]);
    const note = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, note]), ctrls]));
    host.appendChild(f);
    function draw() {
      const I = U / R, P = U * I, Pmax = 250 * 250 / R;
      outs.I.textContent = si(I, 'A'); outs.P.textContent = si(P, 'W');       outs.W.textContent = P >= 1000 ? num(P / 1000, 3) + ' kWh' : num(P, 3) + ' Wh';
      EV.clear(g);
      const { fx, fy } = plot(g, { x0: 60, y0: 225, w: 500, h: 190, xs: [0, 265], ys: [0, 265 * 265 / R * 1.05], xl: 'U (V)', yl: 'P (W)', curves: [{ fn: u => u * u / R }] });
      const P230 = 230 * 230 / R;
      g.append(
        svg('line', { x1: fx(230), y1: fy(0), x2: fx(230), y2: fy(P230), stroke: 'var(--muted)', 'stroke-dasharray': '3 4' }),
        txt(fx(230), 242, '230 V', 'font-size:12px', 'middle'),
        svg('line', { x1: fx(U), y1: fy(0), x2: fx(U), y2: fy(P), stroke: 'var(--hot)', 'stroke-dasharray': '4 4' }),
        svg('line', { x1: fx(0), y1: fy(P), x2: fx(U), y2: fy(P), stroke: 'var(--hot)', 'stroke-dasharray': '4 4' }),
        svg('circle', { cx: fx(U), cy: fy(P), r: 6, fill: 'var(--hot)' }),
        txt(fx(0) + 6, fy(P) - 6, si(P, 'W'), 'font-size:12px;fill:var(--hot);font-weight:600')
      );
      const pct = P / P230 * 100;
      note.innerHTML = `P = U²/R = ${num(U)}²/${num(R, 3)} = <b>${si(P, 'W')}</b>. Det er <b>${num(pct, 3)} %</b> av effekten ved 230 V, selv om spenningen er ${num(U / 230 * 100, 3)} %.`;
    }
    draw();
  }

  /* ================================================================
     Figur 2: hva koster strømmen?
     ================================================================ */
  function costFigure(host) {
    const f = EV.figure('Hva koster strømmen?', 'Strømregningen betaler du for <b>energi</b>, ikke effekt. Energi = effekt × tid. Velg et apparat og se hva det bruker.');
    const APPS = [
      { n: 'Vannkoker', P: 2000, h: 0.2 }, { n: 'Panelovn', P: 1000, h: 8 }, { n: 'Varmtvannsbereder', P: 2000, h: 5 },
      { n: 'Elbillader', P: 7400, h: 3 }, { n: 'TV', P: 100, h: 4 }, { n: 'LED-pære', P: 8, h: 6 }, { n: 'Mobillader', P: 10, h: 2 }
    ];
    let P = 2000, h = 0.2, price = 1.5;
    const outs = { kwh: v(''), day: v(''), year: v(''), mj: v('') };
    const sP = EV.slider({ label: 'Effekt P', min: 5, max: 10000, log: true, value: P, unit: 'W', oninput: x => { P = x; draw(); } });
    const sH = EV.slider({ label: 'Timer i bruk per døgn', min: 0.05, max: 24, step: 0.05, value: h, fmt: x => num(x, 3) + ' h', oninput: x => { h = x; draw(); } });
    const pick = el('select', { 'aria-label': 'Velg apparat', onchange: () => { const a = APPS[pick.value]; sP.set(a.P); sH.set(a.h); } }, APPS.map((a, i) => el('option', { value: i, text: a.n + ' (' + num(a.P) + ' W)' })));
    const ctrls = el('div', { class: 'controls' }, [
      el('label', { class: 'field' }, [el('span', { text: 'Apparat' }), pick]),
      sP.el, sH.el,
      EV.slider({ label: 'Strømpris (med nettleie)', min: 0.2, max: 5, step: 0.05, value: price, unit: 'kr/kWh', oninput: x => { price = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('Energi per døgn', outs.kwh), EV.stat('Det samme i megajoule', outs.mj), EV.stat('Kostnad per døgn', outs.day), EV.stat('Kostnad per år', outs.year, 'hi')])
    ]);
    const calc = el('div', { class: 'small calc' });
    const bar = el('div', { class: 'kwh-bars' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [bar, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const W = P / 1000 * h, kr = W * price;
      outs.kwh.textContent = num(W, 3) + ' kWh'; outs.mj.textContent = num(W * 3.6, 3) + ' MJ';
      outs.day.textContent = num(kr, 3) + ' kr'; outs.year.textContent = num(Math.round(kr * 365)) + ' kr';
      calc.innerHTML = EV.steps([
        `Gjør om til kW og timer: P = ${num(P)} W = ${num(P / 1000, 4)} kW, t = ${num(h, 3)} h`,
        `W = P·t = ${num(P / 1000, 4)} · ${num(h, 3)} = <b>${num(W, 3)} kWh</b>`,
        `Kostnad = ${num(W, 3)} kWh · ${num(price, 3)} kr/kWh = <b>${num(kr, 3)} kr</b> per døgn`
      ]);
      // Søyler: kostnad per år for alle apparatene, med valgt innstilling uthevet
      EV.clear(bar);
      const rows = APPS.map(a => ({ n: a.n, kr: a.P / 1000 * a.h * price * 365 }));
      rows.push({ n: 'Ditt valg', kr: kr * 365, me: true });
      const max = Math.max(...rows.map(r => r.kr));
      rows.forEach(r => bar.appendChild(el('div', { class: 'kwh-row' + (r.me ? ' me' : '') }, [
        el('span', { text: r.n }), el('span', { class: 'kwh-track' }, el('span', { class: 'kwh-fill', style: 'width:' + Math.max(0.5, r.kr / max * 100) + '%' })), el('span', { text: num(Math.round(r.kr)) + ' kr/år' })
      ])));
    }
    draw();
  }

  /* ================================================================
     Figur 3: tap i ledninger og strømtetthet
     ================================================================ */
  function cableFigure(host) {
    const f = EV.figure('Tap i ledningen', 'Samme effekt kan overføres med høy spenning og liten strøm, eller lav spenning og stor strøm. Tapet i ledningen er I²·R, så strømmen betyr mest.');
    const AS = [0.75, 1.5, 2.5, 4, 6, 10, 16, 25, 35, 50];
    let P = 1000, U = 230, len = 20, ai = 1;
    const s = svg('svg', { viewBox: '0 0 600 200', class: 'fig', role: 'img', 'aria-label': 'Kilde, kabel og last' });
    const dyn = svg('g'); s.appendChild(dyn);
    const outs = { I: v(''), R: v(''), Pt: v(''), pct: v(''), dU: v(''), J: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented([{ value: 12, label: '12 V' }, { value: 24, label: '24 V' }, { value: 48, label: '48 V' }, { value: 230, label: '230 V' }], U, x => { U = x; draw(); }),
      EV.slider({ label: 'Effekt i lasten', min: 10, max: 3000, log: true, value: P, unit: 'W', oninput: x => { P = x; draw(); } }).el,
      EV.slider({ label: 'Kabellengde (én vei)', min: 1, max: 100, step: 1, value: len, unit: 'm', oninput: x => { len = x; draw(); } }).el,
      EV.slider({ label: 'Tverrsnitt (kobber)', min: 0, max: AS.length - 1, step: 1, value: ai, fmt: i => num(AS[i]) + ' mm²', oninput: x => { ai = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('Strøm I = P/U', outs.I, 'hi'), EV.stat('Kabelresistans (tur + retur)', outs.R), EV.stat('Tap P<sub>t</sub> = I²·R', outs.Pt, 'hi'), EV.stat('Tap i prosent av P', outs.pct), EV.stat('Spenningsfall i kabelen', outs.dU), EV.stat('Strømtetthet J = I/A', outs.J)])
    ]);
    const calc = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const A = AS[ai], I = P / U, Rl = 0.0175 * 2 * len / A, Pt = I * I * Rl, dU = I * Rl, J = I / A;
      outs.I.textContent = si(I, 'A'); outs.R.textContent = si(Rl, 'Ω'); outs.Pt.textContent = si(Pt, 'W');
      outs.pct.textContent = num(Pt / P * 100, 3) + ' %'; outs.dU.textContent = si(dU, 'V') + ' (' + num(dU / U * 100, 3) + ' %)'; outs.J.textContent = num(J, 3) + ' A/mm²';
      EV.clear(dyn);
      const heat = EV.clamp(J / 10, 0, 1);
      const col = `color-mix(in oklab, var(--wire) ${Math.round((1 - heat) * 100)}%, var(--hot))`;
      const wdt = 2 + Math.min(10, A / 4);
      dyn.append(
        Y.wire([[80, 95], [80, 50], [140, 50]]), Y.wire([[80, 105], [80, 150], [140, 150]]),
        Y.wire([[140, 50], [460, 50]], { color: col, width: wdt }), Y.wire([[140, 150], [460, 150]], { color: col, width: wdt }),
        Y.wire([[460, 50], [520, 50], [520, 74]]), Y.wire([[460, 150], [520, 150], [520, 126]]),
        Y.battery(80, 100, num(U) + ' V'), Y.resistor(520, 100, false, 'Last', si(P, 'W')),
        txt(300, 38, `kabel ${len} m, ${num(A)} mm²`, 'font-size:13px', 'middle'),
        txt(300, 178, `tap i kabelen: ${si(Pt, 'W')}`, 'font-size:13px;font-weight:700;fill:' + (heat > 0.5 ? 'var(--bad)' : 'var(--ink-2)'), 'middle'),
        Y.arrow(200, 74, 260, 74, 'I = ' + si(I, 'A'))
      );
      calc.innerHTML = EV.steps([
        `I = P/U = ${num(P, 4)}/${num(U)} = <b>${si(I, 'A')}</b>`,
        `R<sub>l</sub> = ρ·2l/A = 0,0175·2·${len}/${num(A)} = <b>${si(Rl, 'Ω')}</b> (strømmen går både tur og retur)`,
        `P<sub>t</sub> = I²·R<sub>l</sub> = ${num(I, 4)}²·${num(Rl, 4)} = <b>${si(Pt, 'W')}</b>`
      ]);
    }
    draw();
  }

  /* ================================================================
     Figur 4: virkningsgrad i flere ledd
     ================================================================ */
  function efficiencyFigure(host) {
    const f = EV.figure('Virkningsgrad i flere ledd', 'En pumpe drives av en motor via et gir. Hvert ledd taper litt, og tapene blir til varme. Den samlede virkningsgraden er <b>produktet</b> av virkningsgradene.');
    const ST = [{ n: 'Motor', e: 0.9 }, { n: 'Gir', e: 0.95 }, { n: 'Pumpe', e: 0.7 }];
    let Pin = 5000;
    const s = svg('svg', { viewBox: '0 0 600 270', class: 'fig', role: 'img', 'aria-label': 'Energiflyt gjennom motor, gir og pumpe' });
    const dyn = svg('g'); s.appendChild(dyn);
    const outs = { eta: v(''), Pout: v(''), loss: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'Tilført effekt fra nettet', min: 500, max: 20000, log: true, value: Pin, unit: 'W', oninput: x => { Pin = x; draw(); } }).el,
      ...ST.map(st => EV.slider({ label: 'η ' + st.n.toLowerCase(), min: 0.3, max: 1, step: 0.01, value: st.e, fmt: x => num(x * 100, 3) + ' %', oninput: x => { st.e = x; draw(); } }).el),
      el('div', { class: 'stats' }, [EV.stat('Samlet η = η₁·η₂·η₃', outs.eta, 'hi'), EV.stat('Nyttig effekt ut', outs.Pout), EV.stat('Totalt tap (varme)', outs.loss)])
    ]);
    const calc = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, calc]), ctrls]));
    host.appendChild(f);
    function draw() {
      const P = [Pin];
      ST.forEach(st => P.push(P[P.length - 1] * st.e));
      const eta = P[3] / Pin;
      outs.eta.textContent = num(eta * 100, 3) + ' %'; outs.Pout.textContent = si(P[3], 'W'); outs.loss.textContent = si(Pin - P[3], 'W');
      EV.clear(dyn);
      const H = 110, y = 40, x0 = 20, seg = 140, k = H / Pin;
      for (let i = 0; i < 4; i++) {
        const h = Math.max(2, P[i] * k), xa = x0 + i * seg, xb = xa + (i === 3 ? 130 : seg);
        dyn.appendChild(svg('rect', { x: xa, y, width: xb - xa, height: h, fill: 'color-mix(in oklab, var(--accent) 70%, transparent)' }));
        dyn.appendChild(txt(xa + 6, y + Math.min(h, 40) / 2 + 5, si(P[i], 'W'), 'font-size:12px;font-weight:700;fill:var(--accent-ink)'));
        if (i < 3) {
          const xd = xb, hn = Math.max(2, P[i + 1] * k), lw = Math.max(2, h - hn);
          dyn.append(
            svg('rect', { x: xd - lw, y: y + hn, width: lw, height: 225 - (y + hn), fill: 'color-mix(in oklab, var(--hot) 65%, transparent)' }),
            svg('rect', { x: xd - 4, y: y - 26, width: 8, height: 26 + H + 4, fill: 'var(--ink)', rx: 3 }),
            txt(xd, y - 32, ST[i].n + ' ' + num(ST[i].e * 100, 3) + ' %', 'font-size:12px;font-weight:600', 'middle'),
            txt(xd - lw / 2, 242, 'tap ' + si(P[i] - P[i + 1], 'W'), 'font-size:12px;fill:var(--hot)', 'middle')
          );
        }
      }
      dyn.append(txt(x0, 262, 'fra nettet', 'font-size:12px'), txt(590, 262, 'nyttig effekt', 'font-size:12px', 'end'));
      calc.innerHTML = `η = ${ST.map(st => num(st.e, 3)).join(' · ')} = <b>${num(eta, 3)}</b>. Legg merke til at η alltid blir <b>mindre</b> enn den dårligste av dem. Du kan ikke legge sammen tap i prosent.`;
    }
    draw();
  }

  /* ================================================================
     Figur 5: varme opp vann
     ================================================================ */
  function heatFigure(host) {
    const f = EV.figure('Varm opp vann', 'Hvor lang tid tar det å koke vann? Energien som trengs, er W = c·m·Δt. Tiden blir t = W/(P·η). Trykk «Spill av» for å se oppvarmingen.');
    const c = 4190;
    let V = 2, t1 = 10, t2 = 100, P = 2000, eta = 0.9, simT = 0, playing = false;
    const s = svg('svg', { viewBox: '0 0 600 240', class: 'fig', role: 'img', 'aria-label': 'Vannkoker med termometer' });
    const dyn = svg('g'); s.appendChild(dyn);
    const outs = { W: v(''), t: v(''), kwh: v('') };
    const play = el('button', { type: 'button', class: 'btn', onclick: () => { if (simT >= total()) simT = 0; playing = !playing; play.textContent = playing ? 'Pause' : 'Spill av'; } }, 'Spill av');
    const reset = () => { simT = 0; playing = false; play.textContent = 'Spill av'; drawState(); };
    const sl = (o) => EV.slider(Object.assign(o, { oninput: x => { o.set(x); reset(); calc(); } })).el;
    const ctrls = el('div', { class: 'controls' }, [
      sl({ label: 'Vannmengde', min: 0.2, max: 200, log: true, value: V, unit: 'l', set: x => { V = x; } }),
      sl({ label: 'Starttemperatur t<sub>1</sub>', min: 0, max: 60, step: 1, value: t1, unit: '°C', set: x => { t1 = x; } }),
      sl({ label: 'Sluttemperatur t<sub>2</sub>', min: 30, max: 100, step: 1, value: t2, unit: '°C', set: x => { t2 = x; } }),
      sl({ label: 'Effekt P', min: 500, max: 6000, step: 100, value: P, unit: 'W', set: x => { P = x; } }),
      sl({ label: 'Virkningsgrad η', min: 0.5, max: 1, step: 0.01, value: eta, fmt: x => num(x * 100, 3) + ' %', set: x => { eta = x; } }),
      el('div', { class: 'row' }, [play]),
      el('div', { class: 'stats' }, [EV.stat('Varmemengde W = c·m·Δt', outs.W), EV.stat('Tid t = W/(P·η)', outs.t, 'hi'), EV.stat('Energi fra nettet', outs.kwh)])
    ]);
    const steps = el('div', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, steps]), ctrls]));
    host.appendChild(f);
    const total = () => c * V * Math.max(0, t2 - t1) / (P * eta);
    const clock = sec => sec < 120 ? num(sec, 3) + ' s' : sec < 7200 ? num(sec / 60, 3) + ' min' : num(sec / 3600, 3) + ' h';
    function calc() {
      const W = c * V * Math.max(0, t2 - t1), T = total();
      outs.W.textContent = si(W, 'J'); outs.t.textContent = clock(T); outs.kwh.textContent = num(W / eta / 3.6e6, 3) + ' kWh';
      steps.innerHTML = EV.steps([
        `m = ${num(V, 3)} kg (1 liter vann veier omtrent 1 kg), Δt = ${t2} − ${t1} = ${Math.max(0, t2 - t1)} °C`,
        `W = c·m·Δt = 4190 · ${num(V, 3)} · ${Math.max(0, t2 - t1)} = <b>${si(W, 'J')}</b>`,
        `t = W/(P·η) = ${num(W, 4)}/(${num(P)} · ${num(eta, 3)}) = <b>${num(T, 4)} s</b> = ${clock(T)}`
      ]);
    }
    function drawState() {
      const T = total(), frac = T > 0 ? Math.min(1, simT / T) : 1, temp = t1 + (t2 - t1) * frac;
      EV.clear(dyn);
      const hot = EV.clamp((temp - 10) / 90, 0, 1);
      const water = `color-mix(in oklab, #3b82f6 ${Math.round((1 - hot) * 100)}%, #ef4444)`;
      dyn.append(
        svg('path', { d: 'M90,60 L250,60 L240,210 L100,210 Z', fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2.5 }),
        svg('path', { d: 'M94,90 L246,90 L240,206 L100,206 Z', fill: water, opacity: 0.8 }),
        svg('rect', { x: 120, y: 200, width: 100, height: 6, rx: 3, fill: P > 0 ? 'var(--hot)' : 'var(--line)' }),
        txt(170, 230, 'varmeelement ' + num(P) + ' W', 'font-size:12px', 'middle')
      );
      if (temp >= 99 && frac >= 1) for (let i = 0; i < 6; i++) dyn.appendChild(svg('circle', { cx: 115 + i * 22, cy: 100 + (i % 3) * 30, r: 4, fill: 'none', stroke: '#fff', 'stroke-width': 1.5 }));
      // Termometer
      const ty = h => 200 - h / 100 * 150;
      dyn.append(
        svg('rect', { x: 330, y: 45, width: 18, height: 160, rx: 9, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2 }),
        svg('rect', { x: 334, y: ty(temp), width: 10, height: 200 - ty(temp), fill: 'var(--hot)' }),
        svg('circle', { cx: 339, cy: 208, r: 13, fill: 'var(--hot)', stroke: 'var(--ink)', 'stroke-width': 2 }),
        txt(362, ty(temp) + 5, num(temp, 3) + ' °C', 'font-size:18px;font-weight:700'),
        txt(440, 80, 'Tid', 'font-size:13px'),
        txt(440, 112, clock(simT), 'font-size:26px;font-weight:700'),
        txt(440, 140, 'av ' + clock(T), 'font-size:13px')
      );
    }
    EV.animate(s, dt => {
      if (!playing) return;
      const T = total();
      simT = Math.min(T, simT + dt * T / 6);
      if (simT >= T) { playing = false; play.textContent = 'Spill av'; }
      drawState();
    });
    calc(); drawState();
  }

  /* ================================================================
     Figur 6: effekttilpasning
     ================================================================ */
  function matchFigure(host) {
    const f = EV.figure('Effekttilpasning: når får lasten mest effekt?', 'Kilden har ems E og indre resistans R<sub>i</sub>. Flytt R<sub>y</sub> og se at effekten i lasten er størst når <b>R<sub>y</sub> = R<sub>i</sub></b>. Se også hva som skjer med virkningsgraden.');
    let E = 10, Ri = 100, Ry = 50;
    const s = svg('svg', { viewBox: '0 0 600 270', class: 'fig', role: 'img', 'aria-label': 'Graf over effekt i lasten og virkningsgrad mot lastresistans' });
    const g = svg('g'); s.appendChild(g);
    const outs = { I: v(''), P: v(''), eta: v(''), Pmax: v('') };
    const sRy = EV.slider({ label: 'Last R<sub>y</sub>', min: 1, max: 10000, log: true, value: Ry, unit: 'Ω', oninput: x => { Ry = x; draw(); } });
    const ctrls = el('div', { class: 'controls' }, [
      EV.slider({ label: 'Ems E', min: 1, max: 24, step: 0.5, value: E, unit: 'V', oninput: x => { E = x; draw(); } }).el,
      EV.slider({ label: 'Indre resistans R<sub>i</sub>', min: 1, max: 1000, log: true, value: Ri, unit: 'Ω', oninput: x => { Ri = x; draw(); } }).el,
      sRy.el,
      el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn ghost', onclick: () => sRy.set(Ri) }, 'Sett Rᵧ = Rᵢ')]),
      el('div', { class: 'stats' }, [EV.stat('Strøm I', outs.I), EV.stat('Effekt i lasten', outs.P, 'hi'), EV.stat('Virkningsgrad η = R<sub>y</sub>/(R<sub>i</sub> + R<sub>y</sub>)', outs.eta), EV.stat('P<sub>maks</sub> = E²/(4·R<sub>i</sub>)', outs.Pmax)])
    ]);
    const tbl = el('div', { class: 'table-wrap' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, tbl]), ctrls]));
    host.appendChild(f);
    const Pof = r => E * E * r / ((Ri + r) * (Ri + r));
    function draw() {
      const I = E / (Ri + Ry), P = I * I * Ry, eta = Ry / (Ri + Ry), Pm = E * E / (4 * Ri);
      outs.I.textContent = si(I, 'A'); outs.P.textContent = si(P, 'W'); outs.eta.textContent = num(eta * 100, 3) + ' %'; outs.Pmax.textContent = si(Pm, 'W');
      EV.clear(g);
      const { fx, fy } = plot(g, { x0: 55, y0: 225, w: 490, h: 185, xs: [1, 10000], ys: [0, Pm * 1.15], logx: true, yl: 'P i lasten',
        curves: [{ fn: Pof }, { fn: r => r / (Ri + r) * Pm * 1.15, color: 'var(--good)', dash: '6 4' }] });
      [1, 10, 100, 1000, 10000].forEach(x => g.appendChild(txt(fx(x), 242, si(x, 'Ω'), 'font-size:11px', 'middle')));
      g.append(
        svg('line', { x1: fx(Ri), y1: fy(0), x2: fx(Ri), y2: fy(Pm), stroke: 'var(--muted)', 'stroke-dasharray': '3 4' }),
        txt(fx(Ri) + 5, fy(Pm) - 8, 'Rᵧ = Rᵢ', 'font-size:12px'),
        svg('circle', { cx: fx(Ry), cy: fy(P), r: 6, fill: 'var(--hot)' }),
        svg('circle', { cx: fx(Ry), cy: fy(eta * Pm * 1.15), r: 5, fill: 'var(--good)' }),
        txt(fx(10000), 225 - 6, 'Rᵧ (log)', 'font-size:12px', 'end'), txt(540, 30, 'η (stiplet, 0–100 %)', 'font-size:12px;fill:var(--good)', 'end')
      );
      EV.clear(tbl);
      const rs = [25, 50, 75, 100, 125, 150, 200].map(x => x * Ri / 100);
      tbl.appendChild(el('table', {}, [
        el('thead', {}, el('tr', {}, ['R<sub>y</sub>', 'I', 'P i lasten', 'η'].map(t => el('th', { html: t, style: 'text-transform:none' })))),
        el('tbody', {}, rs.map(r => el('tr', { class: Math.abs(r - Ri) < 1e-9 ? 'hl' : '' }, [si(r, 'Ω'), si(E / (Ri + r), 'A'), si(Pof(r), 'W'), num(r / (Ri + r) * 100, 3) + ' %'].map(t => el('td', { text: t })))))
      ]));
    }
    draw();
  }

  /* ================================================================
     Figur 7: måling av effekt
     ================================================================ */
  function meterFigure(host) {
    const f = EV.figure('Måle effekt: wattmeter eller voltmeter og amperemeter', 'Instrumentene påvirker kretsen litt. Her har amperemeteret 0,5 Ω og voltmeteret 10 kΩ, som et enkelt analogt instrument. Se hvilken kobling som gir minst feil.');
    const U0 = 12, Ra = 0.5, Rv = 10000;
    let mode = 'strom', R = 10;
    const s = svg('svg', { viewBox: '0 0 600 230', class: 'fig', role: 'img', 'aria-label': 'Koblingsskjema for effektmåling' });
    const dyn = svg('g'); s.appendChild(dyn);
    const outs = { Pt: v(''), Pm: v(''), err: v('') };
    const ctrls = el('div', { class: 'controls' }, [
      EV.segmented([{ value: 'watt', label: 'Wattmeter' }, { value: 'strom', label: 'Strømriktig' }, { value: 'spenning', label: 'Spenningsriktig' }], mode, x => { mode = x; draw(); }),
      EV.slider({ label: 'Lastresistans R', min: 0.5, max: 100000, log: true, value: R, unit: 'Ω', oninput: x => { R = x; draw(); } }).el,
      el('div', { class: 'stats' }, [EV.stat('Riktig effekt i lasten', outs.Pt), EV.stat('Det instrumentene gir', outs.Pm, 'hi'), EV.stat('Målefeil', outs.err)])
    ]);
    const note = el('p', { class: 'small calc' });
    f.append(el('div', { class: 'fig-grid' }, [el('div', {}, [s, note]), ctrls]));
    host.appendChild(f);
    function draw() {
      let Pt, Pm, txtN;
      EV.clear(dyn);
      const yT = 50, yB = 190;
      dyn.append(Y.battery(60, 120, num(U0) + ' V'), Y.wire([[60, 115], [60, yT], [130, yT]]), Y.wire([[60, 125], [60, yB], [480, yB], [480, 146]]), Y.resistor(480, 120, false, 'R', si(R, 'Ω')));
      if (mode === 'watt') {
        const I = U0 / R; Pt = U0 * I; Pm = Pt;
        dyn.append(
          svg('rect', { x: 230, y: 20, width: 200, height: 140, rx: 10, fill: 'none', stroke: 'var(--accent)', 'stroke-dasharray': '6 5' }),
          txt(330, 14, 'wattmeter', 'font-size:12px;fill:var(--accent)', 'middle'),
          Y.wire([[130, yT], [262, yT]]), svg('rect', { x: 262, y: yT - 9, width: 76, height: 18, rx: 4, fill: 'var(--surface)', stroke: 'var(--accent)', 'stroke-width': 2 }),
          txt(300, yT + 5, 'strømspole', 'font-size:11px', 'middle'), Y.wire([[338, yT], [480, yT], [480, 94]]),
          Y.wire([[400, yT], [400, 95]]), svg('rect', { x: 391, y: 95, width: 18, height: 50, rx: 4, fill: 'var(--surface)', stroke: 'var(--accent)', 'stroke-width': 2 }),
          Y.wire([[400, 145], [400, yB]]), Y.dot(400, yT), Y.dot(400, yB), txt(388, 125, 'spenningsspole', 'font-size:11px', 'end')
        );
        txtN = 'Strømspolen står i <b>serie</b> med lasten, spenningsspolen <b>parallelt</b>. Instrumentet multipliserer U og I selv og viser effekten direkte.';
      } else if (mode === 'strom') {
        const I = U0 / (Ra + R); Pt = I * I * R; Pm = U0 * I;
        dyn.append(Y.wire([[130, yT], [264, yT]]), meter(280, yT, 'A'), Y.wire([[296, yT], [480, yT], [480, 94]]),
          Y.wire([[160, yT], [160, 104]]), meter(160, 120, 'V'), Y.wire([[160, 136], [160, yB]]), Y.dot(160, yT), Y.dot(160, yB));
        txtN = `Amperemeteret måler riktig strøm, men voltmeteret måler også spenningsfallet over amperemeteret. Feilen er omtrent R<sub>A</sub>/R. Bruk denne koblingen når <b>R er stor</b>.`;
      } else {
        const Rp = R * Rv / (R + Rv), I = U0 / (Ra + Rp), Ul = I * Rp; Pt = Ul * Ul / R; Pm = Ul * I;
        dyn.append(Y.wire([[130, yT], [214, yT]]), meter(230, yT, 'A'), Y.wire([[246, yT], [480, yT], [480, 94]]),
          Y.wire([[400, yT], [400, 104]]), meter(400, 120, 'V'), Y.wire([[400, 136], [400, yB]]), Y.dot(400, yT), Y.dot(400, yB));
        txtN = `Voltmeteret måler riktig spenning over lasten, men amperemeteret måler også strømmen gjennom voltmeteret. Feilen er omtrent R/R<sub>V</sub>. Bruk denne koblingen når <b>R er liten</b>.`;
      }
      const err = (Pm - Pt) / Pt * 100;
      outs.Pt.textContent = si(Pt, 'W'); outs.Pm.textContent = si(Pm, 'W'); outs.err.textContent = (err >= 0 ? '+' : '') + num(err, 3) + ' %';
      note.innerHTML = txtN;
    }
    draw();
  }

  /* ================================================================
     Labb: strøm-spenningsmetoden og effekttilpasning
     ================================================================ */
  function labSection(host) {
    const E = 10, Ri = 100;
    host.appendChild(el('p', { html: `Kilden er et batteri med E = ${E} V og en indre resistans på ${Ri} Ω (samme tall som eksempelet i boka). Batteriet er låst. Motstanden R<sub>y</sub> kan du klikke på og endre. Mål U og I, og regn ut effekten med P = U·I.` }));
    const C = EV.circuit()
      .add('battery', [2, 6], [2, 2], { E, Ri, fixed: true }, 'B1')
      .wire([2, 2], [2, 1], [13, 1], [13, 3])
      .add('resistor', [13, 3], [13, 5], { R: 50, Pmax: 1 }, 'Ry')
      .wire([13, 5], [13, 7], [2, 7], [2, 6]);
    const h = el('div'); host.appendChild(h);
    const both = (c, U, I) => c.shows('voltmeter', U, 0.01) && c.shows('ammeter', I, 0.01);
    new EV.Bench(h, {
      cols: 16, rows: 8, circuit: C.done(),
      tools: ['select', 'wire', 'resistor', 'voltmeter', 'ammeter', 'delete'],
      tasks: [
        { text: 'Mål <b>spenningen over R<sub>y</sub></b> og <b>strømmen gjennom den</b> med R<sub>y</sub> = 50 Ω. Hvor stor er effekten?', hint: 'Voltmeteret over motstanden, amperemeteret i serie (slett en ledningsbit og sett det inn). Svaret er P = U·I ≈ 222 mW.', check: c => both(c, E * 50 / 150, E / 150) },
        { text: 'Finn den R<sub>y</sub> som gir <b>størst effekt</b> i motstanden, og mål U og I der.', hint: 'Effekttilpasning: R<sub>y</sub> = R<sub>i</sub>. Da får lasten halvparten av ems: 5 V og 50 mA, altså 250 mW.', check: c => both(c, E / 2, E / (2 * Ri)) },
        { text: 'Sett R<sub>y</sub> = 300 Ω og mål U og I. Hvor stor er virkningsgraden nå?', hint: 'U = 7,5 V og I = 25 mA. η = U<sub>k</sub>/E = 7,5/10 = 75 %, men effekten i lasten er bare 188 mW.', check: c => both(c, E * 300 / 400, E / 400) },
        { text: 'Mål <b>ems</b>: koble fra lasten og mål spenningen over batteriet.', hint: 'Uten strøm faller det ingen spenning over R<sub>i</sub>, så voltmeteret viser E.', check: c => c.shows('voltmeter', E, 0.005) && c.readings('ammeter').every(x => Math.abs(x.r.reading) < 1e-6) }
      ]
    });
    host.appendChild(EV.callout('aha', 'Hva lærte du?', 'Ved R<sub>y</sub> = R<sub>i</sub> får lasten mest effekt, men like mye effekt blir til varme inne i kilden. Virkningsgraden er bare 50 %. Med R<sub>y</sub> = 300 Ω er effekten litt lavere, men virkningsgraden er 75 %.'));
  }

  /* ================================================================
     Oppgaver
     ================================================================ */
  const R = EV.rnd;
  const GEN = [
    { id: 'effekt', title: 'Effekt fra U og I', gen() {
      const U = R.pick([12, 24, 48, 230]), I = R.pick([0.5, 1.2, 2.5, 4, 6.5, 8, 10]);
      return { q: `Et apparat på <b>${U} V</b> trekker <b>${num(I)} A</b>. Hvor stor effekt bruker det, og hvor stor er resistansen?`,
        ask: [{ label: 'P', unit: 'W', value: U * I }, { label: 'R', unit: 'Ω', value: U / I }],
        solution: EV.steps([`P = U·I = ${U}·${num(I)} = <b>${si(U * I, 'W')}</b>`, `R = U/I = ${U}/${num(I)} = <b>${si(U / I, 'Ω')}</b>`]) };
    } },
    { id: 'i2r', title: 'P = I²·R', gen() {
      const I = R.pick([0.2, 0.5, 1.5, 2, 3, 5]), Rr = R.e12(1, 220);
      return { q: `Det går <b>${num(I)} A</b> gjennom en motstand på <b>${si(Rr, 'Ω')}</b>. Hvor stor effekt utvikles i den?`,
        ask: [{ label: 'P', unit: 'W', value: I * I * Rr }],
        solution: EV.steps([`P = I²·R = ${num(I)}²·${num(Rr)} = <b>${si(I * I * Rr, 'W')}</b>`]) };
    } },
    { id: 'u2r', title: 'Lavere spenning', gen() {
      const Pn = R.pick([500, 1000, 1500, 2000, 3000]), U = R.pick([207, 210, 220, 240, 253]);
      const Rr = 230 * 230 / Pn, P = U * U / Rr;
      return { q: `En ovn er merket <b>${Pn} W, 230 V</b>. Hvor stor effekt gir den hvis spenningen bare er <b>${U} V</b>? (Regn med at resistansen er konstant.)`,
        ask: [{ label: 'R', unit: 'Ω', value: Rr }, { label: 'P', unit: 'W', value: P }],
        solution: EV.steps([`R = U<sub>n</sub>²/P<sub>n</sub> = 230²/${Pn} = <b>${si(Rr, 'Ω')}</b>`, `P = U²/R = ${U}²/${num(Rr, 4)} = <b>${si(P, 'W')}</b>`, `Eller raskere: P = P<sub>n</sub>·(U/U<sub>n</sub>)² = ${Pn}·(${U}/230)²`]) };
    } },
    { id: 'kostnad', title: 'Strømregning', gen() {
      const P = R.pick([60, 400, 800, 1200, 2000, 2500]), h = R.pick([2, 3, 5, 8, 10]), d = R.pick([7, 30, 31]), pris = R.pick([0.9, 1.25, 1.5, 2.1]);
      const W = P / 1000 * h * d;
      return { q: `Et apparat på <b>${P} W</b> står på <b>${h} timer</b> hver dag i <b>${d} døgn</b>. Strømprisen er <b>${num(pris)} kr/kWh</b>. Hvor mye energi brukes, og hva koster det?`,
        ask: [{ label: 'W', unit: 'kWh', value: W }, { label: 'Kostnad', unit: 'kr', value: W * pris }],
        solution: EV.steps([`P = ${P} W = ${num(P / 1000)} kW, t = ${h}·${d} = ${h * d} h`, `W = P·t = ${num(P / 1000)}·${h * d} = <b>${num(W, 4)} kWh</b>`, `Kostnad = ${num(W, 4)}·${num(pris)} = <b>${num(W * pris, 4)} kr</b>`]) };
    } },
    { id: 'joule', title: 'Energi i joule og kWh', gen() {
      const P = R.pick([5, 60, 750, 1500]), min = R.pick([10, 20, 45, 90]);
      const J = P * min * 60;
      return { q: `Et apparat på <b>${P} W</b> står på i <b>${min} minutter</b>. Hvor mye energi er det i joule og i kWh?`,
        ask: [{ label: 'W', unit: 'J', value: J }, { label: 'W', unit: 'kWh', value: J / 3.6e6 }],
        solution: EV.steps([`t = ${min}·60 = ${min * 60} s`, `W = P·t = ${P}·${min * 60} = <b>${si(J, 'J')}</b>`, `1 kWh = 3,6·10⁶ J, så W = ${num(J)}/3 600 000 = <b>${num(J / 3.6e6, 4)} kWh</b>`]) };
    } },
    { id: 'kabeltap', title: 'Tap i kabel', gen() {
      const I = R.pick([6, 10, 13, 16, 20]), len = R.pick([10, 15, 25, 40]), A = R.pick([1.5, 2.5, 4]);
      const Rl = 0.0175 * 2 * len / A;
      return { q: `En kobberkabel (ρ = 0,0175 Ω·mm²/m) på <b>${num(A)} mm²</b> er <b>${len} m</b> lang og fører <b>${I} A</b>. Finn resistansen i kabelen (tur og retur) og effekttapet.`,
        ask: [{ label: 'R<sub>l</sub>', unit: 'Ω', value: Rl }, { label: 'P<sub>t</sub>', unit: 'W', value: I * I * Rl }],
        solution: EV.steps([`R<sub>l</sub> = ρ·2l/A = 0,0175·2·${len}/${num(A)} = <b>${si(Rl, 'Ω')}</b>`, `P<sub>t</sub> = I²·R<sub>l</sub> = ${I}²·${num(Rl, 4)} = <b>${si(I * I * Rl, 'W')}</b>`]) };
    } },
    { id: 'tetthet', title: 'Strømtetthet', gen() {
      const I = R.pick([10, 16, 25, 32, 63]), A = R.pick([1.5, 2.5, 4, 6, 10, 16]);
      return { q: `En leder på <b>${num(A)} mm²</b> fører <b>${I} A</b>. Hvor stor er strømtettheten?`,
        ask: [{ label: 'J', unit: 'A/mm²', value: I / A }],
        solution: EV.steps([`J = I/A = ${I}/${num(A)} = <b>${num(I / A, 3)} A/mm²</b>`, 'Ikke bland J for strømtetthet med J for joule.']) };
    } },
    { id: 'eta', title: 'Virkningsgrad', gen() {
      const Pin = R.pick([1500, 2200, 4000, 7500]), eta = R.pick([0.75, 0.8, 0.85, 0.9, 0.92]);
      return { q: `En motor tar opp <b>${si(Pin, 'W')}</b> fra nettet og har virkningsgrad <b>${num(eta * 100)} %</b>. Hvor stor effekt gir den på akselen, og hvor stort er tapet?`,
        ask: [{ label: 'P<sub>nytte</sub>', unit: 'W', value: Pin * eta }, { label: 'P<sub>tap</sub>', unit: 'W', value: Pin * (1 - eta) }],
        solution: EV.steps([`P<sub>nytte</sub> = η·P<sub>tilført</sub> = ${num(eta)}·${Pin} = <b>${si(Pin * eta, 'W')}</b>`, `P<sub>tap</sub> = ${Pin} − ${num(Pin * eta)} = <b>${si(Pin * (1 - eta), 'W')}</b> (blir varme)`]) };
    } },
    { id: 'kjede', title: 'Samlet virkningsgrad', gen() {
      const e1 = R.pick([0.85, 0.88, 0.9, 0.93]), e2 = R.pick([0.9, 0.95, 0.97]), e3 = R.pick([0.6, 0.7, 0.75, 0.8]), Pout = R.pick([1000, 2000, 3000]);
      const eta = e1 * e2 * e3;
      return { q: `En pumpe skal gi <b>${Pout} W</b> nyttig effekt. Motoren har η = ${num(e1)}, giret η = ${num(e2)} og pumpa η = ${num(e3)}. Hva er den samlede virkningsgraden, og hvor mye effekt må tas fra nettet?`,
        ask: [{ label: 'η', unit: '', value: eta }, { label: 'P<sub>tilført</sub>', unit: 'W', value: Pout / eta }],
        solution: EV.steps([`η = η₁·η₂·η₃ = ${num(e1)}·${num(e2)}·${num(e3)} = <b>${num(eta, 3)}</b>`, `P<sub>tilført</sub> = P<sub>nytte</sub>/η = ${Pout}/${num(eta, 4)} = <b>${si(Pout / eta, 'W')}</b>`]) };
    } },
    { id: 'vann', title: 'Varme opp vann', gen() {
      const V = R.pick([1, 1.5, 2, 50, 100, 200]), t1 = R.pick([5, 10, 15]), t2 = V > 10 ? R.pick([60, 65, 70]) : 100, P = V > 10 ? R.pick([2000, 3000]) : R.pick([1800, 2000, 2200]), eta = R.pick([0.85, 0.9, 0.95]);
      const W = 4190 * V * (t2 - t1), t = W / (P * eta);
      return { q: `<b>${num(V)} liter</b> vann skal varmes fra ${t1} °C til ${t2} °C med et element på <b>${P} W</b>. Virkningsgraden er ${num(eta * 100)} %. Hvor mye varme trengs, og hvor lang tid tar det? (c = 4190 J/(kg·°C))`,
        ask: [{ label: 'W', unit: 'J', value: W }, { label: 't', unit: 's', value: t }],
        solution: EV.steps([`W = c·m·Δt = 4190·${num(V)}·${t2 - t1} = <b>${si(W, 'J')}</b>`, `t = W/(P·η) = ${num(W)}/(${P}·${num(eta)}) = <b>${num(t, 4)} s</b> ≈ ${num(t / 60, 3)} min`]) };
    } },
    { id: 'tilpasning', title: 'Maks effekt i last', gen() {
      const E = R.pick([6, 10, 12, 24]), Ri = R.e12(1, 470);
      return { q: `En kilde har E = <b>${E} V</b> og R<sub>i</sub> = <b>${si(Ri, 'Ω')}</b>. Hvilken last gir størst effekt, og hvor stor blir den? Hva er virkningsgraden da?`,
        ask: [{ label: 'R<sub>y</sub>', unit: 'Ω', value: Ri }, { label: 'P<sub>maks</sub>', unit: 'W', value: E * E / (4 * Ri) }, { label: 'η', unit: '%', value: 50 }],
        solution: EV.steps([`Effekttilpasning: R<sub>y</sub> = R<sub>i</sub> = <b>${si(Ri, 'Ω')}</b>`, `P<sub>maks</sub> = E²/(4·R<sub>i</sub>) = ${E}²/(4·${num(Ri)}) = <b>${si(E * E / (4 * Ri), 'W')}</b>`, `Halve effekten går tapt i kilden: η = <b>50 %</b>`]) };
    } }
  ];

  /* ================================================================
     Kapittelet
     ================================================================ */
  function render(main, ch) {
    EV.chapterPage(main, ch, [
      { id: 'energi', kicker: '4.1', title: 'Energi og effekt', render(s) {
        s.append(
          el('p', { html: '<b>Energi (W)</b> er evnen til å gjøre et arbeid. Enheten er joule (J), og 1 J = 1 Ws. <b>Effekt (P)</b> er hvor fort energien brukes, altså energi per tid. Enheten er watt (W).' }),
          EV.formula('W = P · t &nbsp;&nbsp;&nbsp;&nbsp; P = U · I', 'Med P i kW og t i timer får du energien i kWh. 1 kWh = 3,6 MJ.'),
          el('p', { html: 'Kombinerer du med Ohms lov, får du to formler til. De er nyttige når du bare kjenner to av størrelsene:' }),
          EV.formula('P = I² · R = U² / R')
        );
        powerFigure(s);
        s.append(EV.callout('tip', 'Merkeskiltet', 'Et apparat merket «2000 W, 230 V» gir 2000 W bare ved 230 V. Ved 207 V blir effekten (207/230)² = 81 %, altså 1620 W, fordi resistansen er den samme. (Dette gjelder rene varmeelementer. Motorer og elektronikk oppfører seg annerledes.)'));
        costFigure(s);
        s.append(EV.callout('trap', 'Effekt eller energi?', 'kW er effekt, kWh er energi. «Ovnen bruker 1 kW» sier hvor fort den bruker energi. «Ovnen brukte 8 kWh i natt» sier hvor mye. Det er kWh du betaler for.'));
      } },
      { id: 'tap', kicker: '4.2', title: 'Effekttap i ledninger og strømtetthet', render(s) {
        s.append(
          el('p', { html: 'All strøm som går gjennom en leder, gir varme: P<sub>t</sub> = I²·R<sub>l</sub>. Fordi strømmen står i <b>andre potens</b>, betyr den mye. Dobbel strøm gir fire ganger så stort tap.' }),
          el('p', { html: '<b>Strømtetthet</b> er hvor mye strøm som går per mm² av lederen: J = I/A. Høy strømtetthet gir mye varme i et lite volum. Derfor må tverrsnittet økes når strømmen øker.' })
        );
        cableFigure(s);
        s.append(
          EV.callout('aha', 'Derfor bruker kraftnettet høy spenning', 'Prøv 1000 W med 12 V og med 230 V i figuren. Med 12 V er strømmen 19 ganger større, og tapet blir 19² ≈ 370 ganger større. Kraftlinjer går derfor på 132–420 kV, og spenningen transformeres ned nær forbrukerne.'),
          EV.callout('note', 'Dimensjonering i praksis', 'Hvor stor strøm en kabel tåler, avhenger også av forlegningsmåte, omgivelsestemperatur og hvor mange kabler som ligger sammen. I installasjoner brukes tabellene i NEK 400. Her ser vi bare på fysikken bak.')
        );
      } },
      { id: 'virkningsgrad', kicker: '4.3', title: 'Virkningsgrad', render(s) {
        s.append(
          el('p', { html: 'Ingen maskin gir ut all energien den får inn. <b>Virkningsgraden</b> η (eta) er forholdet mellom det du får ut og det du putter inn:' }),
          EV.formula('η = P<sub>nytte</sub> / P<sub>tilført</sub> = W<sub>2</sub> / W<sub>1</sub>', 'η er alltid mindre enn 1 (eller 100 %). Resten blir til varme.')
        );
        efficiencyFigure(s);
      } },
      { id: 'varme', kicker: '4.4', title: 'Varme', render(s) {
        s.append(
          el('p', { html: 'For å varme opp et stoff trengs en varmemengde som avhenger av massen, temperaturøkningen og stoffet:' }),
          EV.formula('W = c · m · (t<sub>2</sub> − t<sub>1</sub>)', 'c = spesifikk varmekapasitet. Vann: c ≈ 4,19 kJ/(kg·°C), og 1 liter ≈ 1 kg.'),
          EV.callout('book', 'Boka s. 52', 'Boka kaller c for «spesifikk varmemengde». Det vanlige navnet er <b>spesifikk varmekapasitet</b>. Det er samme størrelse.')
        );
        heatFigure(s);
        s.append(
          el('h3', { text: 'Varmetransport' }),
          el('ul', {}, [
            el('li', { html: '<b>Varmeledning:</b> varmen vandrer gjennom faste stoffer, for eksempel fra et varmeelement ut i metallet rundt.' }),
            el('li', { html: '<b>Konveksjon:</b> luft eller væske strømmer og tar med seg varmen. Panelovner varmer rommet mest på denne måten.' }),
            el('li', { html: '<b>Stråling:</b> elektromagnetisk stråling, som kan gå gjennom vakuum. Slik varmer sola jorda og en varmelampe huden din.' })
          ])
        );
      } },
      { id: 'tilpasning', kicker: '4.5', title: 'Effekttilpasning', render(s) {
        s.append(
          el('p', { html: 'I kapittel 3 så vi at en kilde har indre resistans. Hvilken last gir mest effekt? Er R<sub>y</sub> liten, blir strømmen stor, men spenningen liten. Er R<sub>y</sub> stor, er det motsatt. Maksimum ligger midt imellom:' }),
          EV.formula('R<sub>y</sub> = R<sub>i</sub> &nbsp;gir&nbsp; P<sub>maks</sub> = E² / (4·R<sub>i</sub>)')
        );
        matchFigure(s);
        s.append(
          EV.callout('book', 'Boka s. 51', 'Tabellen i boka er avrundet for grovt. Med E = 10 V og R<sub>i</sub> = 100 Ω er riktige verdier <b>222 mW</b> ved R<sub>y</sub> = 50 Ω og <b>247 mW</b> ved R<sub>y</sub> = 125 Ω, ikke 225 og 242. Konklusjonen står: maks effekt ved R<sub>y</sub> = R<sub>i</sub>. Tabellen over figuren regner riktig.'),
          EV.callout('trap', 'Bare 50 % virkningsgrad', 'Ved effekttilpasning går like mye effekt tapt i kilden som lasten får. Det brukes i elektronikk og signaloverføring, for eksempel antenner og høyttalere, men <b>aldri i kraftnett</b>. Der vil vi ha R<sub>y</sub> mye større enn R<sub>i</sub>, så nesten all energi kommer fram.')
        );
      } },
      { id: 'maling', kicker: '4.6', title: 'Måling av effekt og energi', render(s) {
        s.append(
          el('ul', {}, [
            el('li', { html: '<b>Wattmeter:</b> strømspolen kobles i <b>serie</b> med lasten og spenningsspolen <b>parallelt</b>. Det viser effekten direkte.' }),
            el('li', { html: '<b>Strøm-spenningsmetoden:</b> mål U og I hver for seg og regn P = U·I. Instrumentene har egen resistans, så det har betydning hvor du setter voltmeteret.' }),
            el('li', { html: '<b>Energimåler:</b> måler energien (kWh) over tid. Det er det strømmåleren i sikringsskapet gjør.' })
          ])
        );
        meterFigure(s);
        s.append(EV.callout('book', 'Boka s. 54–55', 'Boka viser en induksjonsmåler med roterende skive. I Norge er disse byttet ut med smarte strømmålere (AMS). Prinsippet med strømspole i serie og spenningsspole parallelt gjelder fortsatt for wattmeteret.'));
      } },
      { id: 'labb', kicker: 'Labb', title: 'Mål effekt og finn effekttilpasningen', kind: 'lab', render: labSection },
      { id: 'fallgruver', kicker: 'Fallgruver', title: 'Dette går ofte galt', render(s) {
        s.appendChild(EV.traps([
          ['Enheter for energi', 'Med P i W og t i sekunder får du joule. Med P i kW og t i timer får du kWh. Ikke bland: 1 kWh = 3 600 000 J.'],
          ['Minutter', 'Gjør om minutter til timer (÷ 60) eller sekunder (· 60) før du regner. 20 minutter er 1/3 time, ikke 0,2.'],
          ['Riktig spenning i U²/R', 'Bruk spenningen <b>over den motstanden</b> du regner på, ikke nødvendigvis kildespenningen.'],
          ['Kvadratet', 'P = I²·R og P = U²/R: dobbel strøm eller spenning gir <b>fire</b> ganger effekt, ikke dobbel.'],
          ['Kabellengde', 'Strømmen går tur og retur, så lengden i R = ρ·l/A er 2 × kabellengden.'],
          ['To ulike J', 'J for strømtetthet (A/mm²) og J for joule er to helt forskjellige ting.'],
          ['Virkningsgrad i flere ledd', 'Multipliser virkningsgradene. 90 % og 90 % blir 81 %, ikke 80 % eller 90 %.'],
          ['Effekttilpasning er ikke målet i kraftnett', 'Maks effekt i lasten gir bare 50 % virkningsgrad. Kraftnett er bygget for høy virkningsgrad, ikke for maks effekt.']
        ]));
      } },
      { id: 'oppgaver', kicker: 'Øving', title: 'Regneoppgaver', render(s) {
        const q = el('div'); s.appendChild(q);
        new EV.Quiz(q, { key: 'kap4', generators: GEN });
      } },
      { id: 'formler', kicker: 'Oppsummering', title: 'Formler i kapittel 4', render(s) {
        s.append(EV.formulaTable([
          ['Energi', 'W = U·I·t = P·t', 'J (Ws), kWh'],
          ['Effekt', 'P = W/t = U·I', 'W'],
          ['Effekt via resistans', 'P = I²·R = U²/R', 'W'],
          ['Effekttap i ledninger', 'P<sub>t</sub> = I²·R<sub>l</sub>', 'W'],
          ['Strømtetthet', 'J = I/A', 'A/mm²'],
          ['Virkningsgrad', 'η = P<sub>nytte</sub>/P<sub>tilført</sub> = W<sub>2</sub>/W<sub>1</sub>', '–'],
          ['Flere ledd', 'η = η<sub>1</sub>·η<sub>2</sub>·η<sub>3</sub> …', '–'],
          ['Avgitt energi', 'W<sub>2</sub> = P·t·η', 'J'],
          ['Varmemengde', 'W = c·m·(t<sub>2</sub> − t<sub>1</sub>)', 'J'],
          ['Maks effekt i last', 'R<sub>y</sub> = R<sub>i</sub> gir P<sub>maks</sub> = E²/(4·R<sub>i</sub>)', 'W'],
          ['Driftskostnad', 'kostnad = P·t·energipris', 'kr']
        ]), el('p', { class: 'small muted', html: 'Omregning: 1 J = 1 Ws = 1 Nm. 1 kWh = 3600 kJ = 3,6 MJ.' }));
      } }
    ]);
  }

  EV.registerChapter('kap4', {
    generators: GEN,
    lead: 'Hvor mye energi bruker et apparat, og hvor blir det av? Her regner du effekt, strømregning, tap i kabler, virkningsgrad og varme, og finner lasten som får mest effekt.',
    question: 'Hvorfor går kraftlinjer på hundretusenvis av volt, og hvorfor er ikke maks effekt det samme som best utnyttelse?',
    render
  });
})(window.EV);
