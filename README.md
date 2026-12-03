# Elektroverkstedet

Interaktive forklaringer, labbenk og oppgaver i elektroteknikk for teknisk fagskole.
Kapitlene følger læreboka i elektroteknikk (kapittel 1–12), med egne moduler for
generator, elmotorer og PLS senere.

## Starte

- Dobbeltklikk **Start Elektroverkstedet.cmd**, eller
- kjør `node server.js` og åpne http://localhost:5180, eller
- åpne `index.html` direkte i nettleseren (virker uten server).

Ingen pakker må installeres.

## Innhold nå

| Del | Status |
|---|---|
| Labbenken (fritt koblingsbrett med V-, A- og Ω-meter) | ferdig |
| Kapittel 1 Grunnbegreper | ferdig |
| Kapittel 2 Serie og parallell | ferdig |
| Kapittel 3 Teoremer for likestrømskretser | ferdig |
| Kapittel 4 Effekt og energi | ferdig |
| Kapittel 5 Magnetisme | ferdig |
| Kapittel 6 Elektrostatikk og kondensatorer | ferdig |
| Kapittel 7 Vekselspenning | ferdig |
| Kapittel 8 Effekt og effektfaktor | ferdig |
| Kapittel 9 Sammensatte kretser | ferdig |
| Kapittel 10 Trefase | ferdig |
| Kapittel 11 Energiforsyningssystemer | ferdig |
| Kapittel 12 Måling på trefasesystemer | ferdig |
| Generator, elmotorer (3D), PLS | kommer |

## Oppbygging

```
index.html            siden (laster skriptene i rekkefølge)
css/style.css         utseende, lyst og mørkt tema
js/core.js            hjelpefunksjoner: DOM, tallformat (norsk), lagring, animasjon
js/solver.js          kretsløser for likestrøm (nodespenningsanalyse)
js/bench.js           labbenken (koblingsbrett, instrumenter, oppgaver)
js/widgets.js         skyveknapper, bokser, oppgavemotor, kapitteloppsett
js/app.js             navigasjon, forside og pensumliste
js/presets.js         eksempelkretser og byggehjelp for kretser
js/kapitler/kapN.js   ett kapittel per fil
tests/solver.test.js  tester for kretsløseren: node tests/solver.test.js
tests/oppgaver.test.js  kjører alle regneoppgavene og sjekker at fasiten stemmer med løsningen: node tests/oppgaver.test.js
```

Et nytt kapittel lages som en ny fil i `js/kapitler/` som kaller
`EV.registerChapter('kapN', { lead, question, render })`, og legges til i `index.html`.
