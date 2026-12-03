/* «Slik virker det»: oversikt over 3D-modellene og én side per modell. */
(function (EV) {
  'use strict';
  const el = EV.el;

  function hub(main) {
    main.appendChild(el('section', { class: 'page-head' }, [el('h1', { text: 'Slik virker det' }),
      el('p', { class: 'lead', text: 'Se inni komponentene du kobler hver dag. Snu modellene, ta dem fra hverandre og se hva som skjer når strømmen går.' })]));
    const grid = el('div', { class: 'cards model-cards' });
    EV.models.forEach(m => {
      const cv = el('canvas', { class: 'model-thumb', width: 480, height: 300, 'aria-hidden': 'true' });
      grid.append(el('a', { class: 'card', href: '#/virker/' + m.id }, [cv, el('h3', { text: m.title }), el('p', { text: m.lead })]));
      requestAnimationFrame(() => {
        try {
          const made = m.create();
          EV.snapshot3d(cv, made.model, Object.assign({}, m.view, { dist: (m.view.dist || 7) * 0.92 }));
        } catch (e) { console.error(e); }
      });
    });
    main.append(grid, el('p', { class: 'small muted', text: 'Tips: dra i modellen for å snu den. Klyp med to fingre, bruk knappene eller Ctrl + musehjul for å zoome. Klikk på en del for å lese om den.' }));
  }

  function modelPage(main, m) {
    const idx = EV.models.indexOf(m);
    main.appendChild(el('section', { class: 'page-head' }, [
      el('p', { class: 'eyebrow' }, [el('a', { href: '#/virker', text: 'Slik virker det' }), ' · ' + m.short]),
      el('h1', { text: m.title }), el('p', { class: 'lead', text: m.lead })]));
    const made = m.create();
    made.model.overlay = made.overlay;
    const info = el('div', { class: 'part-info' });
    const showInfo = (p, sticky) => {
      EV.clear(info);
      if (p) info.append(el('b', { text: p.name }), el('p', { html: p.info || '' }));
      else info.append(el('b', { text: 'Pek på en del' }), el('p', { class: 'muted', text: 'Hold musa over eller trykk på en del av modellen for å se hva den heter og hva den gjør.' }));
      info.classList.toggle('sticky', !!sticky);
    };
    showInfo(null);
    let selected = null;
    const stage = el('div', { class: 'view3d' });
    const fig = el('div', { class: 'figure view3d-fig' }, [stage]);
    const api = EV.view3d(stage, made.model, Object.assign({}, m.view, {
      label: '3D-modell av ' + m.short.toLowerCase() + '. Dra for å snu.',
      update: made.update,
      onHover: p => { if (!selected) showInfo(p && p.name ? p : null); },
      onSelect: p => { selected = p; showInfo(p, true); }
    }));
    const base = m.view.dist || 7;
    const explode = EV.slider({ label: 'Ta fra hverandre', min: 0, max: 100, step: 1, value: 0, fmt: v => v + ' %', oninput: v => {
      const e = v / 100, t0 = m.view.target || [0, 0, 0], t1 = m.view.explodeTarget || t0;
      api.setExplode(e); api.viewer.dist = Math.max(api.viewer.dist, base * (1 + 0.75 * e)); api.viewer.target = t0.map((x, i) => x + (t1[i] - x) * e);
    } });
    fig.append(el('div', { class: 'view3d-bar' }, [
      el('div', { class: 'view3d-explode' }, explode.el),
      el('div', { class: 'row' }, [
        (() => { let on = true; const b = el('button', { type: 'button', class: 'chip on', 'aria-pressed': 'true', onclick: () => { on = !on; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); api.setLabels(on); } }, 'Navn'); return b; })(),
        el('button', { type: 'button', class: 'chip', title: 'Zoom inn', 'aria-label': 'Zoom inn', onclick: () => api.zoom(0.85) }, '+'),
        el('button', { type: 'button', class: 'chip', title: 'Zoom ut', 'aria-label': 'Zoom ut', onclick: () => api.zoom(1.18) }, '−'),
        el('button', { type: 'button', class: 'chip', onclick: () => { api.reset(); explode.set(0); } }, 'Tilbakestill')
      ])
    ]));
    // Kontrollene kan endre ting som ikke animeres; tegn på nytt ved hver endring
    made.controls.addEventListener('input', () => api.redraw());
    made.controls.addEventListener('click', () => setTimeout(() => api.redraw(), 0));
    main.append(el('div', { class: 'fig-grid view3d-grid' }, [fig, el('div', { class: 'controls' }, [info, made.controls])]));

    const prose = el('section', { class: 'prose narrow model-text' });
    m.text.forEach(([h, html]) => prose.append(el('h2', { text: h }), el('div', { html })));
    if (m.questions && m.questions.length) {
      prose.append(el('h2', { text: 'Tenk over' }));
      m.questions.forEach(([q, a]) => prose.append(el('details', { class: 'think' }, [el('summary', { html: q }), el('p', { html: a })])));
    }
    if (m.links && m.links.length) {
      prose.append(el('h2', { text: 'Les mer' }), el('ul', {}, m.links.map(([h, t]) => el('li', {}, el('a', { href: h.startsWith('#') ? h : '#/kapittel/' + h, text: t })))));
    }
    main.append(prose);
    const prev = EV.models[idx - 1], next = EV.models[idx + 1];
    main.append(el('nav', { class: 'chapter-nav' }, [
      prev ? el('a', { class: 'card-link', href: '#/virker/' + prev.id }, [el('small', { text: '← Forrige' }), prev.title]) : el('span'),
      next ? el('a', { class: 'card-link right', href: '#/virker/' + next.id }, [el('small', { text: 'Neste →' }), next.title]) : el('a', { class: 'card-link right', href: '#/virker' }, [el('small', { text: 'Tilbake' }), 'Alle modellene'])
    ]));
  }

  EV.pages = EV.pages || {};
  EV.pages.virker = function (main, parts) {
    const m = parts[1] && EV.models.find(x => x.id === parts[1]);
    if (m) modelPage(main, m); else hub(main);
  };
  if (EV.pageNav) EV.pageNav.virker = 'virker';
})(window.EV);
