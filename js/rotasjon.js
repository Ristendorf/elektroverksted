/* Rotasjon: hvilke dager er arbeidsdager, også når rotasjonen byttes på en dato. Ingen DOM.
   Brukes av rotasjon.html og kontrollpanelet. Lagret dokument:
   { start, on, off, hrs, rate, tillegg, skatt, fp, bytter: [{ fra, on, off, start, hrs, rate, tillegg }] }
   Første periode gjelder til første bytte. Et bytte gjelder fra og med datoen «fra».
   Tomme lønnsfelt i et bytte betyr «som før». Dager er heltall: dager siden 1.1.1970. */
(function () {
  'use strict';
  const dag = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
  const erDato = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
  const heltall = v => { const n = +v; return v !== '' && v != null && Number.isInteger(n) && n >= 1 && n <= 365 ? n : null; };
  const tall = v => { const n = parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
  const vanligUke = p => p.on === 5 && p.off === 2;
  // Mandagen i samme uke (1.1.1970 var en torsdag)
  const mandag = n => n - (((n + 3) % 7) + 7) % 7;

  function periode(o, fra, forrige) {
    const on = heltall(o.on), off = heltall(o.off);
    if (!on || !off) return null;
    const start = erDato(o.start) ? dag(o.start) : fra;
    if (start == null) return null;
    const p = { fra, on, off, start };
    if (vanligUke(p)) p.start = mandag(start);
    ['hrs', 'rate', 'tillegg'].forEach(k => { const v = tall(o[k]); p[k] = v != null ? v : forrige ? forrige[k] : null; });
    return p;
  }
  /** Gyldige perioder i rekkefølge. Tom liste når første arbeidsdag mangler. */
  function perioder(d) {
    if (!d || !erDato(d.start)) return [];
    const forste = periode(Object.assign({}, d, { on: d.on || 14, off: d.off || 21 }), null, null);
    if (!forste) return [];
    const ut = [forste];
    (Array.isArray(d.bytter) ? d.bytter : []).filter(b => b && erDato(b.fra)).sort((a, b) => (a.fra < b.fra ? -1 : a.fra > b.fra ? 1 : 0))
      .forEach(b => { const p = periode(b, dag(b.fra), ut[ut.length - 1]); if (p) ut.push(p); });
    return ut;
  }
  const gjelder = (ps, n) => { let p = ps[0]; for (const x of ps) if (x.fra != null && x.fra <= n) p = x; return p; };
  function paaJobb(ps, n) {
    const p = gjelder(ps, n); if (!p) return false;
    const c = p.on + p.off;
    return (((n - p.start) % c) + c) % c < p.on;
  }
  /** Status for en dag. dag/av teller den sammenhengende turen eller friperioden, også når et bytte korter den ned. */
  function status(ps, n) {
    if (!ps.length) return null;
    const jobb = paaJobb(ps, n), MAKS = 1500;
    let a = n, b = n + 1;
    while (n - a < MAKS && paaJobb(ps, a - 1) === jobb) a--;
    while (b - n < MAKS && paaJobb(ps, b) === jobb) b++;
    let ut = b, hjem = b;                       // neste utreise og neste hjemreise
    if (jobb) { while (ut - n < 2 * MAKS && !paaJobb(ps, ut)) ut++; } else { while (hjem - n < 2 * MAKS && paaJobb(ps, hjem)) hjem++; }
    let tur = a;                                // første dag i turen som vises i stripen
    if (!jobb) { tur = a - 1; while (n - tur < 2 * MAKS && paaJobb(ps, tur - 1)) tur--; }
    return { jobb, dag: n - a + 1, av: b - a, igjen: b - n, ut, hjem, tur };
  }
  const navn = p => (vanligUke(p) ? 'vanlig uke' : p.on + '/' + p.off);

  window.Rotasjon = { dag, perioder, gjelder, paaJobb, status, navn, vanligUke, heltall };
})();
