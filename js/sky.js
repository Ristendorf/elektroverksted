/* Skylagring for huben: alle data lagres i det private GitHub-repoet ditt (standard Ristendorf/studiedata).
   - Gir sidene et db-API som likner det claude.ai-artifactene brukte (doc, collection, get, set, add,
     update, delete, onSnapshot, orderBy, limit, where), så appene kunne flyttes over nesten uendret.
   - Hver app har sitt eget navnerom og sin egen fil i repoet: <ns>.json = {v:1, docs:{sti:{d, t}}}.
     d er dokumentet (null = slettet), t er tidspunktet det ble endret. Nyeste t vinner per dokument.
   - Lagres først i nettleseren (virker uten nett), og synkes til GitHub noen sekunder etter hver endring.
   - Tilgangen er en GitHub-nøkkel (fine-grained token) som bare gjelder datarepoet. Den ligger bare i
     nettleseren på enheten din.
   Bruk: <script src="js/sky.js" data-ns="panel"></script> før appens egne skript. */
(function () {
  'use strict';
  if (window.claude && window.claude.use && !window.claude.shim) return; // ekte claude.ai-artifact: bruk plattformens egen db

  const me = document.currentScript;
  const NS = (me && me.dataset.ns) || 'felles';
  const BAR = !(me && me.dataset.bar === '0') && window.self === window.top;
  const CFGK = 'sky:cfg', CACHEK = 'sky:ns:' + NS;

  const ls = {
    get(k, f) { try { const v = localStorage.getItem(k); return v == null ? f : JSON.parse(v); } catch (e) { return f; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  const clone = o => (o == null ? o : JSON.parse(JSON.stringify(o)));
  const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
  function dypFlett(a, b) {
    const o = isObj(a) ? Object.assign({}, a) : {};
    for (const k of Object.keys(b)) o[k] = isObj(b[k]) && isObj(o[k]) ? dypFlett(o[k], b[k]) : clone(b[k]);
    return o;
  }

  /* ---------- Konfigurasjon ---------- */
  const cfg = () => Object.assign({ repo: 'Ristendorf/studiedata', branch: 'main', token: '' }, ls.get(CFGK, {}));
  function lagreCfg(c) { ls.set(CFGK, c); }

  /* ---------- Lokal kopi ---------- */
  let cache = ls.get(CACHEK, null) || { docs: {}, skitten: false };
  if (!cache.docs) cache = { docs: {}, skitten: false };
  let sist = Date.now();
  const tid = () => { const n = Date.now(); sist = n > sist ? n : sist + 1; return sist; };
  function lagreCache() {
    if (slettet) return;
    if (!ls.set(CACHEK, cache)) status('full', 'Nettleserlageret er fullt. Endringer lagres bare i GitHub.');
  }

  /* ---------- Lyttere ---------- */
  const lyttere = new Set();
  let varsling = false;
  function varsle() {
    if (varsling) return;
    varsling = true;
    queueMicrotask(() => { varsling = false; lyttere.forEach(l => { try { l(); } catch (e) { console.error(e); } }); });
  }

  /* ---------- Snapshots ---------- */
  const META = { fromCache: false, hasPendingWrites: false };
  function docSnap(path) {
    const r = cache.docs[path], d = r && r.d;
    const id = path.split('/').pop();
    return { id, ref: docRef(path), exists: !!d, metadata: META, data: () => (d ? clone(d) : undefined), get: f => (d ? clone(d[f]) : undefined) };
  }
  function iKolleksjon(col) {
    const pre = col + '/';
    return Object.keys(cache.docs).filter(p => p.startsWith(pre) && p.indexOf('/', pre.length) < 0 && cache.docs[p].d);
  }
  function hent(obj, felt) { return felt.split('.').reduce((o, k) => (o == null ? o : o[k]), obj); }
  function querySnap(q) {
    let liste = iKolleksjon(q.col).map(docSnap);
    q.where.forEach(([f, op, v]) => {
      liste = liste.filter(s => {
        const x = hent(s.data(), f);
        switch (op) {
          case '==': return x === v; case '!=': return x !== v; case '<': return x < v; case '<=': return x <= v;
          case '>': return x > v; case '>=': return x >= v; case 'in': return Array.isArray(v) && v.includes(x);
          case 'array-contains': return Array.isArray(x) && x.includes(v); default: return true;
        }
      });
    });
    q.order.forEach(([f, dir]) => {
      const m = dir === 'desc' ? -1 : 1;
      liste.sort((a, b) => { const x = hent(a.data(), f), y = hent(b.data(), f); return x === y ? 0 : x == null ? 1 : y == null ? -1 : x < y ? -m : m; });
    });
    if (q.lim != null) liste = liste.slice(0, q.lim);
    return { docs: liste, size: liste.length, empty: !liste.length, metadata: META, forEach: f => liste.forEach(f) };
  }

  /* ---------- Skriving ---------- */
  function skriv(path, d) {
    // Før første vellykkede synk på denne enheten får skrivinger en «foreløpig» tid,
    // så standardverdier en app lager ved oppstart ikke overskriver det som allerede ligger i skyen.
    const t = cache.hentet ? tid() : (cache.forel = (cache.forel || 0) + 1);
    cache.docs[path] = { d: d == null ? null : clone(d), t };
    cache.skitten = true;
    lagreCache(); varsle(); planlegg();
  }
  const nyId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

  function docRef(path) {
    path = String(path).replace(/^\/+|\/+$/g, '');
    return {
      id: path.split('/').pop(), path,
      async get() { return docSnap(path); },
      async set(data, opt) {
        const cur = cache.docs[path] && cache.docs[path].d;
        skriv(path, opt && opt.merge && cur ? dypFlett(cur, data) : clone(data));
      },
      async update(data) {
        const cur = cache.docs[path] && cache.docs[path].d;
        if (!cur) { const e = new Error('Dokumentet finnes ikke: ' + path); e.code = 'not-found'; throw e; }
        const o = clone(cur);
        for (const [k, v] of Object.entries(data)) {
          const ks = k.split('.'); let p = o;
          for (let i = 0; i < ks.length - 1; i++) { if (!isObj(p[ks[i]])) p[ks[i]] = {}; p = p[ks[i]]; }
          if (v && v.__delete__) delete p[ks[ks.length - 1]]; else p[ks[ks.length - 1]] = clone(v);
        }
        skriv(path, o);
      },
      async delete() { if (cache.docs[path]) skriv(path, null); },
      collection: c => colRef(path + '/' + c),
      onSnapshot(cb, err) {
        let forrige;
        const l = () => { const s = docSnap(path), j = JSON.stringify(s.data() || null); if (j !== forrige) { forrige = j; cb(s); } };
        lyttere.add(l); setTimeout(l, 0);
        return () => lyttere.delete(l);
      }
    };
  }
  function query(q) {
    return {
      doc: id => docRef(q.col + '/' + (id || nyId())),
      async add(data) { const r = docRef(q.col + '/' + nyId()); await r.set(data); return r; },
      async get() { return querySnap(q); },
      orderBy: (f, dir) => query(Object.assign({}, q, { order: q.order.concat([[f, dir || 'asc']]) })),
      limit: n => query(Object.assign({}, q, { lim: n })),
      where: (f, op, v) => query(Object.assign({}, q, { where: q.where.concat([[f, op, v]]) })),
      onSnapshot(cb, err) {
        let forrige;
        const l = () => { const s = querySnap(q), j = JSON.stringify(s.docs.map(d => [d.id, d.data()])); if (j !== forrige) { forrige = j; cb(s); } };
        lyttere.add(l); setTimeout(l, 0);
        return () => lyttere.delete(l);
      }
    };
  }
  function colRef(col) { return query({ col: String(col).replace(/^\/+|\/+$/g, ''), order: [], where: [], lim: null }); }
  const db = { doc: docRef, collection: colRef };

  /* ---------- GitHub ---------- */
  const fil = () => NS + '.json';
  function b64ut(s) { const b = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < b.length; i += 0x8000) r += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(r); }
  function b64inn(s) { const r = atob(s.replace(/\s/g, '')); const b = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) b[i] = r.charCodeAt(i); return new TextDecoder().decode(b); }
  async function gh(c, url, opt) {
    const r = await fetch('https://api.github.com/repos/' + c.repo + url, Object.assign({ cache: 'no-store' }, opt, {
      headers: Object.assign({ Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, (opt && opt.headers) || {})
    }));
    // GitHub sender utløpstiden for nøkkelen; de fleste nettlesere får ikke lese den, så datoen kan også skrives inn i oppsettet
    const ut = r.headers.get('github-authentication-token-expiration');
    if (ut && c.token === cfg().token) { const d = ut.slice(0, 10); if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d !== cfg().utloper) { const n = cfg(); n.utloper = d; lagreCfg(n); } }
    return r;
  }
  async function hentFjern(c, navn) {
    navn = navn || fil();
    const r = await gh(c, '/contents/' + navn + '?ref=' + encodeURIComponent(c.branch));
    if (r.status === 404) return { data: { v: 1, docs: {} }, sha: null };
    if (!r.ok) throw Object.assign(new Error('GitHub svarte ' + r.status), { status: r.status });
    const j = await r.json();
    let tekst;
    if (j.content && j.encoding === 'base64') tekst = b64inn(j.content);
    else { const r2 = await gh(c, '/contents/' + navn + '?ref=' + encodeURIComponent(c.branch), { headers: { Accept: 'application/vnd.github.raw+json' } }); tekst = await r2.text(); }
    let data; try { data = JSON.parse(tekst); } catch (e) { data = { v: 1, docs: {} }; }
    if (!data.docs) data.docs = {};
    return { data, sha: j.sha };
  }

  let synker = false, igjen = false, timer = 0, stat = 'lokal', statTekst = '', slettet = false;
  function planlegg(ms) { clearTimeout(timer); timer = setTimeout(synk, ms == null ? 4000 : ms); }

  async function synk() {
    const c = cfg();
    if (!c.token) { status('lokal'); return; }
    if (synker) { igjen = true; return; }
    synker = true; igjen = false;
    try {
      for (let forsok = 0; forsok < 4; forsok++) {
        status('synker');
        const { data, sha } = await hentFjern(c);
        let lokaltEndret = false, fjernTrenger = false;
        const alle = new Set([...Object.keys(cache.docs), ...Object.keys(data.docs)]);
        for (const p of alle) {
          const l = cache.docs[p], f = data.docs[p];
          if (!l) { cache.docs[p] = f; lokaltEndret = true; }
          else if (!f) { data.docs[p] = l; fjernTrenger = true; }
          else if ((f.t || 0) > (l.t || 0)) { cache.docs[p] = f; lokaltEndret = true; }
          else if ((l.t || 0) > (f.t || 0)) { data.docs[p] = l; fjernTrenger = true; }
        }
        if (lokaltEndret) varsle();
        if (fjernTrenger) {
          data.v = 1;
          const body = { message: 'Oppdater ' + fil(), content: b64ut(JSON.stringify(data, null, 1)), branch: c.branch };
          if (sha) body.sha = sha;
          const r = await gh(c, '/contents/' + fil(), { method: 'PUT', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
          if (r.status === 409 || r.status === 422) { await new Promise(res => setTimeout(res, 600 + Math.random() * 900)); continue; }
          if (!r.ok) throw Object.assign(new Error('GitHub svarte ' + r.status), { status: r.status });
        }
        cache.skitten = false; cache.hentet = true; lagreCache();
        status('ok');
        break;
      }
    } catch (e) {
      const s = e && e.status;
      status('feil', s === 401 ? 'GitHub-nøkkelen er ugyldig eller utløpt. Lag en ny og koble til på nytt.' : s === 403 || s === 404 ? 'Nøkkelen har ikke tilgang til ' + c.repo + '.' : navigator.onLine === false ? 'Ingen nett. Endringene lagres når du er på nett igjen.' : 'Kunne ikke synke: ' + (e.message || e));
      planlegg(30000);
    }
    synker = false;
    if (igjen) planlegg(500);
  }

  /* ---------- Status og appmeny ---------- */
  const statusLyttere = new Set();
  function status(s, tekst) {
    stat = s; statTekst = tekst || '';
    statusLyttere.forEach(f => { try { f(s, statTekst); } catch (e) { /* ignorer */ } });
  }

  window.addEventListener('online', () => planlegg(200));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (cache.skitten) synk(); } else planlegg(300); });
  setInterval(() => { if (document.visibilityState === 'visible') synk(); }, 60000);
  // Andre faner på samme nettsted kan ha skrevet til samme navnerom
  window.addEventListener('storage', e => { if (e.key === CACHEK && e.newValue) { try { cache = JSON.parse(e.newValue); varsle(); } catch (x) { /* ignorer */ } } });

  const sky = window.Sky = {
    ns: NS, db, cfg, synk: () => synk(),
    status: () => ({ s: stat, tekst: statTekst }),
    onStatus(f) { statusLyttere.add(f); f(stat, statTekst); return () => statusLyttere.delete(f); },
    koble(token, repo, utloper) { const c = cfg(); c.token = String(token || '').trim(); if (repo) c.repo = repo; c.utloper = utloper || ''; lagreCfg(c); return synk(); },
    // Dager til nøkkelen går ut (null hvis datoen ikke er kjent)
    dagerIgjen() { const u = cfg().utloper; if (!u) return null; const [y, m, d] = u.split('-').map(Number); const n = new Date(); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); },
    // Fjerner nøkkelen og alle lokale kopier på denne enheten. Dataene i GitHub blir liggende.
    async slettEnhet(tving) {
      if (cfg().token && !tving) { await synk(); if (cache.skitten) return 'usynket'; }
      clearTimeout(timer); slettet = true;
      try { localStorage.clear(); } catch (e) { /* ignorer */ }
      try { sessionStorage.clear(); } catch (e) { /* ignorer */ }
      try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch (e) { /* ignorer */ }
      return '';
    },
    async test(token, repo) {
      const c = Object.assign(cfg(), { token: String(token || '').trim(), repo: repo || cfg().repo });
      const r = await gh(c, '');
      if (r.status === 401) return 'Nøkkelen er ugyldig eller utløpt.';
      if (r.status === 404 || r.status === 403) return 'Nøkkelen har ikke tilgang til ' + c.repo + '.';
      if (!r.ok) return 'GitHub svarte ' + r.status + '.';
      const j = await r.json();
      if (!j.permissions || !j.permissions.push) return 'Nøkkelen kan lese, men ikke skrive. Gi den «Contents: Read and write».';
      return '';
    },
    loggUt() { const c = cfg(); c.token = ''; lagreCfg(c); status('lokal'); },
    // Les en annen apps data (f.eks. huben som viser studiefremgang). Bare lesing.
    les(ns) { const c = ls.get('sky:ns:' + ns, null); return (c && c.docs) || {}; },
    // Hent en annen apps fil fra GitHub og flett den inn i den lokale kopien (bare lesing)
    async hentNs(ns) {
      const lok = ls.get('sky:ns:' + ns, null) || { docs: {}, skitten: false };
      const c = cfg();
      if (c.token) {
        try {
          const { data } = await hentFjern(c, ns + '.json');
          for (const [p, f] of Object.entries(data.docs)) { const l = lok.docs[p]; if (!l || (f.t || 0) > (l.t || 0)) lok.docs[p] = f; }
          ls.set('sky:ns:' + ns, lok);
        } catch (e) { /* bruk lokal kopi */ }
      }
      return lok.docs;
    }
  };

  window.claude = {
    shim: true, db,
    async use(navn) {
      await new Promise(r => setTimeout(r, 0));
      if (navn === 'db') return db;
      if (navn === 'user') return { id: async () => 'meg' };
      if (navn === 'downloads') return {
        async save(o) {
          const blob = o.data instanceof Blob ? o.data : new Blob([o.data], { type: o.mimeType || (/\.html?$/.test(o.filename) ? 'text/html' : 'text/plain') + ';charset=utf-8' });
          const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = o.filename || 'fil.txt';
          document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1500);
        }
      };
      return null;
    }
  };

  /* ---------- Appmeny øverst på hver side ---------- */
  const APPER = [
    ['index.html', 'Kontrollpanel'], ['studie.html', 'Studier'], ['ask.html', 'ASK'], ['huskjop.html', 'Huskjøp'],
    ['studieplan.html', 'Studieplan'], ['rotasjon.html', 'Rotasjon']
  ];
  function meny() {
    const host = document.createElement('div');
    host.id = 'sky-meny';
    host.style.cssText = 'display:block;position:relative;z-index:40';
    const rot = host.attachShadow({ mode: 'open' });
    const her = (location.pathname.split('/').pop() || 'index.html');
    rot.innerHTML = `<style>
      :host{all:initial}
      nav{display:flex;align-items:center;gap:2px;padding:6px 10px;background:#14171c;color:#e9ecf1;font:500 13px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;overflow-x:auto;scrollbar-width:none}
      nav::-webkit-scrollbar{display:none}
      a{color:#c4cad4;text-decoration:none;padding:6px 10px;border-radius:7px;white-space:nowrap}
      a:hover{background:#262b33;color:#fff} a[aria-current]{background:#ffd23f;color:#14171c;font-weight:700}
      .sp{flex:1}
      button{font:inherit;color:#c4cad4;background:#262b33;border:0;border-radius:7px;padding:6px 10px;cursor:pointer;white-space:nowrap}
      button.feil{background:#5c1f1b;color:#ffd5cf} button.lokal{background:#3b3416;color:#ffe9a6}
      .dlg{position:fixed;inset:0;background:rgba(0,0,0,.5);display:grid;place-items:center;padding:16px;z-index:1000}
      .box{background:#fff;color:#17191c;border-radius:14px;max-width:520px;width:100%;padding:20px;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;max-height:90vh;overflow:auto}
      .box h2{margin:0 0 8px;font-size:19px} .box ol{padding-left:20px;margin:8px 0} .box li{margin:4px 0}
      .box input{width:100%;box-sizing:border-box;font:15px ui-monospace,monospace;padding:10px;border:1px solid #ccc;border-radius:8px;margin:4px 0 10px}
      .box label{font-size:13px;color:#555}
      .row{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:8px}
      .box button{background:#1f5eff;color:#fff;padding:10px 14px;font-weight:600}
      .box button.ghost{background:#eef0f3;color:#17191c} .box button.fare{color:#a3241b}
      .msg{min-height:1.4em;font-size:14px;color:#a3241b} .ok{color:#1a7a43}
      .box a{color:#1f5eff;padding:0}
      code{background:#f1f2f4;padding:1px 4px;border-radius:4px}
    </style><nav aria-label="Apper">${APPER.map(([h, t]) => `<a href="${h}"${h === her ? ' aria-current="page"' : ''}>${t}</a>`).join('')}<span class="sp"></span><button type="button" id="st">☁</button></nav>`;
    const st = rot.getElementById('st');
    sky.onStatus((s, t) => {
      st.className = s === 'feil' ? 'feil' : s === 'lokal' ? 'lokal' : '';
      st.textContent = { ok: '☁ Synket', synker: '☁ Synker…', feil: '⚠ Ikke synket', lokal: '☁ Koble til GitHub', full: '⚠ Lager fullt' }[s] || '☁';
      st.title = t || '';
      const dg = cfg().token ? sky.dagerIgjen() : null;
      if (dg != null && dg <= 14 && s !== 'feil') { st.className = 'lokal'; st.textContent = dg < 0 ? '⚠ Nøkkelen er utløpt' : '⚠ Nøkkel går ut om ' + dg + ' d'; st.title = 'Lag en ny nøkkel og lim den inn her.'; }
    });
    st.onclick = () => oppsett(rot);
    document.body.prepend(host);
  }
  function oppsett(rot) {
    const c = cfg();
    const d = document.createElement('div'); d.className = 'dlg';
    d.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-labelledby="h"><h2 id="h">Skylagring i GitHub</h2>
      <p>Alt du lagrer i huben ligger i det private repoet <code>${c.repo.replace(/</g, '')}</code>. Hver enhet trenger en nøkkel én gang:</p>
      <ol><li>Åpne <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com/settings/personal-access-tokens/new</a>.</li>
      <li>Gi den et navn, f.eks. «Hub – mobil», og velg utløpsdato (maks ett år).</li>
      <li>Under <b>Repository access</b>: velg <b>Only select repositories</b> og <b>studiedata</b>.</li>
      <li>Under <b>Permissions → Repository permissions</b>: sett <b>Contents</b> til <b>Read and write</b>.</li>
      <li>Trykk <b>Generate token</b>, kopier nøkkelen og lim den inn her.</li></ol>
      <label for="tok">Nøkkel (begynner med github_pat_)</label><input id="tok" type="password" autocomplete="off" spellcheck="false" value="">
      <label for="utl">Utløpsdato for nøkkelen (står på GitHub når du lager den, så får du varsel 14 dager før)</label><input id="utl" type="date" value="${(c.utloper || '').replace(/"/g, '')}">
      <label for="rep">Repo</label><input id="rep" value="${c.repo.replace(/"/g, '')}" spellcheck="false">
      <p class="msg${c.token ? ' ok' : ''}" id="msg">${c.token ? 'Koblet til. Status: ' + (statTekst || stat) + (sky.dagerIgjen() != null ? '. Nøkkelen går ut ' + c.utloper + '.' : '') : ''}</p>
      <div class="row">${c.token ? '<button type="button" class="ghost" id="ut">Koble fra</button><button type="button" class="ghost" id="nu">Synk nå</button>' : ''}<button type="button" class="ghost fare" id="slett">Slett alt på denne enheten</button><button type="button" class="ghost" id="lukk">Lukk</button><button type="button" id="lagre">Koble til</button></div></div>`;
    rot.appendChild(d);
    const $ = id => d.querySelector('#' + id), msg = (t, ok) => { $('msg').textContent = t; $('msg').className = 'msg' + (ok ? ' ok' : ''); };
    const lukk = () => d.remove();
    $('lukk').onclick = lukk;
    d.addEventListener('click', e => { if (e.target === d) lukk(); });
    if ($('ut')) $('ut').onclick = () => { sky.loggUt(); msg('Koblet fra. Nøkkelen er fjernet, men en kopi av dataene ligger fortsatt i denne nettleseren. Bruk «Slett alt på denne enheten» for å fjerne den også.', true); };
    let bekreft = false;
    $('slett').onclick = async () => {
      if (!bekreft) { bekreft = true; $('slett').textContent = 'Trykk igjen for å slette'; msg('Dette fjerner nøkkelen og alle data denne nettleseren har lagret for nettstedet. Det som ligger i GitHub, blir liggende.'); return; }
      msg('Synker siste endringer…', true);
      let r = await sky.slettEnhet(bekreft === 'tving');
      if (r === 'usynket') { bekreft = 'tving'; $('slett').textContent = 'Slett likevel'; msg('Noen endringer er ikke lagret i GitHub ennå (' + (statTekst || 'ingen kontakt') + '). Trykk «Slett likevel» for å miste dem.'); return; }
      msg('Alt er slettet fra denne enheten.', true);
      setTimeout(() => { try { localStorage.clear(); } catch (e) { /* ignorer */ } location.reload(); }, 900);
    };
    if ($('nu')) $('nu').onclick = async () => { msg('Synker…', true); await synk(); msg(stat === 'ok' ? 'Synket.' : statTekst, stat === 'ok'); };
    $('lagre').onclick = async () => {
      const tok = $('tok').value.trim(), repo = $('rep').value.trim();
      if (!tok && cfg().token) { const n = cfg(); n.utloper = $('utl').value; lagreCfg(n); status(stat, statTekst); msg('Utløpsdatoen er lagret.', true); return; }
      if (!tok) { msg('Lim inn nøkkelen først.'); return; }
      msg('Sjekker nøkkelen…', true);
      try {
        const feil = await sky.test(tok, repo);
        if (feil) { msg(feil); return; }
        await sky.koble(tok, repo, $('utl').value);
        msg('Koblet til! Dataene dine hentes nå.', true);
        setTimeout(() => location.reload(), 900);
      } catch (e) { msg('Fikk ikke kontakt med GitHub: ' + (e.message || e)); }
    };
    $('tok').focus();
  }

  if (BAR) {
    if (document.body) meny(); else document.addEventListener('DOMContentLoaded', meny);
  }
  status(cfg().token ? 'synker' : 'lokal');
  if (cfg().token) planlegg(50);
})();
