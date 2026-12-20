/* Plattform: får Elektroverkstedet til å virke både på GitHub Pages og som claude.ai-artifact.
   - Dialoger (confirm/alert) bygges inn i siden når nettleserens egne er blokkert
   - Nedlasting via downloads-capability
   - Synk av all fremgang (ev:-nøklene) mellom enheter via db
   Lastes rett etter core.js. */
(function (EV) {
  'use strict';
  const SHIM = !!(window.claude && window.claude.shim);            // GitHub-lagring fra js/sky.js
  const ART = !!(window.claude && window.claude.use) && !SHIM;     // ekte claude.ai-artifact
  const SKY = ART || SHIM;
  EV.artifact = ART;

  /* ---------- localStorage kan mangle i en sandkasse: bruk minne i stedet ---------- */
  let lsOk = true;
  try { const k = '__evtest'; localStorage.setItem(k, '1'); localStorage.removeItem(k); } catch (e) { lsOk = false; }
  if (!lsOk) {
    const m = new Map();
    const mem = {
      getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(String(k), String(v)); },
      removeItem: k => { m.delete(k); }, clear: () => m.clear(), key: i => [...m.keys()][i] ?? null,
      get length() { return m.size; }
    };
    try { Object.defineProperty(window, 'localStorage', { value: mem, configurable: true }); } catch (e) { /* ignorer */ }
  }

  /* ---------- Toast ---------- */
  EV.toast = function (msg) {
    const t = document.createElement('div');
    t.className = 'ev-toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2800);
  };

  /* ---------- Dialog i siden ---------- */
  EV.dialog = function (msg, opts, cb) {
    opts = opts || {};
    const back = document.createElement('div');
    back.className = 'ev-dlg-back';
    const box = document.createElement('div');
    box.className = 'ev-dlg'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    const p = document.createElement('p'); p.textContent = msg;
    const row = document.createElement('div'); row.className = 'ev-dlg-row';
    const close = ok => { back.remove(); document.removeEventListener('keydown', key, true); if (cb) cb(ok); };
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); close(false); } };
    if (opts.cancel !== false) {
      const c = document.createElement('button'); c.type = 'button'; c.className = 'btn ghost'; c.textContent = opts.cancel || 'Avbryt';
      c.onclick = () => close(false); row.appendChild(c);
    }
    const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'btn'; ok.textContent = opts.ok || 'OK';
    ok.onclick = () => close(true); row.appendChild(ok);
    box.append(p, row); back.appendChild(box);
    back.addEventListener('click', e => { if (e.target === back) close(false); });
    document.addEventListener('keydown', key, true);
    document.body.appendChild(back);
    ok.focus();
  };

  if (ART) {
    // confirm() kan ikke vente på svar i en sandkasse. Vi viser en egen dialog, og ved «Ja»
    // klikker vi den samme knappen på nytt – da svarer confirm() ja med en gang.
    let sist = null, jaNeste = false;
    document.addEventListener('click', e => { sist = e.target.closest ? e.target.closest('button,a,input,label,[onclick]') || e.target : e.target; }, true);
    window.confirm = function (msg) {
      if (jaNeste) { jaNeste = false; return true; }
      const t = sist;
      EV.dialog(String(msg), { ok: 'Ja', cancel: 'Avbryt' }, ok => {
        if (ok && t && t.isConnected) { jaNeste = true; t.click(); jaNeste = false; }
      });
      return false;
    };
    window.alert = function (msg) { EV.dialog(String(msg), { cancel: false }); };
    window.print = function () { EV.dialog('Utskrift er ikke tilgjengelig inne i appen. Åpne GitHub Pages-versjonen av Elektroverkstedet for å skrive ut.', { cancel: false }); };
  }

  /* ---------- Nedlasting ---------- */
  EV.lastNed = async function (filnavn, tekst, mime) {
    if (ART) {
      try {
        const d = await window.claude.use('downloads');
        if (!d) throw { code: 'unavailable' };
        await d.save({ filename: filnavn, data: tekst });
        EV.toast('Lagret: ' + filnavn);
      } catch (e) { EV.toast(e && e.code === 'declined' ? 'Avbrutt' : 'Nedlasting er ikke tilgjengelig her'); }
      return;
    }
    const blob = new Blob([tekst], { type: (mime || 'text/plain') + ';charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filnavn;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  /* Tegn siden på nytt uten å laste den inn igjen */
  EV.reload = function () { window.dispatchEvent(new HashChangeEvent('hashchange')); };

  /* ---------- Studietid: minutter med aktiv bruk per dag ---------- */
  EV.dag = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  EV.studieLyttere = [];
  (function () {
    let aktiv = Date.now(), sek = 0;
    ['pointerdown', 'keydown', 'wheel', 'touchstart', 'input'].forEach(e => window.addEventListener(e, () => { aktiv = Date.now(); }, { passive: true, capture: true }));
    setInterval(() => {
      if (document.visibilityState !== 'visible' || Date.now() - aktiv > 120000) return;
      sek += 15;
      if (sek < 60) return;
      sek -= 60;
      const m = EV.store.get('studietid', {}), d = EV.dag();
      m[d] = (m[d] || 0) + 1;
      const ks = Object.keys(m).sort(); while (ks.length > 400) delete m[ks.shift()];
      EV.store.set('studietid', m);
      EV.studieLyttere.forEach(f => { try { f(m[d], d); } catch (e) { /* ignorer */ } });
    }, 15000);
  })();

  /* ---------- Synk mellom enheter ----------
     Hver ev:-nøkkel er ett dokument data/users/{id}/ev.<nøkkel> = {k, v, t}.
     Nyeste tidsstempel vinner per nøkkel. Slettede nøkler lagres med v = null. */
  const PFX = 'ev:', TK = 'evsky:t', HK = 'evsky:h';
  const hash = s => { if (s == null) return ''; let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return s.length + ':' + h.toString(36); };
  const lesJ = (k, f) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || f; } catch (e) { return f; } };
  const tmap = lesJ(TK, {}), hmap = lesJ(HK, {});
  const lagreMeta = () => { try { localStorage.setItem(TK, JSON.stringify(tmap)); localStorage.setItem(HK, JSON.stringify(hmap)); } catch (e) { /* ignorer */ } };
  const lokale = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(PFX)) o[k.slice(PFX.length)] = localStorage.getItem(k); } return o; };
  const synligeEndringer = new Set();

  const sky = EV.sky = { status: SKY ? 'kobler' : 'lokal', klar: false, lyttere: [] };
  function setStatus(s) {
    sky.status = s;
    const n = document.getElementById('ev-sky');
    if (n) { n.textContent = { ok: '☁ Synket', lagrer: '☁ Lagrer…', kobler: '☁ Kobler til…', feil: '⚠ Ikke synket', lokal: '' }[s] || ''; n.hidden = s === 'lokal'; }
  }
  sky.onChange = fn => sky.lyttere.push(fn);

  // Finn nøkler som er endret siden sist (også de som er skrevet rett i localStorage)
  function skann() {
    const cur = lokale(), now = Date.now();
    new Set([...Object.keys(cur), ...Object.keys(hmap)]).forEach(k => {
      const h = hash(cur[k] ?? null);
      if (h !== (hmap[k] || '')) {
        if (!(k in hmap) && !(k in tmap)) tmap[k] = sky.klar ? now : 0; // fantes før synk ble slått på: eldst
        else tmap[k] = now;
        hmap[k] = h; synligeEndringer.add(k);
      }
    });
    lagreMeta();
  }

  let col = null, uid = '', opptatt = false, tid = 0, skitne = new Set();
  const ref = k => window.__evdb.doc('data/users/' + uid + '/ev.' + k);

  async function push() {
    if (!col || opptatt || !sky.klar) return;
    skann();
    synligeEndringer.forEach(k => skitne.add(k)); synligeEndringer.clear();
    if (!skitne.size) return;
    opptatt = true; setStatus('lagrer');
    try {
      const cur = lokale();
      for (const k of [...skitne]) {
        const v = cur[k] ?? null;
        const t = tmap[k] || Date.now();
        await ref(k).set({ k, v, t });
        tmap[k] = t; skitne.delete(k);
      }
      lagreMeta();
      setStatus('ok');
    } catch (e) {
      setStatus(e && e.code === 'unavailable' ? 'kobler' : 'feil');
      setTimeout(planlegg, 4000 + Math.random() * 2000);
    }
    opptatt = false;
    if (skitne.size) planlegg();
  }
  function planlegg() { clearTimeout(tid); tid = setTimeout(push, 1500); }

  async function pull() {
    if (!col) return false;
    const timer = setTimeout(() => setStatus('kobler'), 10000);
    let endret = false;
    try {
      const snap = await col.get();
      clearTimeout(timer);
      skann();
      const fjern = {};
      snap.docs.forEach(d => {
        if (!d.id.startsWith('ev.')) return;
        const r = d.data(); if (!r || typeof r.k !== 'string') return;
        fjern[r.k] = true;
        const lt = tmap[r.k] || 0;
        if ((r.t || 0) > lt) {
          try { if (r.v == null) localStorage.removeItem(PFX + r.k); else localStorage.setItem(PFX + r.k, r.v); } catch (e) { /* ignorer */ }
          tmap[r.k] = r.t; hmap[r.k] = hash(r.v ?? null); synligeEndringer.delete(r.k); endret = true;
        } else if (lt > (r.t || 0)) skitne.add(r.k);
      });
      Object.keys(lokale()).forEach(k => { if (!fjern[k]) skitne.add(k); });
      lagreMeta();
      setStatus('ok');
    } catch (e) { clearTimeout(timer); setStatus('feil'); }
    return endret;
  }

  function etterPull() {
    const th = EV.store.get('theme', null);
    if (th) document.documentElement.dataset.theme = th;
    EV.reload();
    sky.lyttere.forEach(f => { try { f(); } catch (e) { /* ignorer */ } });
  }

  async function startSky() {
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      if (!db || !user) { setStatus('lokal'); return; }
      uid = await user.id();
      if (!uid) { setStatus('lokal'); return; }
      window.__evdb = db;
      col = db.collection('data/users/' + uid);
      const endret = await pull();
      sky.klar = true;
      if (endret) etterPull();
      planlegg();
      setInterval(() => { skann(); if (synligeEndringer.size) planlegg(); }, 20000);
    } catch (e) { setStatus('lokal'); }
  }

  if (SKY) {
    const orig = EV.store.set;
    EV.store.set = function (k, v) { orig.call(EV.store, k, v); if (sky.klar) planlegg(); };
    document.addEventListener('visibilitychange', async () => {
      if (!sky.klar) return;
      if (document.visibilityState === 'hidden') { clearTimeout(tid); push(); }
      else if (!opptatt) { if (await pull()) etterPull(); planlegg(); }
    });
    document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
      const nav = document.querySelector('.topnav');
      if (nav && ART) { const s = document.createElement('span'); s.id = 'ev-sky'; s.className = 'ev-sky'; s.hidden = true; nav.prepend(s); }
      setStatus(sky.status);
    }, 0));
    startSky();
  }
})(window.EV);
