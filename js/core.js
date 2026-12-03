/* Elektroverkstedet – felles hjelpefunksjoner.
   Alt ligger i det globale navnerommet EV slik at siden også virker
   når index.html åpnes direkte fra disken (file://), uten server. */
window.EV = window.EV || {};

(function (EV) {
  'use strict';

  /* ---------- DOM ---------- */
  EV.el = function (tag, attrs, children) {
    const e = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'class') e.className = v;
        else if (k === 'html') e.innerHTML = v;
        else if (k === 'text') e.textContent = v;
        else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
        else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
        else e.setAttribute(k, v === true ? '' : v);
      }
    }
    if (children != null) EV.append(e, children);
    return e;
  };

  EV.append = function (parent, children) {
    if (!Array.isArray(children)) children = [children];
    for (const c of children) {
      if (c == null || c === false) continue;
      parent.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    }
    return parent;
  };

  const SVGNS = 'http://www.w3.org/2000/svg';
  EV.svg = function (tag, attrs, children) {
    const e = document.createElementNS(SVGNS, tag);
    if (attrs) for (const k in attrs) {
      if (attrs[k] == null) continue;
      if (k === 'text') e.textContent = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    if (children) for (const c of children) if (c) e.appendChild(c);
    return e;
  };

  EV.clear = function (node) { while (node.firstChild) node.removeChild(node.firstChild); return node; };

  /* ---------- Tall og enheter (norsk: desimalkomma) ---------- */
  function trimZeros(s) {
    if (s.indexOf('.') < 0) return s;
    return s.replace(/0+$/, '').replace(/\.$/, '');
  }

  /** Tall med norsk desimalkomma og et gitt antall gjeldende siffer. */
  EV.num = function (v, sig) {
    if (v == null || !isFinite(v)) return '–';
    sig = sig || 3;
    if (v === 0) return '0';
    const a = Math.abs(v);
    let s;
    if (a >= 1e6 || a < 1e-4) {
      s = v.toExponential(sig - 1).replace('e+', 'e');
      const [m, e] = s.split('e');
      return trimZeros(m).replace('.', ',') + '·10' + EV.sup(e);
    }
    const digits = Math.max(0, sig - 1 - Math.floor(Math.log10(a)));
    s = trimZeros(v.toFixed(Math.min(digits, 10)));
    // Tusenskille med smalt mellomrom
    const parts = s.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return parts.join(',');
  };

  EV.sup = function (str) {
    const map = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
    return String(str).split('').map(c => map[c] || c).join('');
  };

  const PREFIX = [
    [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']
  ];

  /** Verdi med SI-prefiks: EV.si(0.0123,'A') → "12,3 mA" */
  EV.si = function (v, unit, sig) {
    if (v == null || !isFinite(v)) return '– ' + (unit || '');
    sig = sig || 3;
    if (v === 0) return '0 ' + unit;
    const a = Math.abs(v);
    for (const [f, p] of PREFIX) {
      if (a >= f * 0.9995) return EV.num(v / f, sig) + ' ' + p + unit;
    }
    return EV.num(v / 1e-12, sig) + ' p' + unit;
  };

  /** Leser tall skrevet av eleven: "1,5", "1.5", "2k2", "4,7 k", "100m", "3 µ", "2e-3" */
  EV.parseNum = function (str) {
    if (str == null) return NaN;
    let s = String(str).trim().replace(/\s+/g, '').replace(/ /g, '').replace(/VAr$|var$/, '').replace(/[ΩVAWHFSs°C]+$/g, '');
    if (!s) return NaN;
    s = s.replace(',', '.').replace('·10^', 'e').replace('*10^', 'e').replace('x10^', 'e');
    const mult = { k: 1e3, K: 1e3, M: 1e6, G: 1e9, m: 1e-3, u: 1e-6, 'µ': 1e-6, n: 1e-9, p: 1e-12 };
    // 2k2 = 2,2 k
    const mid = s.match(/^(-?\d+)([kKMGmuµnp])(\d+)$/);
    if (mid) return parseFloat(mid[1] + '.' + mid[3]) * mult[mid[2]];
    const m = s.match(/^(-?[\d.]+(?:e-?\d+)?)([kKMGmuµnp])?$/);
    if (!m) return NaN;
    const v = parseFloat(m[1]);
    return m[2] ? v * mult[m[2]] : v;
  };

  /* ---------- Tilfeldige verdier til oppgaver ---------- */
  EV.rnd = {
    int(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); },
    pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    /** Standardverdier fra E12-rekken innenfor [min, max] */
    e12(min, max) {
      const base = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
      const out = [];
      for (let d = 1e-1; d <= 1e7; d *= 10) for (const b of base) {
        const v = +(b * d).toPrecision(3);
        if (v >= min && v <= max) out.push(v);
      }
      return EV.rnd.pick(out);
    },
    step(a, b, step) { const n = Math.round((b - a) / step); return +(a + step * EV.rnd.int(0, n)).toFixed(6); }
  };

  /* ---------- Lagring (trygg mot blokkert localStorage) ---------- */
  EV.store = {
    get(key, fallback) {
      try { const v = localStorage.getItem('ev:' + key); return v == null ? fallback : JSON.parse(v); }
      catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem('ev:' + key, JSON.stringify(value)); } catch (e) { /* ignorer */ }
    }
  };

  /* ---------- Animasjon som bare går når elementet er synlig ---------- */
  EV.animate = function (node, frame) {
    let visible = true, raf = 0, last = performance.now(), alive = true;
    function loop(t) {
      if (!alive) return;
      if (!node.isConnected) { alive = false; return; }
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (visible) frame(dt, t / 1000);
      raf = requestAnimationFrame(loop);
    }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; });
      io.observe(node);
    }
    raf = requestAnimationFrame(loop);
    return { stop() { alive = false; cancelAnimationFrame(raf); } };
  };

  /** Farge for en spenning: 0 V = nøytral, høy = rød (+), negativ = blå */
  EV.voltColor = function (v, vmax) {
    if (!vmax || !isFinite(v)) return 'var(--wire)';
    const t = Math.max(-1, Math.min(1, v / vmax));
    if (t >= 0) return 'color-mix(in oklab, var(--wire) ' + Math.round((1 - t) * 100) + '%, var(--hot))';
    return 'color-mix(in oklab, var(--wire) ' + Math.round((1 + t) * 100) + '%, var(--cold))';
  };

  EV.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
})(window.EV);
