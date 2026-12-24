/* Laster en privat app fra datarepoet (studiedata/apps/<app>.html) med nøkkelen fra skylagringen.
   Selve appen, med personlige tall, ligger aldri i dette offentlige repoet.
   Bruk: <script src="js/privat.js" data-app="ask"></script> */
(function () {
  'use strict';
  const me = document.currentScript;
  const APP = (me && me.dataset.app || '').replace(/[^a-z0-9_-]/gi, '');
  const CK = 'sky:app:' + APP;
  let cfg = {};
  try { cfg = Object.assign({ repo: 'Ristendorf/studiedata', branch: 'main', token: '' }, JSON.parse(localStorage.getItem('sky:cfg') || '{}')); } catch (e) { cfg = { repo: 'Ristendorf/studiedata', branch: 'main', token: '' }; }

  function vis(html) {
    const skriv = () => { document.open(); document.write(html); document.close(); };
    // Vent til lastesiden er helt ferdig. Skrives appen inn mens DOMContentLoaded pågår, blir siden blank ved andre besøk.
    if (document.readyState === 'complete') skriv(); else window.addEventListener('load', () => setTimeout(skriv, 0));
  }
  function melding(tittel, tekst) {
    const ut = () => {
      document.body.innerHTML = '';
      const box = document.createElement('main');
      box.style.cssText = 'max-width:520px;margin:12vh auto;padding:24px;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#17191c';
      const h = document.createElement('h1'); h.textContent = tittel; h.style.cssText = 'font-size:22px;margin:0 0 8px';
      const p = document.createElement('p'); p.textContent = tekst;
      const a = document.createElement('a'); a.href = 'index.html'; a.textContent = '← Til kontrollpanelet'; a.style.color = '#1f5eff';
      box.append(h, p, a); document.body.append(box);
    };
    if (document.body) ut(); else document.addEventListener('DOMContentLoaded', ut);
  }
  async function hent() {
    const r = await fetch('https://api.github.com/repos/' + cfg.repo + '/contents/apps/' + APP + '.html?ref=' + encodeURIComponent(cfg.branch || 'main'), {
      cache: 'no-store',
      headers: { Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github.raw+json', 'X-GitHub-Api-Version': '2022-11-28' }
    });
    if (!r.ok) throw Object.assign(new Error('GitHub svarte ' + r.status), { status: r.status });
    return r.text();
  }

  if (!APP) return;
  if (!cfg.token) { melding('Denne appen er privat', 'Den lastes fra ditt private datarepo. Koble denne enheten til med ☁-knappen øverst på kontrollpanelet, og åpne siden igjen.'); return; }
  let lagret = null;
  try { lagret = localStorage.getItem(CK); } catch (e) { /* ignorer */ }
  const lagre = html => { try { localStorage.setItem(CK, html); } catch (e) { /* fullt lager: last uten kopi */ } };
  if (lagret) {
    // Vis kopien med en gang og hent ny versjon til neste gang
    vis(lagret);
    hent().then(lagre).catch(() => {});
  } else {
    hent().then(html => { lagre(html); vis(html); }).catch(e => {
      melding('Fikk ikke lastet appen', e.status === 401 ? 'GitHub-nøkkelen er ugyldig eller utløpt. Lag en ny og koble til på nytt med ☁-knappen på kontrollpanelet.'
        : e.status === 404 || e.status === 403 ? 'Nøkkelen har ikke tilgang til appen i ' + cfg.repo + '.'
          : 'Sjekk nettforbindelsen og prøv igjen.');
    });
  }
})();
