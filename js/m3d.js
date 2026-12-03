/* Liten 3D-motor uten avhengigheter: flate polygoner med skygge, malerens algoritme, canvas 2D.
   Modellene bygges av enkle former (prisme, sylinder, rør, sveip) og deles i deler som kan
   flyttes, roteres og trekkes fra hverandre (sprengskisse). */
(function (EV) {
  'use strict';
  const { sin, cos, PI, sqrt, max, min } = Math;

  /* ---------- Vektorer ---------- */
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => sqrt(dot(a, a));
  const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  /** Newells metode: normal (lengde = 2·areal), riktig også for konkave polygoner */
  function newell(p) {
    let x = 0, y = 0, z = 0;
    for (let i = 0, n = p.length; i < n; i++) {
      const a = p[i], b = p[(i + 1) % n];
      x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]);
    }
    return [x, y, z];
  }
  function rotPt(p, axis, a, c) {
    const s = sin(a), co = cos(a);
    const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
    if (axis === 'x') return [x + c[0], y * co - z * s + c[1], y * s + z * co + c[2]];
    if (axis === 'y') return [x * co + z * s + c[0], y + c[1], -x * s + z * co + c[2]];
    return [x * co - y * s + c[0], x * s + y * co + c[1], z + c[2]];
  }

  /* ---------- Farger ---------- */
  function rgb(c) {
    if (Array.isArray(c)) return c;
    const h = c.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  /* ---------- Former. Alle gir lukkede flater med normaler som peker ut. ---------- */
  // Akse: profilen tegnes i (u, v), og w går langs aksen. Sykliske ombyttinger beholder høyrehåndsregelen.
  const AX = { z: (u, v, w) => [u, v, w], x: (u, v, w) => [w, u, v], y: (u, v, w) => [v, w, u] };
  const area2 = poly => { let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; };
  const circle = (r, n, a0) => Array.from({ length: n }, (_, i) => { const a = (a0 || 0) + 2 * PI * i / n; return [r * cos(a), r * sin(a)]; });

  const S = {};
  /** Prisme: 2D-profil (u, v) trukket ut fra w0 til w1 langs aksen */
  S.prism = function (poly, w0, w1, o) {
    o = o || {};
    if (area2(poly) < 0) poly = poly.slice().reverse();
    const m = AX[o.axis || 'z'], at = o.at || [0, 0, 0], c = rgb(o.color || '#999999');
    const P = (p, w) => add(m(p[0], p[1], w), at);
    const faces = [];
    faces.push({ p: poly.map(p => P(p, w1)), c });
    faces.push({ p: poly.slice().reverse().map(p => P(p, w0)), c });
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      faces.push({ p: [P(a, w0), P(b, w0), P(b, w1), P(a, w1)], c: o.sideColor ? rgb(o.sideColor) : c });
    }
    return faces;
  };
  S.box = (cx, cy, cz, sx, sy, sz, color) => S.prism([[-sx / 2, -sy / 2], [sx / 2, -sy / 2], [sx / 2, sy / 2], [-sx / 2, sy / 2]], -sz / 2, sz / 2, { at: [cx, cy, cz], color });
  S.cyl = (r, w0, w1, o) => S.prism(circle(r, (o && o.seg) || 24, o && o.a0), w0, w1, o);
  /** Rør (eller sektor av rør når o.a0/o.a1 er gitt) */
  S.tube = function (r0, r1, w0, w1, o) {
    o = o || {};
    const m = AX[o.axis || 'z'], at = o.at || [0, 0, 0], c = rgb(o.color || '#999999'), n = o.seg || 24;
    const sector = o.a1 != null, a0 = o.a0 || 0, a1 = sector ? o.a1 : a0 + 2 * PI;
    const P = (r, a, w) => add(m(r * cos(a), r * sin(a), w), at);
    const faces = [], ang = i => a0 + (a1 - a0) * i / n;
    const ic = o.innerColor ? rgb(o.innerColor) : c;
    for (let i = 0; i < n; i++) {
      const a = ang(i), b = ang(i + 1);
      faces.push({ p: [P(r1, a, w0), P(r1, b, w0), P(r1, b, w1), P(r1, a, w1)], c });
      faces.push({ p: [P(r0, b, w0), P(r0, a, w0), P(r0, a, w1), P(r0, b, w1)], c: ic });
      faces.push({ p: [P(r1, a, w1), P(r1, b, w1), P(r0, b, w1), P(r0, a, w1)], c });
      faces.push({ p: [P(r0, a, w0), P(r0, b, w0), P(r1, b, w0), P(r1, a, w0)], c });
    }
    if (sector) {
      faces.push({ p: [P(r0, a0, w0), P(r0, a0, w1), P(r1, a0, w1), P(r1, a0, w0)], c });
      faces.push({ p: [P(r1, a1, w0), P(r1, a1, w1), P(r0, a1, w1), P(r0, a1, w0)], c });
    }
    return faces;
  };
  /** Sveip: en sirkel (radius r) trukket langs en bane. ref: en retning som aldri er parallell med banen. */
  S.sweep = function (path, r, o) {
    o = o || {};
    const sides = o.sides || 6, c = rgb(o.color || '#c8743a'), closed = !!o.closed, ref = o.ref || [0, 0, 1];
    const n = path.length, rings = [];
    for (let i = 0; i < n; i++) {
      const a = path[closed ? (i - 1 + n) % n : max(0, i - 1)], b = path[closed ? (i + 1) % n : min(n - 1, i + 1)];
      const T = norm(sub(b, a)), N = norm(cross(T, ref)), B = cross(T, N);
      rings.push(Array.from({ length: sides }, (_, j) => { const t = 2 * PI * j / sides; return add(path[i], add(mul(N, r * cos(t)), mul(B, r * sin(t)))); }));
    }
    const faces = [], last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
      const A = rings[i], Bq = rings[(i + 1) % n];
      for (let j = 0; j < sides; j++) { const k = (j + 1) % sides; faces.push({ p: [A[j], A[k], Bq[k], Bq[j]], c }); }
    }
    if (!closed) { faces.push({ p: rings[0].slice(), c }); faces.push({ p: rings[n - 1].slice().reverse(), c }); }
    // Sjekk retningen på normalene med fortegnet volum, og snu om nødvendig
    if (S.volume(faces) < 0) faces.forEach(f => f.p.reverse());
    return faces;
  };
  S.helix = function (o) {
    // Skrue langs aksen (x, y eller z) fra w0 til w1 med radius R og et antall vindinger
    const m = AX[o.axis || 'z'], at = o.at || [0, 0, 0], steps = o.steps || 14, N = Math.round(o.turns * steps), path = [];
    for (let i = 0; i <= N; i++) { const t = i / N, a = 2 * PI * o.turns * t; path.push(add(m(o.R * cos(a), o.R * sin(a), o.w0 + (o.w1 - o.w0) * t), at)); }
    return S.sweep(path, o.r, { color: o.color, sides: o.sides || 6, ref: m(0, 0, 1) });
  };
  S.torus = function (R, r, o) {
    o = o || {};
    const m = AX[o.axis || 'z'], at = o.at || [0, 0, 0], n = o.seg || 32, path = [];
    for (let i = 0; i < n; i++) { const a = 2 * PI * i / n; path.push(add(m(R * cos(a), R * sin(a), 0), at)); }
    return S.sweep(path, r, { color: o.color, sides: o.sides || 8, closed: true, ref: m(0, 0, 1) });
  };
  /** Fortegnet volum av et lukket skall (positivt når normalene peker ut) */
  S.volume = faces => faces.reduce((s, f) => { const n = newell(f.p), c = f.p.reduce((a, p) => add(a, p), [0, 0, 0]); return s + dot(mul(c, 1 / f.p.length), n) / 6; }, 0);
  S.rotate = (faces, axis, a, c) => { faces.forEach(f => { f.p = f.p.map(p => rotPt(p, axis, a, c || [0, 0, 0])); }); return faces; };
  S.move = (faces, d) => { faces.forEach(f => { f.p = f.p.map(p => add(p, d)); }); return faces; };
  S.circle = circle;

  /* ---------- Modell med deler ---------- */
  function Model() { this.parts = []; this.byId = {}; }
  /** Ny del. o: {name, info, explode:[x,y,z], label:[x,y,z] (ankerpunkt for navnelapp)} */
  Model.prototype.part = function (id, o) {
    const p = Object.assign({ id, faces: [], explode: [0, 0, 0], off: [0, 0, 0], rot: null, rot2: null, tint: null, hidden: false }, o || {});
    p.add = (...fs) => { fs.forEach(f => p.faces.push(...f)); return p; };
    this.parts.push(p); this.byId[id] = p;
    return p;
  };
  /** Punkt i en dels lokale koordinater -> verdenskoordinater (med bevegelse og sprengskisse) */
  function partTf(part, e) {
    const ex = add(part.off, mul(part.explode, e));
    const r = part.rot, r2 = part.rot2, sc = part.scale, si = sc ? { x: 0, y: 1, z: 2 }[sc.axis] : 0;
    return p => {
      if (sc) { p = p.slice(); p[si] = sc.c + (p[si] - sc.c) * sc.k; }
      if (r && r.a) p = rotPt(p, r.axis, r.a, r.c || [0, 0, 0]);
      if (r2 && r2.a) p = rotPt(p, r2.axis, r2.a, r2.c || [0, 0, 0]);
      return add(p, ex);
    };
  }

  /* ---------- Visning ---------- */
  const LIGHT = norm([-0.45, 0.65, 0.65]);
  function Viewer(canvas, model, o) {
    o = o || {};
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.model = model; this.o = o;
    this.yaw = o.yaw != null ? o.yaw : 0.6; this.pitch = o.pitch != null ? o.pitch : 0.35; this.dist = o.dist || 7;
    this.target = o.target || [0, 0, 0]; this.explode = 0; this.labels = true; this.hover = null; this.selected = null;
    this.drawn = [];
  }
  Viewer.prototype.camera = function () {
    const cy = cos(this.yaw), sy = sin(this.yaw), cp = cos(this.pitch), sp = sin(this.pitch), t = this.target, d = this.dist;
    return p => {
      const x = p[0] - t[0], y = p[1] - t[1], z = p[2] - t[2];
      const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
      const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      return [x1, y2, z2 - d];
    };
  };
  Viewer.prototype.render = function () {
    const cv = this.canvas, ctx = this.ctx, W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    const cam = this.camera(), f = min(W, H) * 1.55, cx = W / 2, cy = H / 2;
    const proj = q => [cx + f * q[0] / -q[2], cy - f * q[1] / -q[2]];
    this.project = (p, part) => { const w = part ? partTf(part, this.explode)(p) : p; const q = cam(w); return proj(q).concat(-q[2]); };
    const list = [];
    const hoverName = this.hover && this.hover.name, selName = this.selected && this.selected.name;
    for (const part of this.model.parts) {
      if (part.hidden) continue;
      const tf = partTf(part, this.explode);
      const hl = part.name && (part.name === hoverName || part.name === selName);
      for (const face of part.faces) {
        const q = face.p.map(p => cam(tf(p)));
        const n = newell(q);
        // Synlig bare når normalen peker mot kameraet (kameraet står i origo og ser langs -z)
        if (dot(n, q[0]) >= 0) continue;
        let depth = 0; for (const v of q) depth += v[2]; depth /= q.length;
        const nn = norm(n), lam = max(0, dot(nn, LIGHT)), spec = Math.pow(max(0, nn[2]), 24) * 0.25;
        let col = face.c;
        if (part.tint) col = mix(col, part.tint[0], part.tint[1]);
        if (face.glow) col = mix(col, face.glow[0], face.glow[1]);
        let k = 0.42 + 0.6 * lam;
        if (hl) col = mix(col, [255, 210, 63], part === this.selected || part.name === selName ? 0.45 : 0.3);
        const c = [min(255, col[0] * k + 255 * spec), min(255, col[1] * k + 255 * spec), min(255, col[2] * k + 255 * spec)];
        list.push({ d: depth, pts: q.map(proj), c, part, a: part.alpha });
      }
    }
    list.sort((a, b) => a.d - b.d);
    for (const it of list) {
      ctx.beginPath();
      const p = it.pts;
      ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
      ctx.closePath();
      const s = 'rgb(' + (it.c[0] | 0) + ',' + (it.c[1] | 0) + ',' + (it.c[2] | 0) + ')';
      ctx.fillStyle = s; ctx.strokeStyle = s; ctx.lineWidth = 0.8;
      if (it.a != null) { ctx.globalAlpha = it.a; ctx.fill(); ctx.globalAlpha = 1; } else { ctx.fill(); ctx.stroke(); }
    }
    this.drawn = list;
    if (this.model.overlay) this.model.overlay(ctx, this, this.o.dpr || 1);
    if (this.labels) this.drawLabels();
  };
  Viewer.prototype.drawLabels = function () {
    const ctx = this.ctx, dpr = this.o.dpr || 1, W = this.canvas.width, H = this.canvas.height, seen = new Set(), boxes = [];
    const css = getComputedStyle(this.canvas);
    const ink = css.getPropertyValue('--ink').trim() || '#222', surf = css.getPropertyValue('--surface').trim() || '#fff';
    ctx.font = `600 ${12 * dpr}px system-ui, sans-serif`;
    for (const part of this.model.parts) {
      if (!part.label || part.hidden || !part.name || seen.has(part.name)) continue;
      seen.add(part.name);
      const [x, y] = this.project(part.label, part);
      // Bare deler som faktisk synes (ankerpunktet ligger på en synlig flate av samme del)
      const top = this.pick(x, y);
      if (!top || top.name !== part.name) continue;
      const dx = x - W / 2, dy = y - H / 2, l = Math.hypot(dx, dy) || 1;
      let tx = x + dx / l * 38 * dpr, ty = y + dy / l * 30 * dpr;
      const tw = ctx.measureText(part.name).width + 12 * dpr, th = 20 * dpr;
      let bx = dx >= 0 ? tx : tx - tw, by = ty - th / 2;
      // Unngå at lappene legger seg oppå hverandre
      for (let k = 0; k < 6; k++) {
        const hit = boxes.find(b => bx < b[0] + b[2] && bx + tw > b[0] && by < b[1] + b[3] && by + th > b[1]);
        if (!hit) break;
        by = dy >= 0 ? hit[1] + hit[3] + 3 * dpr : hit[1] - th - 3 * dpr;
      }
      bx = max(2, min(W - tw - 2, bx)); by = max(2, min(H - th - 2, by));
      boxes.push([bx, by, tw, th]);
      ctx.strokeStyle = ink; ctx.globalAlpha = 0.55; ctx.lineWidth = 1.2 * dpr;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(dx >= 0 ? bx : bx + tw, by + th / 2); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(x, y, 3 * dpr, 0, 2 * PI); ctx.fill();
      ctx.fillStyle = surf; ctx.strokeStyle = ink; ctx.lineWidth = 1 * dpr;
      roundRect(ctx, bx, by, tw, th, 6 * dpr); ctx.fill(); ctx.globalAlpha = 0.35; ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = ink; ctx.textBaseline = 'middle'; ctx.fillText(part.name, bx + 6 * dpr, by + th / 2 + 0.5);
    }
  };
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  /** Delen under et punkt (canvas-piksler), den nærmeste først */
  Viewer.prototype.pick = function (x, y) {
    for (let i = this.drawn.length - 1; i >= 0; i--) {
      const p = this.drawn[i].pts; let inside = false;
      for (let a = 0, b = p.length - 1; a < p.length; b = a++) {
        if ((p[a][1] > y) !== (p[b][1] > y) && x < (p[b][0] - p[a][0]) * (y - p[a][1]) / (p[b][1] - p[a][1]) + p[a][0]) inside = !inside;
      }
      if (inside && !(this.drawn[i].a < 0.5)) return this.drawn[i].part;
    }
    return null;
  };

  /** Interaktiv visning med dreiing, zoom, valg av del og animasjon.
      o: {height, onSelect(part), onHover(part), update(dt) – kalles hver ramme, yaw, pitch, dist, target} */
  EV.view3d = function (host, model, o) {
    o = o || {};
    const canvas = EV.el('canvas', { class: 'view3d-canvas', tabindex: 0, role: 'img', 'aria-label': o.label || '3D-modell. Dra for å snu, klyp eller bruk knappene for å zoome.' });
    host.appendChild(canvas);
    const v = new Viewer(canvas, model, o);
    const home = { yaw: v.yaw, pitch: v.pitch, dist: v.dist };
    let dpr = 1, spin = o.spin !== false, last = performance.now(), dirty = true, stopped = false, swayT = 0;
    function size() {
      dpr = min(2, window.devicePixelRatio || 1); v.o.dpr = dpr;
      const w = canvas.clientWidth || 600, h = o.height ? o.height(w) : min(520, max(280, w * 0.62));
      canvas.style.height = h + 'px';
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); dirty = true;
    }
    const ro = window.ResizeObserver ? new ResizeObserver(size) : null;
    if (ro) ro.observe(canvas); else window.addEventListener('resize', size);
    size();
    // Peker: dra for å snu, to fingre for zoom, klikk for å velge
    const ptrs = new Map(); let moved = 0, pinch0 = 0, dist0 = 0;
    const local = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr]; };
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; spin = false;
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); dist0 = v.dist; } });
    canvas.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) {
        const [x, y] = local(e), p = v.pick(x, y);
        if (p !== v.hover) { v.hover = p; dirty = true; canvas.style.cursor = p && p.name ? 'pointer' : 'grab'; o.onHover && o.onHover(p); }
        return;
      }
      const prev = ptrs.get(e.pointerId), dx = e.clientX - prev[0], dy = e.clientY - prev[1];
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      moved += Math.abs(dx) + Math.abs(dy);
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch0) v.dist = clampDist(dist0 * pinch0 / d);
      } else {
        v.yaw += dx * 0.01; v.pitch = max(-1.45, min(1.45, v.pitch + dy * 0.01));
      }
      dirty = true;
    });
    const up = e => {
      if (ptrs.size === 1 && moved < 6) { const [x, y] = local(e), p = v.pick(x, y); v.selected = p && p.name ? p : null; dirty = true; o.onSelect && o.onSelect(v.selected); }
      ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); });
    canvas.addEventListener('pointerleave', () => { if (v.hover) { v.hover = null; dirty = true; o.onHover && o.onHover(null); } });
    canvas.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey && document.activeElement !== canvas) return; e.preventDefault(); v.dist = clampDist(v.dist * (e.deltaY > 0 ? 1.1 : 0.9)); dirty = true; }, { passive: false });
    canvas.addEventListener('keydown', e => {
      const k = e.key; let used = true;
      if (k === 'ArrowLeft') v.yaw -= 0.12; else if (k === 'ArrowRight') v.yaw += 0.12;
      else if (k === 'ArrowUp') v.pitch = max(-1.45, v.pitch - 0.12); else if (k === 'ArrowDown') v.pitch = min(1.45, v.pitch + 0.12);
      else if (k === '+' || k === '=') v.dist = clampDist(v.dist * 0.9); else if (k === '-') v.dist = clampDist(v.dist * 1.1);
      else used = false;
      if (used) { e.preventDefault(); spin = false; dirty = true; }
    });
    function clampDist(d) { return max(home.dist * 0.4, min(home.dist * 2.2, d)); }
    function frame(now) {
      if (stopped) return;
      if (!canvas.isConnected) { stopped = true; if (ro) ro.disconnect(); return; }
      const dt = min(0.05, (now - last) / 1000); last = now;
      if (spin) { swayT += dt; v.yaw = home.yaw + 0.55 * Math.sin(swayT * 0.4); dirty = true; } // vugger rolig fram og tilbake til noen tar i modellen
      if (o.update && o.update(dt) !== false) dirty = true;
      if (dirty) { v.render(); dirty = false; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return {
      viewer: v, canvas,
      setExplode(x) { v.explode = x; dirty = true; },
      setLabels(b) { v.labels = b; dirty = true; },
      zoom(k) { v.dist = clampDist(v.dist * k); spin = false; dirty = true; },
      reset() { Object.assign(v, home); dirty = true; },
      redraw() { dirty = true; },
      stopSpin() { spin = false; }
    };
  };

  /** Stillbilde av en modell (til kort på oversiktssiden) */
  EV.snapshot3d = function (canvas, model, o) {
    const v = new Viewer(canvas, model, Object.assign({ dpr: 1 }, o));
    v.labels = false; v.render();
  };

  EV.m3d = { Model, S, rgb, mix, add, sub, mul, norm, rotPt, newell, partTf };
})(window.EV);
