/* Automasjon – isometrisk tegning av anlegget.
   Hvert område har en bygning på sin tomt. Bygningen går fra byggeplass til
   ferdig anlegg med lys og bevegelse etter hvor mange oppdrag som er løst.
   EV.AUT.iso.anlegg(fremgang) → <svg> med hele anlegget (fremgang: {omradeId: 0–1})
   EV.AUT.iso.bygning(bygg, p) → <svg> med én bygning. */
(function (EV) {
  'use strict';
  const A = EV.AUT, sv = EV.svg;
  const U = 13, C = Math.cos(Math.PI / 6), S = 0.5;
  const P = (x, y, z) => [(x - y) * C * U, (x + y) * S * U - (z || 0) * U];
  const pts = arr => arr.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');

  const COL = {
    top: '#4a4494', left: '#2e2a66', right: '#24204f',
    top2: '#5d57b0', left2: '#38337a', right2: '#2b2760',
    steel: ['#9aa3c7', '#6c7399', '#545a80'],
    glow: '#ffc65c', led: '#5ee08a', ledR: '#ff6b6b', blue: '#7fb0ff', violet: '#a59cff',
    ground: '#1f1c45', lot: '#29255a', lotDone: '#2f2b68', road: '#17153a'
  };

  function poly(p, fill, cls, extra) { return sv('polygon', Object.assign({ points: pts(p), fill, class: cls || null }, extra || {})); }
  /** Boks med topp, venstre (+y) og høyre (+x) side */
  function box(x, y, z, w, d, h, c, cls) {
    c = c || [COL.top, COL.left, COL.right];
    const g = sv('g', { class: cls || null });
    g.appendChild(poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], c[1]));
    g.appendChild(poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], c[2]));
    g.appendChild(poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], c[0]));
    return g;
  }
  /** Stående sylinder */
  function cyl(cx, cy, z, r, h, c, cls) {
    c = c || COL.steel;
    const [sx, sb] = P(cx, cy, z), st = P(cx, cy, z + h)[1];
    const rx = r * Math.SQRT2 * C * U, ry = r * Math.SQRT2 * S * U;
    const g = sv('g', { class: cls || null });
    g.appendChild(sv('path', { d: `M${sx - rx},${sb} L${sx - rx},${st} L${sx + rx},${st} L${sx + rx},${sb} A${rx},${ry} 0 0 1 ${sx - rx},${sb} Z`, fill: c[1] }));
    g.appendChild(sv('path', { d: `M${sx},${st} L${sx + rx},${st} L${sx + rx},${sb} A${rx},${ry} 0 0 1 ${sx},${sb + ry} Z`, fill: c[2] }));
    g.appendChild(sv('ellipse', { cx: sx, cy: st, rx, ry, fill: c[0] }));
    return g;
  }
  function line(a, b, stroke, w, cls, dash) { return sv('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke, 'stroke-width': w || 1.5, 'stroke-linecap': 'round', class: cls || null, 'stroke-dasharray': dash || null }); }
  function dot(p, r, fill, cls) { return sv('circle', { cx: p[0], cy: p[1], r, fill, class: cls || null }); }
  /** Vinduer på venstre side (+y-flaten) av en boks */
  function winL(x, y, z, w, n, rows, h, lit) {
    const out = [];
    for (let rr = 0; rr < rows; rr++) for (let i = 0; i < n; i++) {
      const x0 = x + (i + 0.25) * w / n, x1 = x0 + 0.5 * w / n, z0 = z + 0.3 + rr * h, z1 = z0 + h * 0.55;
      out.push(poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)], lit ? COL.glow : '#1a1840', lit ? 'aut-win' : null));
    }
    return out;
  }
  function winR(x, y, z, d, n, rows, h, lit) {
    const out = [];
    for (let rr = 0; rr < rows; rr++) for (let i = 0; i < n; i++) {
      const y0 = y + (i + 0.25) * d / n, y1 = y0 + 0.5 * d / n, z0 = z + 0.3 + rr * h, z1 = z0 + h * 0.55;
      out.push(poly([P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1)], lit ? COL.glow : '#16143a', lit ? 'aut-win' : null));
    }
    return out;
  }
  function pipe(a, b, done) {
    const g = sv('g');
    g.appendChild(line(a, b, '#8790b8', 3.2));
    if (done) g.appendChild(line(a, b, COL.blue, 1.4, 'aut-flow', '3 5'));
    return g;
  }

  /* ---------- Bygningene. (x, y) er tomtens hjørne, tomten er 4 × 4. k = høydefaktor ---------- */
  const B = {
    verksted(x, y, k, done) {
      const h = 1.8 * k, out = [box(x + 0.5, y + 0.6, 0, 3, 2.8, h)];
      // saltak
      const z = h, rid = z + 0.9 * k;
      out.push(poly([P(x + 0.5, y + 3.4, z), P(x + 3.5, y + 3.4, z), P(x + 3.5, y + 2, rid), P(x + 0.5, y + 2, rid)], COL.left2));
      out.push(poly([P(x + 3.5, y + 0.6, z), P(x + 3.5, y + 3.4, z), P(x + 3.5, y + 2, rid)], COL.right));
      out.push(poly([P(x + 0.5, y + 0.6, z), P(x + 3.5, y + 0.6, z), P(x + 3.5, y + 2, rid), P(x + 0.5, y + 2, rid)], COL.top2));
      out.push(poly([P(x + 1.2, y + 3.4, 0), P(x + 2.2, y + 3.4, 0), P(x + 2.2, y + 3.4, 1.3 * k), P(x + 1.2, y + 3.4, 1.3 * k)], '#191636'));
      out.push(...winR(x + 3.5, y + 0.6, 0, 2.8, 2, 1, 1.1 * k, done));
      // gult/svart sikkerhetsskilt
      out.push(poly([P(x + 2.6, y + 3.4, 0.9 * k), P(x + 3.2, y + 3.4, 0.9 * k), P(x + 2.9, y + 3.4, 1.4 * k)], '#ffc65c'));
      return out;
    },
    tank(x, y, k, done) {
      const out = [box(x + 0.6, y + 0.6, 0, 2.8, 2.8, 0.2, [COL.top2, COL.left2, COL.right2])];
      out.push(cyl(x + 2, y + 2, 0.2, 1.2, 2.6 * k));
      if (done) {
        const [sx] = P(x + 2, y + 2, 0), rx = 1.2 * Math.SQRT2 * C * U;
        const top = P(x + 2, y + 2, 0.2 + 2.6 * k)[1], bot = P(x + 2, y + 2, 0.2)[1];
        const lvl = sv('rect', { x: sx + rx - 5, y: top + 4, width: 3, height: bot - top - 4, fill: '#1a1840', rx: 1.5 });
        const fill = sv('rect', { x: sx + rx - 5, y: top + (bot - top) * 0.45, width: 3, height: (bot - top) * 0.55, fill: COL.blue, class: 'aut-level', rx: 1.5 });
        out.push(lvl, fill);
      }
      out.push(box(x + 3.2, y + 1.4, 1.6 * k, 0.4, 0.4, 0.4, [COL.violet, '#6b62d6', '#5850b8']));
      out.push(pipe(P(x + 3.3, y + 2.8, 0.4), P(x + 4.2, y + 2.8, 0.4), done));
      return out;
    },
    pumpe(x, y, k, done) {
      const out = [box(x + 0.4, y + 1, 0, 3.2, 2, 0.25, [COL.top2, COL.left2, COL.right2])];
      out.push(box(x + 0.7, y + 1.4, 0.25, 1.4, 1.1, 0.9 * k, COL.steel));
      out.push(cyl(x + 2.9, y + 1.95, 0.25, 0.55, 1 * k, [COL.violet, '#6b62d6', '#5850b8']));
      if (done) { const c = P(x + 0.7, y + 2.5, 0.25 + 0.5 * k); out.push(sv('g', { class: 'aut-spin', style: `transform-origin:${c[0]}px ${c[1]}px` }, [line([c[0] - 4, c[1]], [c[0] + 4, c[1]], '#e8eaff', 1.4), line([c[0], c[1] - 4], [c[0], c[1] + 4], '#e8eaff', 1.4)])); }
      out.push(pipe(P(x + 2.9, y + 1.95, 0.3 + 1 * k), P(x + 2.9, y - 0.2, 0.3 + 1 * k), done));
      out.push(pipe(P(x + 3.4, y + 1.95, 0.6), P(x + 4.3, y + 1.95, 0.6), done));
      return out;
    },
    ventil(x, y, k, done) {
      const z = 0.9, out = [];
      out.push(box(x + 0.6, y + 1.8, 0, 0.3, 0.3, z, COL.steel), box(x + 3.1, y + 1.8, 0, 0.3, 0.3, z, COL.steel));
      out.push(pipe(P(x - 0.2, y + 1.95, z), P(x + 4.2, y + 1.95, z), done));
      out.push(box(x + 1.6, y + 1.6, z - 0.35, 0.8, 0.7, 0.7, [COL.top2, COL.left2, COL.right2]));
      out.push(line(P(x + 2, y + 1.95, z + 0.35), P(x + 2, y + 1.95, z + 0.35 + 0.8 * k), '#c7cbe6', 2));
      out.push(cyl(x + 2, y + 1.95, z + 0.35 + 0.8 * k, 0.6, 0.35, [COL.violet, '#6b62d6', '#5850b8']));
      if (done) out.push(dot(P(x + 2.6, y + 2.6, z + 1.4 * k), 2.2, COL.led, 'aut-blink'));
      return out;
    },
    varme(x, y, k, done) {
      const out = [];
      out.push(box(x + 0.8, y + 1.2, 0, 0.3, 1.6, 0.6, COL.steel), box(x + 2.9, y + 1.2, 0, 0.3, 1.6, 0.6, COL.steel));
      out.push(box(x + 0.4, y + 1.3, 0.6, 3.2, 1.4, 1.1 * k, [COL.top2, COL.left2, COL.right2]));
      for (let i = 0; i < 5; i++) out.push(line(P(x + 0.9 + i * 0.55, y + 2.7, 0.7), P(x + 0.9 + i * 0.55, y + 2.7, 0.5 + 1.1 * k), '#211d4d', 1));
      out.push(pipe(P(x + 1, y + 2, 0.6 + 1.1 * k), P(x + 1, y + 2, 2.4), done));
      out.push(pipe(P(x + 3.6, y + 2, 1), P(x + 4.3, y + 2, 1), done));
      if (done) out.push(sv('path', { d: (() => { const p = P(x + 1, y + 2, 2.6); return `M${p[0]},${p[1]} q-4,-6 0,-11 q4,-5 0,-10`; })(), stroke: '#e8eaff', 'stroke-width': 1.4, fill: 'none', class: 'aut-steam', opacity: 0.7 }));
      return out;
    },
    tavle(x, y, k, done) {
      const h = 2.2 * k, out = [box(x + 0.8, y + 2, 0, 2.6, 0.9, h)];
      out.push(line(P(x + 2.1, y + 2.9, 0.1), P(x + 2.1, y + 2.9, h - 0.1), '#1a1840', 1.2));
      out.push(dot(P(x + 1.6, y + 2.9, h - 0.4), 1.8, done ? COL.led : '#3a3670', done ? 'aut-blink' : null));
      out.push(dot(P(x + 2.6, y + 2.9, h - 0.4), 1.8, done ? COL.glow : '#3a3670'));
      out.push(poly([P(x + 2.4, y + 2.9, 0.8), P(x + 3.0, y + 2.9, 0.8), P(x + 2.7, y + 2.9, 1.3)], '#ffc65c'));
      out.push(box(x + 0.6, y + 0.6, 0, 1.2, 0.8, 0.5, COL.steel));
      return out;
    },
    pls(x, y, k, done) {
      const h = 2.3 * k, out = [box(x + 0.6, y + 1.8, 0, 2.8, 1, h)];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
        const on = done && ((r * 7 + i * 3) % 4 !== 0);
        out.push(dot(P(x + 0.9 + i * 0.42, y + 2.8, h - 0.45 - r * 0.38), 1.3, on ? (i % 5 === 0 ? COL.glow : COL.led) : '#3a3670', on && (i + r) % 3 === 0 ? 'aut-blink' : null));
      }
      out.push(box(x + 0.8, y + 0.5, 0, 0.9, 0.7, 0.9 * k, COL.steel));
      return out;
    },
    pneu(x, y, k, done) {
      const out = [box(x + 0.4, y + 1.2, 0, 3.2, 1.8, 0.9, [COL.top2, COL.left2, COL.right2])];
      for (let i = 0; i < 3; i++) {
        out.push(box(x + 0.8 + i * 1, y + 1.6, 0.9, 0.6, 0.4, 0.4, COL.steel));
        out.push(box(x + 1.4 + i * 1, y + 1.7, 1.0, 0.25 + (done ? 0 : 0), 0.2, 0.2, [COL.violet, '#6b62d6', '#5850b8'], done ? 'aut-piston' : null));
      }
      out.push(cyl(x + 0.9, y + 0.5, 0, 0.45, 1.3 * k, [COL.violet, '#6b62d6', '#5850b8']));
      return out;
    },
    band(x, y, k, done) {
      const out = [];
      out.push(box(x + 0.4, y + 1.6, 0, 0.2, 0.9, 0.8, COL.steel), box(x + 3.4, y + 1.6, 0, 0.2, 0.9, 0.8, COL.steel));
      out.push(box(x - 0.2, y + 1.5, 0.8, 4.4, 1.1, 0.25, ['#2b2760', '#211d4d', '#1a1840']));
      if (done) {
        const g = sv('g', { class: 'aut-belt' });
        for (let i = 0; i < 3; i++) g.appendChild(box(x + 0.2 + i * 1.4, y + 1.75, 1.05, 0.6, 0.6, 0.5, ['#d9b27a', '#a8834f', '#8c6c40']));
        out.push(g);
      } else out.push(box(x + 1.6, y + 1.75, 1.05, 0.6, 0.6, 0.5 * k, ['#d9b27a', '#a8834f', '#8c6c40']));
      out.push(box(x + 2.4, y + 1.1, 0.8, 0.25, 0.25, 0.9 * k, [COL.violet, '#6b62d6', '#5850b8']));
      return out;
    },
    robot(x, y, k, done) {
      const out = [box(x + 0.3, y + 0.3, 0, 3.4, 3.4, 0.08, ['#ffc65c', '#c99a3a', '#a87f2e'])];
      out.push(box(x + 0.45, y + 0.45, 0.08, 3.1, 3.1, 0.02, [COL.ground, COL.ground, COL.ground]));
      out.push(cyl(x + 2, y + 2, 0.1, 0.55, 0.5, COL.steel));
      const base = P(x + 2, y + 2, 0.6), elb = P(x + 2.3, y + 1.6, 0.6 + 1.5 * k), tip = P(x + 3.1, y + 1.9, 0.6 + 1.1 * k);
      const arm = sv('g', { class: done ? 'aut-arm' : null, style: `transform-origin:${base[0]}px ${base[1]}px` }, [
        line(base, elb, '#ff9d4d', 5), line(elb, tip, '#ff9d4d', 4), dot(elb, 3, '#d9762e'), dot(tip, 2.2, '#e8eaff')
      ]);
      out.push(arm);
      if (done) out.push(dot(P(x + 0.5, y + 3.5, 1.2), 2, COL.led, 'aut-blink'));
      return out;
    },
    kontroll(x, y, k, done) {
      const h = 2.0 * k, out = [box(x + 0.5, y + 0.8, 0, 3, 2.6, h)];
      out.push(...winL(x + 0.5, y + 3.4, 0, 3, 3, 1, 1.3 * k, done));
      out.push(...winR(x + 3.5, y + 0.8, 0, 2.6, 2, 1, 1.3 * k, done));
      // antenne
      const a = P(x + 1.2, y + 1.5, h), b = P(x + 1.2, y + 1.5, h + 1.1 * k);
      out.push(line(a, b, '#c7cbe6', 1.4), dot(b, 2.2, done ? COL.ledR : '#3a3670', done ? 'aut-blink' : null));
      return out;
    },
    feil(x, y, k, done) {
      const out = [box(x + 0.8, y + 1, 0, 2.4, 2.2, 1.4 * k)];
      // Ex-skilt (gul trekant) på fronten
      out.push(poly([P(x + 1.4, y + 3.2, 0.35), P(x + 2.4, y + 3.2, 0.35), P(x + 1.9, y + 3.2, 0.35 + 1 * k)], '#ffc65c'));
      out.push(sv('text', { x: P(x + 1.9, y + 3.2, 0.6)[0], y: P(x + 1.9, y + 3.2, 0.6)[1], 'font-size': 5, 'font-weight': 700, 'text-anchor': 'middle', fill: '#191636', text: 'Ex' }));
      out.push(...winR(x + 3.2, y + 1, 0, 2.2, 2, 1, 1 * k, done));
      out.push(box(x + 3.3, y + 3.3, 0, 0.5, 0.5, 0.6, COL.steel));
      if (done) out.push(dot(P(x + 3.55, y + 3.55, 0.8), 1.8, COL.led, 'aut-blink'));
      return out;
    },
    kontor(x, y, k, done) {
      const h = 3.2 * k, out = [box(x + 0.7, y + 0.7, 0, 2.6, 2.6, h, [COL.top2, COL.left2, COL.right2])];
      out.push(...winL(x + 0.7, y + 3.3, 0, 2.6, 3, Math.max(1, Math.round(3 * k)), 1, done));
      out.push(...winR(x + 3.3, y + 0.7, 0, 2.6, 3, Math.max(1, Math.round(3 * k)), 1, done));
      if (done) { const f = P(x + 1.2, y + 1.2, h); out.push(line(f, [f[0], f[1] - 14], '#c7cbe6', 1.2), poly([[f[0], f[1] - 14], [f[0] + 8, f[1] - 11.5], [f[0], f[1] - 9]], '#e5372b')); }
      return out;
    }
  };

  /** Byggeplass: stiplet omriss, kjegle og en liten kran */
  function byggeplass(x, y) {
    const out = [];
    out.push(poly([P(x + 0.5, y + 0.5, 0), P(x + 3.5, y + 0.5, 0), P(x + 3.5, y + 3.5, 0), P(x + 0.5, y + 3.5, 0)], 'none', null, { stroke: '#7a73d6', 'stroke-width': 1, 'stroke-dasharray': '3 3' }));
    const c = P(x + 2.6, y + 2.6, 0);
    out.push(poly([[c[0] - 3, c[1]], [c[0] + 3, c[1]], [c[0], c[1] - 8]], '#ff8a3d'));
    out.push(line([c[0] - 1.7, c[1] - 3], [c[0] + 1.7, c[1] - 3], '#fff', 1));
    const k0 = P(x + 1, y + 1.2, 0), k1 = P(x + 1, y + 1.2, 3), k2 = P(x + 3, y + 1.2, 3);
    out.push(line(k0, k1, '#ffc65c', 1.6), line(k1, k2, '#ffc65c', 1.6), line(k2, [k2[0], k2[1] + 14], '#c7cbe6', 0.8));
    return out;
  }
  /** Stillas rundt en bygning som er under arbeid */
  function stillas(x, y, k) {
    const out = [], z = 2.4 * k + 0.4;
    for (const [px, py] of [[0.4, 3.6], [3.6, 3.6], [3.6, 0.4]]) out.push(line(P(x + px, y + py, 0), P(x + px, y + py, z), '#ffc65c', 0.9));
    out.push(line(P(x + 0.4, y + 3.6, z * 0.5), P(x + 3.6, y + 3.6, z * 0.5), '#ffc65c', 0.9), line(P(x + 3.6, y + 3.6, z * 0.5), P(x + 3.6, y + 0.4, z * 0.5), '#ffc65c', 0.9));
    return out;
  }

  function tomt(g, x, y, bygg, p) {
    const done = p >= 1;
    g.appendChild(poly([P(x + 0.15, y + 0.15, 0), P(x + 3.85, y + 0.15, 0), P(x + 3.85, y + 3.85, 0), P(x + 0.15, y + 3.85, 0)], done ? COL.lotDone : COL.lot));
    if (p <= 0) { byggeplass(x, y).forEach(n => g.appendChild(n)); return; }
    const k = done ? 1 : 0.45 + 0.4 * p;
    (B[bygg] || B.verksted)(x, y, k, done).forEach(n => g.appendChild(n));
    if (!done) stillas(x, y, k).forEach(n => g.appendChild(n));
  }

  function wrapSvg(vb, cls, label) {
    return sv('svg', { viewBox: vb.join(' '), class: cls, role: 'img', 'aria-label': label, preserveAspectRatio: 'xMidYMid meet' });
  }

  /* Tomtene: 5 × 3 rutenett med vei mellom. Område nr 1–13 legges i lesbar rekkefølge. */
  const LOT = 4.6, COLS = 5, ROWS = 3;
  function lotPos(i) { const r = Math.floor(i / COLS), c = i % COLS; return [c * LOT, r * LOT]; }

  A.iso = {
    /** Hele anlegget. fremgang: {omradeId: 0–1}. lenke: true gir klikkbare tomter */
    anlegg(fremgang, opt) {
      opt = opt || {};
      const W = COLS * LOT, H = ROWS * LOT;
      const corners = [P(0, 0, 0), P(W, 0, 0), P(W, H, 0), P(0, H, 0)];
      const minX = Math.min(...corners.map(p => p[0])) - 14, maxX = Math.max(...corners.map(p => p[0])) + 14;
      const minY = Math.min(...corners.map(p => p[1])) - 62, maxY = Math.max(...corners.map(p => p[1])) + 26;
      const svg = wrapSvg([minX, minY, maxX - minX, maxY - minY], 'aut-iso', 'Anlegget ditt. Hver bygning er et område. Bygningene blir ferdige når du løser oppdragene.');
      // grunnplate med tykkelse
      svg.appendChild(poly([P(-0.4, H + 0.4, 0), P(W + 0.4, H + 0.4, 0), P(W + 0.4, H + 0.4, -0.8), P(-0.4, H + 0.4, -0.8)], '#16143a'));
      svg.appendChild(poly([P(W + 0.4, -0.4, 0), P(W + 0.4, H + 0.4, 0), P(W + 0.4, H + 0.4, -0.8), P(W + 0.4, -0.4, -0.8)], '#100e2c'));
      svg.appendChild(poly([P(-0.4, -0.4, 0), P(W + 0.4, -0.4, 0), P(W + 0.4, H + 0.4, 0), P(-0.4, H + 0.4, 0)], COL.ground));
      // veier mellom radene
      for (let r = 1; r < ROWS; r++) svg.appendChild(line(P(0, r * LOT - 0.3, 0.01), P(W, r * LOT - 0.3, 0.01), '#3a3670', 1, null, '4 4'));
      const omr = A.omrader.slice().sort((a, b) => a.nr - b.nr);
      // tegn bakfra og fram (x + y stigende)
      const order = [];
      for (let i = 0; i < COLS * ROWS; i++) order.push(i);
      order.sort((a, b) => { const pa = lotPos(a), pb = lotPos(b); return (pa[0] + pa[1]) - (pb[0] + pb[1]) || pa[0] - pb[0]; });
      const labels = [];
      for (const i of order) {
        const [x, y] = lotPos(i), o = omr[i];
        if (!o) {
          // trær på ledige tomter
          for (const [tx, ty] of [[1.2, 1.4], [2.6, 2.2], [1.6, 3]]) {
            const b = P(x + tx, y + ty, 0), t = P(x + tx, y + ty, 1.2);
            svg.appendChild(line(b, t, '#5a4a3a', 1.5));
            svg.appendChild(dot([t[0], t[1] - 2], 5, '#2f7a5a'));
          }
          continue;
        }
        const p = Math.max(0, Math.min(1, fremgang[o.id] || 0));
        const g = sv('g', { class: 'aut-lot' + (p >= 1 ? ' done' : p > 0 ? ' wip' : '') });
        tomt(g, x, y, o.bygg, p);
        if (opt.lenke) {
          const a = sv('a', { href: '#/automasjon/omrade/' + o.id, 'aria-label': 'Område ' + o.nr + ': ' + o.navn });
          a.appendChild(sv('title', { text: o.nr + ' ' + o.navn + ' – ' + Math.round(p * 100) + ' %' }));
          a.appendChild(g); svg.appendChild(a);
        } else svg.appendChild(g);
        labels.push([o, P(x + 2, y + 2, p >= 1 ? 4.4 : 3.6), p]);
      }
      if (opt.etiketter !== false) for (const [o, lp, p] of labels) {
        const g = sv('g', { class: 'aut-tag' });
        g.appendChild(sv('rect', { x: lp[0] - 8, y: lp[1] - 7, width: 16, height: 11, rx: 5.5, fill: p >= 1 ? '#5ee08a' : p > 0 ? '#ffc65c' : '#ffffff', opacity: 0.95 }));
        g.appendChild(sv('text', { x: lp[0], y: lp[1] + 1.2, 'text-anchor': 'middle', 'font-size': 7, 'font-weight': 700, fill: '#191731', 'font-family': 'ui-monospace, monospace', text: String(o.nr).padStart(2, '0') }));
        svg.appendChild(g);
      }
      return svg;
    },
    /** Én bygning på sin tomt (for områdesidene) */
    bygning(bygg, p) {
      const corners = [P(0, 0, 0), P(4, 0, 0), P(4, 4, 0), P(0, 4, 0)];
      const minX = Math.min(...corners.map(c => c[0])) - 10, maxX = Math.max(...corners.map(c => c[0])) + 10;
      const minY = Math.min(...corners.map(c => c[1])) - 58, maxY = Math.max(...corners.map(c => c[1])) + 14;
      const svg = wrapSvg([minX, minY, maxX - minX, maxY - minY], 'aut-iso aut-iso-one', 'Bygningen for området');
      svg.appendChild(poly([P(-0.2, 4.2, 0), P(4.2, 4.2, 0), P(4.2, 4.2, -0.6), P(-0.2, 4.2, -0.6)], '#16143a'));
      svg.appendChild(poly([P(4.2, -0.2, 0), P(4.2, 4.2, 0), P(4.2, 4.2, -0.6), P(4.2, -0.2, -0.6)], '#100e2c'));
      svg.appendChild(poly([P(-0.2, -0.2, 0), P(4.2, -0.2, 0), P(4.2, 4.2, 0), P(-0.2, 4.2, 0)], COL.ground));
      const g = sv('g', { class: 'aut-lot' + (p >= 1 ? ' done' : p > 0 ? ' wip' : '') });
      tomt(g, 0, 0, bygg, p);
      svg.appendChild(g);
      return svg;
    }
  };
})(window.EV);
