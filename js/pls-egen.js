/* Egne anlegg: fri programmering (#/pls/fri), lærermodus (#/pls/lag) og deling av oppgaver og program
   som lenke eller kode (#/pls/delt/<kode>). Siden har ingen server, så alt ligger i selve lenken.
   Et eget anlegg beskrives som ren data (def), og P.custom(def) lager et fullt scenario av det:
   betjeningspanel, koblingsskap med fasit, og krav som kjøres som steg (trykk, vent, sjekk). */
(function (EV) {
  'use strict';
  const P = EV.PLS, el = EV.el;
  const S = (t, a, k) => EV.svg(t, a, k);
  const clone = o => JSON.parse(JSON.stringify(o));

  const IN_KINDS = { no: 'Trykknapp NO', nc: 'Trykknapp NC', bryter: 'Bryter', giver: 'Giver' };
  const IN_COMMENT = { no: 'Trykknapp, NO (1 når trykket)', nc: 'Trykknapp, NC (0 når trykket)', bryter: 'Bryter (1 når på)', giver: 'Giver (1 når aktiv)' };
  const OUT_KINDS = { lampe: 'Lampe', kontaktor: 'Kontaktor', motor: 'Motor', summer: 'Summer' };
  const LAMP = { gronn: ['Grønn', '#7ee08f'], rod: ['Rød', '#ff8a7a'], gul: ['Gul', '#ffe680'], hvit: ['Hvit', '#ffffff'], bla: ['Blå', '#8ec5ff'] };
  const STEPS = { trykk: 'Trykk kort på', sett: 'Sett inngang', vent: 'Vent', forvent: 'Sjekk at', hele: 'Sjekk hele tiden at' };
  const IADDR = [0, 1, 2, 3, 4, 5, 6, 7].map(b => 'I0.' + b), QADDR = [0, 1, 2, 3, 4, 5, 6, 7].map(b => 'Q0.' + b);
  const label = n => String(n).replace(/_/g, ' ');
  const cleanName = s => String(s || '').trim().replace(/\s+/g, '_').replace(/[^A-Za-z0-9_ÆØÅæøå]/g, '').slice(0, 24);
  const num = (v, lo, hi, d) => { const x = +v; return isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };
  const str = (s, n) => String(s == null ? '' : s).slice(0, n);

  /** Rydder en definisjon (den kan komme fra en lenke, så alt sjekkes). */
  function normalize(def) {
    def = def && typeof def === 'object' ? def : {};
    const names = new Set();
    const uniq = (n, fb) => { let x = cleanName(n) || fb, k = 2; while (names.has(x.toLowerCase())) x = (cleanName(n) || fb) + '_' + k++; names.add(x.toLowerCase()); return x; };
    const used = new Set();
    const inputs = (Array.isArray(def.inputs) ? def.inputs : []).filter(x => x && IADDR.includes(x.addr) && !used.has(x.addr) && used.add(x.addr)).slice(0, 8)
      .map((x, i) => ({ addr: x.addr, name: uniq(x.name, 'S' + (i + 1)), kind: IN_KINDS[x.kind] ? x.kind : 'no' }));
    const outputs = (Array.isArray(def.outputs) ? def.outputs : []).filter(x => x && QADDR.includes(x.addr) && !used.has(x.addr) && used.add(x.addr)).slice(0, 8)
      .map((x, i) => ({ addr: x.addr, name: uniq(x.name, 'H' + (i + 1)), kind: OUT_KINDS[x.kind] ? x.kind : 'lampe', color: LAMP[x.color] ? x.color : 'gul' }));
    const ins = inputs.map(x => x.addr), outs = outputs.map(x => x.addr);
    const tests = (Array.isArray(def.tests) ? def.tests : []).slice(0, 20).map(t => ({
      title: str(t && t.title, 160) || 'Krav', hint: str(t && t.hint, 300),
      steps: (Array.isArray(t && t.steps) ? t.steps : []).slice(0, 40).filter(s => s && STEPS[s.do]).map(s => {
        const o = { do: s.do };
        if (s.do === 'trykk' || s.do === 'sett') o.sig = ins.includes(s.sig) ? s.sig : ins[0];
        if (s.do === 'forvent' || s.do === 'hele') o.sig = outs.includes(s.sig) ? s.sig : outs[0];
        if (s.do === 'sett' || s.do === 'forvent' || s.do === 'hele') o.v = +s.v ? 1 : 0;
        if (s.do === 'trykk') o.s = num(s.s, 0.05, 60, 0.3);
        if (s.do === 'vent' || s.do === 'hele') o.s = num(s.s, 0, 600, 1);
        return o;
      }).filter(s => s.do === 'vent' || s.sig)
    }));
    const out = { v: 1, title: str(def.title, 80).trim() || 'Egen oppgave', task: str(def.task, 4000), inputs, outputs, tests };
    if (def.solution && P.validProg && P.validProg(def.solution)) out.solution = clone({ networks: def.solution.networks, symbols: def.solution.symbols });
    if (def.share === false) out.share = false;
    return out;
  }

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const textToHtml = t => (String(t).trim() ? String(t).trim().split(/\n\s*\n/).map(p => '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>').join('') : '<p>Ingen oppgavetekst.</p>');

  /* ---------- Koblingsskap laget fra I/O-lista ---------- */
  function makeSkap(d) {
    const U = P.ui, ids = new Set(['G1', 'A1']), devices = U.PLC_DEVS.map(x => Object.assign({}, x));
    const pickId = (name, pre) => {
      const m = /^([A-Za-z]{1,2}\d{1,2})(?![A-Za-z0-9])/.exec(name);
      let id = m && m[1].toUpperCase()[0] === pre ? m[1].toUpperCase() : null;
      for (let k = 1; !id || ids.has(id); k++) id = pre + k;
      ids.add(id); return id;
    };
    const ins = d.inputs.map(x => Object.assign({}, x, { id: pickId(x.name, x.kind === 'giver' ? 'B' : 'S') }));
    const outs = d.outputs.map(x => Object.assign({}, x, { id: pickId(x.name, x.kind === 'lampe' ? 'H' : x.kind === 'summer' ? 'P' : 'K'), coil: x.kind === 'kontaktor' || x.kind === 'motor' }));
    const n = ins.length;
    ins.forEach((x, i) => {
      const dv = { id: x.id, type: x.kind === 'giver' ? 'lim' : 'btn', x: 560 + (i - (n - 1) / 2) * 92, y: 110, name: label(x.name), act: p => p.btn[x.addr] };
      if (x.kind === 'no' || x.kind === 'nc') Object.assign(dv, { press: x.addr, color: x.kind === 'nc' ? '#d4372c' : '#2fa35a' });
      devices.push(dv);
    });
    const wOf = o => (o.coil ? 144 : 70), total = outs.reduce((s, o) => s + wOf(o) + 44, -44);
    let cx = 560 - total / 2;
    outs.forEach(o => {
      devices.push(Object.assign({ id: o.id, x: cx + wOf(o) / 2, y: o.coil ? 500 : 480, name: label(o.name) + (o.kind === 'motor' && !/motor/i.test(o.name) ? ' (motor)' : '') }, o.coil ? { type: 'cont' } : { type: 'lamp24', sub: o.kind === 'summer' ? 'summer' : '24 V' }));
      cx += wOf(o) + 44;
    });
    const half = Math.max(total / 2 + 60, (n * 92) / 2 + 40, 300), left = Math.min(20, 560 - half), right = Math.max(900, 560 + half);
    const fasit = U.SUPPLY.map(w => w.slice());
    let common = 'G1.+';
    ins.forEach(x => {
      const nc = x.kind === 'nc', c = x.id + (nc ? '.11' : '.13');
      fasit.push([common, c, 'mbla'], [x.id + (nc ? '.12' : '.14'), 'A1.' + x.addr, 'mbla']);
      common = c;
    });
    outs.forEach(o => fasit.push(['A1.' + o.addr, o.id + (o.coil ? '.A1' : '.X1'), 'mbla'], [o.id + (o.coil ? '.A2' : '.X2'), 'A1.3M', 'mbla']));
    return {
      view: left + ' 0 ' + (right - left) + ' ' + (outs.some(o => o.coil) ? 590 : 560),
      intro: '<p>Skapet er laget ut fra I/O-lista. Likeretteren G1 gir 24 V DC. PLS-en trenger forsyning til CPU-en (L+ og M), felles 0 V for inngangene (1M) og forsyning til utgangene (3L+ og 3M).</p><p>Knapper, brytere og givere har både NC (11–12) og NO (13–14). NC-knapper kobles med NC-kontakten, alt annet med NO. Bryterne og giverne betjener du i panelet over.</p>' + U.SKAP_HELP,
      devices,
      inputs: ins.map(x => ({ addr: x.addr, dev: x.id, nc: x.kind === 'nc' })),
      outputs: outs.map(o => ({ addr: o.addr, dev: o.id })),
      drive: ev => { const r = {}; outs.forEach(o => { r[o.addr] = o.coil ? !!ev.cont[o.id] : !!ev.lamps[o.id]; }); return r; },
      fasit,
      why: 'Hver giver får +24 V fra G1 og går til sin inngang. Utgangene gir +24 V til lampa eller spolen, og den andre enden går til 3M (0 V).'
    };
  }

  /* ---------- Krav som steg ---------- */
  function compileTest(d, t) {
    const nameOf = a => { const x = d.inputs.concat(d.outputs).find(y => y.addr === a); return x ? label(x.name) + ' (' + a + ')' : a; };
    const pa = v => (v ? 'på' : 'av');
    return {
      title: t.title,
      run(s) {
        for (let i = 0; i < t.steps.length; i++) {
          const st = t.steps[i], n = i + 1, hint = t.hint ? ' ' + t.hint : '';
          if (st.do === 'trykk') s.press(st.sig, st.s);
          else if (st.do === 'sett') s.plant.set(st.sig, !!st.v);
          else if (st.do === 'vent') s.run(st.s);
          else if (st.do === 'forvent') { if (!!s.q(st.sig) !== !!st.v) return 'Steg ' + n + ': ' + nameOf(st.sig) + ' var ' + pa(!st.v) + ', men skulle vært ' + pa(st.v) + '.' + hint; }
          else if (st.do === 'hele') {
            const t0 = s.t;
            s.run(st.s, () => (!!s.q(st.sig) !== !!st.v ? 'Steg ' + n + ': ' + nameOf(st.sig) + ' skulle vært ' + pa(st.v) + ' hele tiden i ' + EV.num(st.s, 3) + ' s, men ble ' + pa(!st.v) + ' etter ' + EV.num(s.t - t0, 2) + ' s.' + hint : null));
          }
        }
      }
    };
  }
  function stepText(d, st) {
    const nm = a => { const x = d.inputs.concat(d.outputs).find(y => y.addr === a); return x ? label(x.name) : a || '?'; };
    switch (st.do) {
      case 'trykk': return 'Trykk på ' + nm(st.sig) + ' i ' + EV.num(st.s, 3) + ' s';
      case 'sett': return 'Sett ' + nm(st.sig) + (st.v ? ' på (eller hold inne)' : ' av (eller slipp)');
      case 'vent': return 'Vent ' + EV.num(st.s, 3) + ' s';
      case 'forvent': return 'Sjekk at ' + nm(st.sig) + ' er ' + (st.v ? 'på' : 'av');
      default: return 'Sjekk at ' + nm(st.sig) + ' er ' + (st.v ? 'på' : 'av') + ' hele tiden i ' + EV.num(st.s, 3) + ' s';
    }
  }

  /* ---------- Betjeningspanel og utganger ---------- */
  function drawPanel(d) {
    return function (svg, plant) {
      const U = P.ui, T = U.T, g = S('g'); svg.append(g);
      const ci = Math.min(4, Math.max(1, d.inputs.length)), co = Math.min(4, Math.max(1, d.outputs.length));
      const ri = Math.ceil(d.inputs.length / 4) || 1, ro = Math.ceil(d.outputs.length / 4) || 1;
      const W = Math.max(ci * 92 + 24, co * 100) + 8, pw = W - 8, ph = ri * 112 + 40, oy = ph + 20, H = oy + ro * 104 + 8;
      const px = (W - ci * 92) / 2, ox = (W - co * 100) / 2;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      g.append(S('rect', { x: 4, y: 4, width: pw, height: ph, rx: 12, fill: 'var(--surface-2)', stroke: 'var(--ink)', 'stroke-width': 2 }), T(4 + pw / 2, 26, 'Betjeningspanel', 'font-size:12px;font-weight:700', 'middle'));
      const ups = [];
      d.inputs.forEach((x, i) => {
        const X = px + 46 + (i % 4) * 92, Y = 66 + Math.floor(i / 4) * 112, nm = label(x.name);
        if (x.kind === 'no' || x.kind === 'nc') { ups.push(U.button(g, X, Y, nm, x.kind === 'nc' ? '#d4372c' : '#2fa35a', x.addr, plant, x.kind.toUpperCase() + ' · ' + x.addr)); return; }
        const b = S('g', { class: 'pls-btn', tabindex: 0, role: 'switch', 'aria-label': nm + ', ' + IN_KINDS[x.kind] });
        const toggle = e => { if (e) e.preventDefault(); plant.set(x.addr, !plant.btn[x.addr]); };
        b.addEventListener('click', toggle);
        b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') toggle(e); });
        let up;
        if (x.kind === 'bryter') {
          const base = S('rect', { x: X - 24, y: Y - 14, width: 48, height: 28, rx: 14, stroke: 'var(--ink)', 'stroke-width': 2 });
          const knob = S('circle', { cy: Y, r: 10, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 });
          b.append(base, knob);
          up = () => { const on = !!plant.btn[x.addr]; base.setAttribute('fill', on ? '#2fa35a' : 'var(--surface)'); knob.setAttribute('cx', on ? X + 10 : X - 10); b.setAttribute('aria-checked', String(on)); };
        } else {
          const body = S('rect', { x: X - 26, y: Y - 16, width: 52, height: 32, rx: 6, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 });
          const led = S('circle', { cx: X + 14, cy: Y - 5, r: 5, stroke: 'var(--ink)' });
          const txt = T(X - 6, Y + 4, '', 'font-size:9px;font-weight:700', 'middle');
          b.append(body, led, txt);
          up = () => { const on = !!plant.btn[x.addr]; led.setAttribute('fill', on ? '#ffb02e' : 'var(--surface-2)'); txt.textContent = on ? 'AKTIV' : ''; b.setAttribute('aria-checked', String(on)); };
        }
        b.append(T(X, Y + 36, nm, 'font-size:11px;font-weight:700', 'middle'), T(X, Y + 49, (x.kind === 'bryter' ? 'Bryter' : 'Giver') + ' · ' + x.addr, 'font-size:10px;fill:var(--muted)', 'middle'));
        g.append(b); ups.push(up);
      });
      d.outputs.forEach((o, i) => {
        const X = ox + 50 + (i % 4) * 100, Y = oy + 36 + Math.floor(i / 4) * 104, nm = label(o.name);
        g.append(T(X, Y + 42, nm, 'font-size:11px;font-weight:700', 'middle'), T(X, Y + 55, OUT_KINDS[o.kind] + ' · ' + o.addr, 'font-size:10px;fill:var(--muted)', 'middle'));
        const on = () => !!plant.out[o.addr];
        if (o.kind === 'lampe') {
          const glow = S('circle', { cx: X, cy: Y, r: 30, fill: LAMP[o.color][1], opacity: 0 });
          const bulb = S('circle', { cx: X, cy: Y, r: 22, stroke: 'var(--ink)', 'stroke-width': 2.5 });
          g.append(glow, bulb, S('path', { d: `M${X - 15},${Y - 15} L${X + 15},${Y + 15} M${X + 15},${Y - 15} L${X - 15},${Y + 15}`, stroke: 'var(--ink)', 'stroke-width': 2 }));
          ups.push(() => { bulb.setAttribute('fill', on() ? LAMP[o.color][1] : 'var(--surface)'); glow.setAttribute('opacity', on() ? 0.4 : 0); });
        } else if (o.kind === 'kontaktor') {
          const body = S('rect', { x: X - 24, y: Y - 26, width: 48, height: 50, rx: 5, stroke: 'var(--ink)', 'stroke-width': 2 }), st = T(X, Y + 4, '', 'font-size:9px;font-weight:700', 'middle');
          g.append(body, st);
          ups.push(() => { body.setAttribute('fill', on() ? 'var(--accent-soft, #cfe3ff)' : 'var(--surface)'); st.textContent = on() ? 'TRUKKET' : 'K'; });
        } else if (o.kind === 'motor') {
          const rot = S('g'), circ = S('circle', { cx: X, cy: Y, r: 26, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2.5 });
          rot.append(S('path', { d: `M${X},${Y - 20} L${X},${Y + 20} M${X - 20},${Y} L${X + 20},${Y}`, stroke: 'var(--muted)', 'stroke-width': 3, 'stroke-linecap': 'round' }));
          g.append(circ, rot, S('circle', { cx: X, cy: Y, r: 11, fill: 'var(--surface)', stroke: 'var(--ink)' }), T(X, Y + 4, 'M', 'font-size:12px;font-weight:700', 'middle'));
          ups.push(() => { rot.setAttribute('transform', `rotate(${(plant.ang[o.addr] || 0).toFixed(1)} ${X} ${Y})`); circ.setAttribute('stroke', on() ? '#2fa35a' : 'var(--ink)'); });
        } else {
          const waves = S('path', { d: `M${X + 14},${Y - 12} q8,12 0,24 M${X + 22},${Y - 18} q12,18 0,36`, fill: 'none', stroke: '#d4372c', 'stroke-width': 2.5, opacity: 0 });
          g.append(S('path', { d: `M${X - 22},${Y - 8} h10 l14,-12 v40 l-14,-12 h-10 z`, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': 2 }), waves);
          ups.push(() => waves.setAttribute('opacity', on() ? (Math.floor(performance.now() / 250) % 2 ? 1 : 0.4) : 0));
        }
      });
      if (!d.inputs.length && !d.outputs.length) g.append(T(W / 2, H / 2, 'Ingen innganger eller utganger ennå.', 'font-size:12px', 'middle'));
      return () => ups.forEach(f => f());
    };
  }

  /** Lager et fullt scenario av en definisjon. */
  function custom(def, id, extra) {
    const d = normalize(def);
    const io = d.inputs.map(x => ({ addr: x.addr, name: x.name, comment: IN_COMMENT[x.kind] }))
      .concat(d.outputs.map(o => ({ addr: o.addr, name: o.name, comment: OUT_KINDS[o.kind] + (o.kind === 'lampe' ? ', ' + LAMP[o.color][0].toLowerCase() : '') })));
    return Object.assign({
      id, def: d, custom: true, title: d.title, level: 'Egen oppgave',
      blurb: d.tests.length ? 'En oppgave laget i lærermodus, med ' + d.tests.length + ' krav som testes automatisk.' : 'Et eget anlegg uten krav.',
      task: textToHtml(d.task), io,
      plant() {
        const btn = {}; d.inputs.forEach(x => { btn[x.addr] = false; });
        return {
          btn, out: {}, ang: {}, fault: null,
          set(k, v) { if (k in this.btn) this.btn[k] = !!v; },
          inputs() { const r = {}; d.inputs.forEach(x => { r[x.addr] = x.kind === 'nc' ? !this.btn[x.addr] : !!this.btn[x.addr]; }); return r; },
          step(dt, out) { d.outputs.forEach(o => { this.out[o.addr] = !!out[o.addr]; if (o.kind === 'motor' && out[o.addr]) this.ang[o.addr] = ((this.ang[o.addr] || 0) + dt * 540) % 360; }); }
        };
      },
      draw: drawPanel(d),
      skap: d.inputs.length || d.outputs.length ? makeSkap(d) : null,
      tests: d.tests.map(t => compileTest(d, t)),
      testDefs: d.tests,
      solution: d.solution ? () => clone(d.solution) : null
    }, extra || {});
  }

  /* ---------- Deling: JSON → deflate → base64url ---------- */
  function b64u(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(s) { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
  async function encode(obj) {
    const raw = new TextEncoder().encode(JSON.stringify(obj));
    if (typeof CompressionStream !== 'undefined') { try { return 'Z' + b64u(await pipe(raw, new CompressionStream('deflate-raw'))); } catch (e) { /* bruk ukomprimert */ } }
    return 'J' + b64u(raw);
  }
  /** Tar imot en kode eller en hel lenke. Gir {kind:'oppgave'|'program', id?, s?, p?} eller kaster en feil med en lesbar melding. */
  async function decode(input) {
    let code = String(input || '').trim();
    const m = /#\/pls\/delt\/([A-Za-z0-9_-]+)/.exec(code); if (m) code = m[1];
    if (!/^[ZJ][A-Za-z0-9_-]+$/.test(code)) throw new Error('Det ser ikke ut som en delingskode. Den starter med Z eller J.');
    let bytes;
    try { bytes = unb64u(code.slice(1)); if (code[0] === 'Z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw')); }
    catch (e) { throw new Error('Koden er ødelagt eller ufullstendig. Sjekk at du har kopiert hele.'); }
    if (bytes.length > 300000) throw new Error('Koden er for stor.');
    let o; try { o = JSON.parse(new TextDecoder().decode(bytes)); } catch (e) { throw new Error('Koden er ødelagt eller ufullstendig. Sjekk at du har kopiert hele.'); }
    if (!o || o.v !== 1) throw new Error('Koden er laget med en annen versjon av siden.');
    const r = { kind: o.p ? 'program' : 'oppgave' };
    if (o.s) r.s = normalize(o.s);
    else if (o.id && P.scenarios.some(s => s.id === o.id)) r.id = o.id;
    else throw new Error('Koden peker på et anlegg som ikke finnes.');
    if (o.p) { if (!P.validProg(o.p)) throw new Error('Programmet i koden er ødelagt.'); r.p = { networks: o.p.networks, symbols: o.p.symbols }; }
    return r;
  }
  const linkFor = code => location.origin + location.pathname + '#/pls/delt/' + code;
  function hashOf(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }

  /** Boks med lenke og kode, og kopier-knapper. */
  function shareBox(code, what) {
    const link = linkFor(code);
    const copy = (txt, btn) => {
      const done = ok => { btn.textContent = ok ? 'Kopiert ✓' : 'Marker og kopier selv'; setTimeout(() => { btn.textContent = btn.dataset.l; }, 2000); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => done(true), () => done(false)); else done(false);
    };
    const li = el('input', { type: 'text', readonly: true, class: 'pls-share-in', 'aria-label': 'Lenke' }); li.value = link;
    const ci = el('textarea', { readonly: true, class: 'pls-share-in', rows: 2, 'aria-label': 'Kode' }); ci.value = code;
    [li, ci].forEach(x => x.addEventListener('focus', () => x.select()));
    const b1 = el('button', { type: 'button', class: 'btn small', 'data-l': 'Kopier lenken' }, 'Kopier lenken'), b2 = el('button', { type: 'button', class: 'btn ghost small', 'data-l': 'Kopier koden' }, 'Kopier koden');
    b1.onclick = () => copy(link, b1); b2.onclick = () => copy(code, b2);
    return el('div', { class: 'pls-share' }, [el('p', { class: 'small', text: 'Send lenken til den som skal åpne ' + what + '. Koden kan limes inn under «Åpne delt oppgave eller program» på PLS-siden. Alt ligger i selve lenken; ingenting lagres på en server.' }),
      el('div', { class: 'row' }, [li, b1]), el('div', { class: 'row' }, [ci, b2])]);
  }

  /* ---------- Redigering av I/O ---------- */
  function sel(options, value, onchange, aria) {
    const s = el('select', { 'aria-label': aria }, Object.keys(options).map(k => el('option', { value: k, text: options[k] })));
    s.value = value; s.addEventListener('change', () => onchange(s.value)); return s;
  }
  function ioEditor(def, onChange) {
    const box = el('div', { class: 'pls-ioed' });
    function render() {
      EV.clear(box);
      const usedI = def.inputs.map(x => x.addr), usedQ = def.outputs.map(x => x.addr);
      const nameIn = (x) => { const i = el('input', { type: 'text', 'aria-label': 'Navn', maxlength: 24 }); i.value = x.name; i.addEventListener('change', () => { x.name = cleanName(i.value) || x.name; i.value = x.name; onChange(); }); return i; };
      const addrSel = (x, all, used) => sel(Object.fromEntries(all.filter(a => a === x.addr || !used.includes(a)).map(a => [a, a])), x.addr, v => { x.addr = v; onChange(); render(); }, 'Adresse');
      const del = (arr, x) => el('button', { type: 'button', class: 'chip', 'aria-label': 'Fjern ' + x.name, onclick: () => { arr.splice(arr.indexOf(x), 1); onChange(); render(); } }, '✕');
      box.append(el('h3', { text: 'Innganger' }),
        el('div', { class: 'table-wrap' }, el('table', {}, [el('thead', {}, el('tr', {}, ['Adresse', 'Navn (symbol)', 'Type', ''].map(t => el('th', { text: t })))),
          el('tbody', {}, def.inputs.map(x => el('tr', {}, [el('td', {}, addrSel(x, IADDR, usedI)), el('td', {}, nameIn(x)), el('td', {}, sel(IN_KINDS, x.kind, v => { x.kind = v; onChange(); }, 'Type')), el('td', {}, del(def.inputs, x))])))])),
        el('button', { type: 'button', class: 'btn ghost small', disabled: def.inputs.length >= 8, onclick: () => { const a = IADDR.find(z => !usedI.includes(z)); def.inputs.push({ addr: a, name: 'S' + (def.inputs.length + 1) + '_Knapp', kind: 'no' }); onChange(); render(); } }, '+ Inngang'),
        el('h3', { text: 'Utganger' }),
        el('div', { class: 'table-wrap' }, el('table', {}, [el('thead', {}, el('tr', {}, ['Adresse', 'Navn (symbol)', 'Type', 'Farge', ''].map(t => el('th', { text: t })))),
          el('tbody', {}, def.outputs.map(o => el('tr', {}, [el('td', {}, addrSel(o, QADDR, usedQ)), el('td', {}, nameIn(o)), el('td', {}, sel(OUT_KINDS, o.kind, v => { o.kind = v; onChange(); render(); }, 'Type')),
            el('td', {}, o.kind === 'lampe' ? sel(Object.fromEntries(Object.keys(LAMP).map(k => [k, LAMP[k][0]])), o.color || 'gul', v => { o.color = v; onChange(); }, 'Farge') : null), el('td', {}, del(def.outputs, o))])))])),
        el('button', { type: 'button', class: 'btn ghost small', disabled: def.outputs.length >= 8, onclick: () => { const a = QADDR.find(z => !usedQ.includes(z)); def.outputs.push({ addr: a, name: 'H' + (def.outputs.length + 1) + '_Lampe', kind: 'lampe', color: 'gul' }); onChange(); render(); } }, '+ Utgang'));
    }
    render();
    return { el: box, render };
  }

  /* ---------- Standardoppsett ---------- */
  const FREE = {
    title: 'Fri programmering', task: '',
    inputs: [{ addr: 'I0.0', name: 'S1_Start', kind: 'no' }, { addr: 'I0.1', name: 'S0_Stopp', kind: 'nc' }, { addr: 'I0.2', name: 'S2_Bryter', kind: 'bryter' }, { addr: 'I0.3', name: 'B1_Giver', kind: 'giver' }],
    outputs: [{ addr: 'Q0.0', name: 'H1_Gronn', kind: 'lampe', color: 'gronn' }, { addr: 'Q0.1', name: 'H2_Rod', kind: 'lampe', color: 'rod' }, { addr: 'Q0.2', name: 'K1_Motor', kind: 'motor' }, { addr: 'Q0.3', name: 'P1_Summer', kind: 'summer' }],
    tests: []
  };
  const TEMPLATE = {
    title: 'Vifte med etterløp',
    task: 'Viften M1 i et bad skal gå når lysbryteren S1 er på. Når S1 slås av, skal viften gå videre i 10 sekunder før den stopper.\n\nLampa H1 skal lyse når viften går.',
    inputs: [{ addr: 'I0.0', name: 'S1_Lys', kind: 'bryter' }],
    outputs: [{ addr: 'Q0.0', name: 'M1_Vifte', kind: 'motor' }, { addr: 'Q0.1', name: 'H1_Vifte_gaar', kind: 'lampe', color: 'gronn' }],
    tests: [
      { title: 'Viften står stille når bryteren er av', hint: '', steps: [{ do: 'hele', sig: 'Q0.0', v: 0, s: 2 }] },
      { title: 'Viften starter når bryteren slås på', hint: '', steps: [{ do: 'sett', sig: 'I0.0', v: 1 }, { do: 'vent', s: 0.5 }, { do: 'forvent', sig: 'Q0.0', v: 1 }] },
      { title: 'Viften går i 10 s etter at bryteren er slått av, og stopper så', hint: 'Bruk en TOF-timer med PT = 10 s.', steps: [{ do: 'sett', sig: 'I0.0', v: 1 }, { do: 'vent', s: 1 }, { do: 'sett', sig: 'I0.0', v: 0 }, { do: 'hele', sig: 'Q0.0', v: 1, s: 9.5 }, { do: 'vent', s: 1 }, { do: 'forvent', sig: 'Q0.0', v: 0 }] },
      { title: 'Lampa lyser når viften går', hint: '', steps: [{ do: 'sett', sig: 'I0.0', v: 1 }, { do: 'vent', s: 0.5 }, { do: 'forvent', sig: 'Q0.1', v: 1 }, { do: 'sett', sig: 'I0.0', v: 0 }, { do: 'vent', s: 11 }, { do: 'forvent', sig: 'Q0.1', v: 0 }] }
    ]
  };

  /* ---------- Fri programmering ---------- */
  function freePage(main) {
    const def = normalize(EV.store.get('plsFri', null) || FREE);
    const draft = clone(def);
    const save = el('button', { type: 'button', class: 'btn small', disabled: true, onclick: () => { EV.store.set('plsFri', normalize(draft)); EV.clear(main); freePage(main); } }, 'Bruk endringene');
    const ed = ioEditor(draft, () => { save.disabled = false; });
    const extra = el('details', { class: 'figure pls-panel-ed' }, [el('summary', { text: 'Endre panelet: innganger og utganger' }), ed.el,
      el('div', { class: 'row' }, [save, el('button', { type: 'button', class: 'btn ghost small', onclick: () => { if (confirm('Tilbake til standardpanelet?')) { EV.store.set('plsFri', null); EV.clear(main); freePage(main); } } }, 'Standardpanel')]),
      el('p', { class: 'small muted', text: 'Programmet ditt beholdes. Navnene er symbolene du bruker i programmet. Endrer du et navn, må du bruke det nye navnet i programmet, eller adressen.' })]);
    P.taskPage(main, custom(def, 'fri', {
      title: 'Fri programmering', level: 'Fritt',
      blurb: 'Lag hva du vil: velg knapper, brytere, givere, lamper, kontaktorer, motorer og summere, programmer i stigediagram og koble opp skapet.',
      task: '<p>Her finnes ingen krav. Bruk panelet til å prøve ut ideer, øve på timere og tellere eller lage din egen oppgave. Programmet lagres i nettleseren, og du kan dele det med <b>Del programmet</b>.</p><p>Vil du heller styre et ferdig anlegg fritt? Åpne <a href="#/pls/garasje">garasjeporten</a> eller <a href="#/pls/lampe">lampa</a>. Kravene der er bare til hjelp. Vil du lage en oppgave med krav til andre, bruk <a href="#/pls/lag">lærermodus</a>.</p>'
    }), { extra });
  }

  /* ---------- Lærermodus ---------- */
  function teacherPage(main) {
    let def = normalize(EV.store.get('plsUtkast', null) || TEMPLATE);
    main.append(el('section', { class: 'page-head' }, [
      el('p', { class: 'eyebrow' }, [el('a', { href: '#/pls', text: 'PLS' }), ' · Lærermodus']),
      el('h1', { text: 'Lag en PLS-oppgave' }),
      el('p', { class: 'lead', text: 'Velg innganger og utganger, skriv oppgaven og lag krav som testes automatisk. Prøv oppgaven selv, lag et løsningsforslag, og del den som en lenke. Elevene får panel, koblingsskap, stigediagram, tidsdiagram og kravtester, som i de ferdige oppgavene.' })]));
    const root = el('div', { class: 'pls-teach' }); main.append(root);
    /* W er arbeidskopien som feltene redigerer. Den ryddes (normalize) til def hver gang noe endres. */
    const W = clone(def);
    const commit = () => { def = normalize(W); EV.store.set('plsUtkast', def); renderTests(); updShare(); };

    /* Oppgaven */
    const title = el('input', { type: 'text', maxlength: 80, 'aria-label': 'Tittel' }); title.value = W.title;
    const task = el('textarea', { rows: 5, maxlength: 4000, 'aria-label': 'Oppgavetekst' }); task.value = W.task;
    title.addEventListener('change', () => { W.title = title.value; commit(); });
    task.addEventListener('change', () => { W.task = task.value; commit(); });
    root.append(el('section', { class: 'figure' }, [el('h2', { text: '1 Oppgaven' }), el('label', { class: 'pls-field' }, ['Tittel', title]), el('label', { class: 'pls-field' }, ['Oppgavetekst (tom linje gir nytt avsnitt)', task])]));

    /* I/O */
    const ioBox = ioEditor(W, () => { commit(); });
    root.append(el('section', { class: 'figure' }, [el('h2', { text: '2 Anlegget' }), el('p', { class: 'small muted', text: 'Trykknapper fjærer tilbake. Brytere og givere blir stående til de klikkes igjen. Motorer styres via en kontaktor i skapet. NC-knapper gir 1 når de ikke er trykket.' }), ioBox.el]));

    /* Krav */
    const testsBox = el('div');
    root.append(el('section', { class: 'figure' }, [el('h2', { text: '3 Krav' }), el('p', { class: 'small muted', html: 'Hvert krav kjøres på et nytt anlegg der alt er av og ingen knapper er trykket. Stegene kjøres i rekkefølge. <b>Sjekk at</b> ser på utgangen akkurat da. <b>Sjekk hele tiden</b> passer på at utgangen ikke endrer seg i en periode, for eksempel at en lampe ikke tenner for tidlig.' }), testsBox]));
    function renderTests() {
      EV.clear(testsBox);
      const sigs = (kind) => Object.fromEntries((kind === 'in' ? W.inputs : W.outputs).map(x => [x.addr, x.addr + ' ' + label(x.name)]));
      W.tests.forEach((t, ti) => {
        const ttl = el('input', { type: 'text', maxlength: 160, 'aria-label': 'Kravet' }); ttl.value = t.title;
        ttl.addEventListener('change', () => { t.title = ttl.value; commit(); });
        const hint = el('input', { type: 'text', maxlength: 300, placeholder: 'Hint til eleven når kravet ikke er oppfylt (valgfritt)', 'aria-label': 'Hint' }); hint.value = t.hint || '';
        hint.addEventListener('change', () => { t.hint = hint.value; commit(); });
        const list = el('ol', { class: 'pls-steps' });
        t.steps.forEach((st, si) => {
          const row = el('li', { class: 'row' });
          row.append(sel(STEPS, st.do, v => { st.do = v; if (v === 'trykk' || v === 'sett') st.sig = W.inputs[0] && W.inputs[0].addr; if (v === 'forvent' || v === 'hele') st.sig = W.outputs[0] && W.outputs[0].addr; if (st.s == null) st.s = v === 'trykk' ? 0.3 : 1; if (st.v == null) st.v = 1; commit(); }, 'Steg'));
          if (st.do !== 'vent') row.append(sel(sigs(st.do === 'trykk' || st.do === 'sett' ? 'in' : 'out'), st.sig, v => { st.sig = v; commit(); }, 'Signal'));
          if (st.do === 'sett') row.append(sel({ 1: 'på / inne', 0: 'av / ute' }, String(st.v), v => { st.v = +v; commit(); }, 'Verdi'));
          if (st.do === 'forvent' || st.do === 'hele') row.append(el('span', { text: 'er' }), sel({ 1: 'på', 0: 'av' }, String(st.v), v => { st.v = +v; commit(); }, 'Verdi'));
          if (st.do === 'trykk' || st.do === 'vent' || st.do === 'hele') {
            const s = el('input', { type: 'number', min: 0, max: 600, step: 0.1, class: 'pls-sec', 'aria-label': 'Sekunder' }); s.value = st.s;
            s.addEventListener('change', () => { st.s = +s.value; commit(); });
            EV.append(row, [st.do === 'hele' ? el('span', { text: 'i' }) : null, s, el('span', { text: 's' })]);
          }
          row.append(el('button', { type: 'button', class: 'chip', 'aria-label': 'Flytt opp', disabled: si === 0, onclick: () => { t.steps.splice(si - 1, 0, t.steps.splice(si, 1)[0]); commit(); } }, '↑'),
            el('button', { type: 'button', class: 'chip', 'aria-label': 'Fjern steget', onclick: () => { t.steps.splice(si, 1); commit(); } }, '✕'));
          list.append(row);
        });
        testsBox.append(el('div', { class: 'pls-krav' }, [
          el('div', { class: 'row' }, [el('b', { text: 'Krav ' + (ti + 1) }), ttl, el('button', { type: 'button', class: 'chip', 'aria-label': 'Slett kravet', onclick: () => { if (confirm('Slette kravet?')) { W.tests.splice(ti, 1); commit(); } } }, '✕')]),
          list,
          el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn ghost small', onclick: () => { t.steps.push(W.inputs.length ? { do: 'trykk', sig: W.inputs[0].addr, s: 0.3 } : { do: 'vent', s: 1 }); commit(); } }, '+ Steg'), hint])]));
      });
      testsBox.append(el('button', { type: 'button', class: 'btn ghost', disabled: W.tests.length >= 20, onclick: () => { W.tests.push({ title: 'Nytt krav', hint: '', steps: [{ do: 'vent', s: 0.5 }] }); commit(); } }, '+ Krav'));
    }
    renderTests();

    /* Prøv, løsningsforslag og deling */
    const results = el('div'), solInfo = el('p', { class: 'small' }), shareHost = el('div');
    const withSol = el('input', { type: 'checkbox' });
    withSol.checked = W.share !== false;
    withSol.addEventListener('change', () => { W.share = withSol.checked ? undefined : false; commit(); });
    function updShare() {
      EV.clear(shareHost);
      solInfo.textContent = def.solution ? 'Oppgaven har et løsningsforslag (' + def.solution.networks.length + ' nettverk).' : 'Oppgaven har ikke noe løsningsforslag ennå. Lag et ved å prøve oppgaven selv.';
    }
    function runAll() {
      EV.clear(results);
      const sc = custom(def, 'utkast');
      if (!sc.tests.length) { results.append(el('p', { class: 'small', text: 'Det er ingen krav å kjøre.' })); return; }
      const empty = P.runTests(sc, P.emptyProgram());
      const passEmpty = empty.filter(r => r.ok).length;
      if (passEmpty) results.append(EV.callout('trap', 'Noen krav består selv med et tomt program', empty.filter(r => r.ok).map(r => esc(r.title)).join('<br>') + '<br>Det er greit for krav som «skal ikke tenne», men et krav som bare består, tester ikke noe. Legg gjerne inn et steg som sjekker at noe faktisk skjer.'));
      if (!def.solution) { results.append(el('p', { class: 'small', text: 'Lag et løsningsforslag for å se at kravene kan oppfylles.' })); return; }
      const res = P.runTests(sc, def.solution);
      results.append(el('ul', { class: 'pls-tests' }, res.map(r => el('li', { class: r.ok ? 'ok' : 'bad' }, [el('span', { class: 'mark', text: r.ok ? '✓' : '✗' }), el('div', {}, [el('span', { text: r.title }), r.ok ? null : el('div', { class: 'small detail', text: r.detail })])]))));
      results.append(el('p', { class: 'small', text: res.every(r => r.ok) ? 'Løsningsforslaget oppfyller alle kravene.' : 'Løsningsforslaget oppfyller ikke alle kravene. Rett kravene eller løsningen.' }));
    }
    root.append(el('section', { class: 'figure' }, [el('h2', { text: '4 Prøv og lag løsningsforslag' }),
      el('p', { class: 'small', html: 'Åpne oppgaven slik eleven ser den, og programmer en løsning der. Kom så tilbake hit og hent programmet som løsningsforslag.' }),
      el('div', { class: 'row' }, [el('a', { class: 'btn', href: '#/pls/utkast' }, 'Prøv oppgaven'),
        el('button', { type: 'button', class: 'btn ghost', onclick: () => {
          const p = EV.store.get('pls:utkast', null);
          if (!P.validProg(p) || !p.networks.some(n => n.cells.some(r => r.some(c => c)))) { alert('Fant ikke noe program fra prøven. Trykk «Prøv oppgaven» og lag programmet der først.'); return; }
          W.solution = clone(p); commit(); runAll();
        } }, 'Hent programmet fra prøven som løsningsforslag'),
        el('button', { type: 'button', class: 'btn ghost', onclick: () => { delete W.solution; commit(); runAll(); } }, 'Fjern løsningsforslaget')]),
      solInfo,
      el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn ghost', onclick: runAll }, 'Kjør kravene')]), results]));
    root.append(el('section', { class: 'figure' }, [el('h2', { text: '5 Del oppgaven' }),
      el('label', { class: 'row small' }, [withSol, 'Ta med løsningsforslaget (eleven kan da se det med knappen «Løsningsforslag»)']),
      el('div', { class: 'row' }, [el('button', { type: 'button', class: 'btn', onclick: async () => {
        const s = clone(def); if (s.share === false) delete s.solution; delete s.share;
        EV.clear(shareHost); shareHost.append(shareBox(await encode({ v: 1, s }), 'oppgaven'));
      } }, 'Lag lenke og kode'),
        el('button', { type: 'button', class: 'btn ghost', onclick: () => { if (confirm('Starte på nytt fra eksempeloppgaven? Utkastet ditt slettes.')) { EV.store.set('plsUtkast', null); EV.clear(main); teacherPage(main); } } }, 'Start på nytt')]),
      shareHost,
      el('p', { class: 'small muted', text: 'Utkastet lagres i denne nettleseren. Vil du endre en oppgave du har delt, åpner du lenken og velger «Rediger i lærermodus».' })]));
    updShare();
  }

  /* ---------- Åpne delt lenke ---------- */
  function sharedPage(main, code) {
    const wait = el('p', { text: 'Åpner …' }); main.append(wait);
    decode(code).then(r => {
      if (!wait.isConnected) return;
      EV.clear(main);
      if (r.id) { P.taskPage(main, P.scenarios.find(s => s.id === r.id), { prog: r.p }); history.replaceState(null, '', '#/pls/' + r.id); document.title = main.querySelector('h1').textContent + ' · Elektroverkstedet'; return; }
      const id = 'delt-' + hashOf(JSON.stringify([r.s.title, r.s.inputs, r.s.outputs, r.s.tests]));
      const extra = el('div', { class: 'row small' }, [el('span', { class: 'muted', text: 'Delt oppgave.' }),
        el('button', { type: 'button', class: 'btn ghost small', onclick: () => {
          if (EV.store.get('plsUtkast', null) && !confirm('Erstatte utkastet ditt i lærermodus med denne oppgaven?')) return;
          EV.store.set('plsUtkast', r.s); location.hash = '#/pls/lag';
        } }, 'Rediger i lærermodus')]);
      P.taskPage(main, custom(r.s, id), { prog: r.p, extra });
      document.title = r.s.title + ' · Elektroverkstedet';
    }).catch(e => {
      EV.clear(main);
      main.append(el('section', { class: 'page-head' }, [el('h1', { text: 'Kunne ikke åpne lenken' }), el('p', { class: 'lead', text: e.message })]), el('p', {}, el('a', { href: '#/pls', text: '← Til PLS-siden' })));
    });
  }

  /** Feltet på PLS-siden der du limer inn en kode eller lenke. */
  function openBox() {
    const inp = el('input', { type: 'text', placeholder: 'Lim inn lenke eller kode', 'aria-label': 'Lenke eller kode' });
    const msg = el('p', { class: 'small', role: 'status' });
    const go = () => decode(inp.value).then(() => { const m = /#\/pls\/delt\/([A-Za-z0-9_-]+)/.exec(inp.value); location.hash = '#/pls/delt/' + (m ? m[1] : inp.value.trim()); }, e => { msg.textContent = e.message; });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    return el('div', { class: 'figure pls-open' }, [el('h3', { text: 'Åpne delt oppgave eller program' }), el('div', { class: 'row' }, [inp, el('button', { type: 'button', class: 'btn', onclick: go }, 'Åpne')]), msg]);
  }

  P.egen = { normalize, custom, encode, decode, shareBox, freePage, teacherPage, sharedPage, openBox, stepText, FREE, TEMPLATE, utkast: () => custom(EV.store.get('plsUtkast', null) || TEMPLATE, 'utkast') };
})(window.EV);
