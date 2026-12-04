# Elektroverkstedet

Interaktive forklaringer, labbenk og oppgaver i elektroteknikk for teknisk fagskole.
Kapitlene følger læreboka i elektroteknikk (kapittel 1–12), med egne moduler for
generator, elmotorer og PLS senere.

## På nett

https://ristendorf.github.io/elektroverksted/ (GitHub Pages fra main-grenen; en push oppdaterer siden etter et par minutter).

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
| Øving: prøvemodus, klasseprøve via lenke, repetisjon av feil, ukas utfordring | ferdig |
| Feilsøkingsoppdrag og koblingsoppgaver | ferdig |
| Formelark (utskrift), søk og fremgangsside med eksport/import | ferdig |
| Slik virker det: 3D-modeller av asynkronmotor, spole, kontaktor, automatsikring, transformator og jordfeilbryter | ferdig |
| PLS trinn 1: ladder-editor (Siemens-stil), simulator, garasjeport og lampe med automatiske kravtester og tidsdiagram | ferdig |
| PLS trinn 2: oppkobling i koblingsskap (24 V styrestrøm og 400 V hovedstrøm med forrigling og motorvern); anlegget kan kjøres gjennom egen kobling | ferdig |
| PLS trinn 3: GRAFCET-editor (IEC 60848) som kan kjøre anlegget direkte og oversettes til stigediagram med Sett/Tilbakestill-metoden | ferdig |
| PLS trinn 4: feilsøking i koblingsskap (#/pls/<id>/feil) med multimeter, og motorstart på 400 V med motorvern, kontaktor og selvhold på feilsøkingssiden | ferdig |
| PLS trinn 5: fri programmering med eget panel (#/pls/fri), lærermodus for egne oppgaver med krav som steg (#/pls/lag), og deling av oppgaver og program som lenke eller kode (#/pls/delt/<kode>) | ferdig |
| PLS trinn 6: fem nye anlegg (motorstart med selvhold, trafikklys, transportbånd med teller, blandetank og stjerne–trekant) med skap, krav, løsning og GRAFCET; motor med seks klemmer og motorvern som inngang | ferdig |
| PLS: PLS-feilsøking, fritegning og lærermodus, flere anlegg | kommer |
| Generator | kommer |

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
js/practice.js        øvingsmodusene: prøve, klasseprøve, repetisjon, fremgang, formelark, søk
js/utfordring.js      ukas utfordring (større oppgaver på tvers av kapitlene)
js/feilsok.js         feilsøkingsoppdrag (skjult feil i en kurs, mål deg fram)
js/kobling.js         koblingsoppgaver (lysbrytere, stikkontakter, motor i stjerne og trekant)
js/m3d.js             liten 3D-motor uten avhengigheter (canvas, flate polygoner, sprengskisse)
js/modeller.js        3D-modellene motor og spole (+ felles hjelpere)
js/modeller2.js       3D-modellene kontaktor, automatsikring, transformator og jordfeilbryter
js/virker.js          sidene «Slik virker det»
js/pls-kjerne.js      PLS-kjernen: ladder-kompilator, scan-syklus, timere, tellere og testrigg (ingen DOM)
js/pls-skap.js        PLS-oppkobling: skapmotor (nett, kontaktorer, faser), sjekk av koblingen og koblingsbrettet
js/pls-grafcet.js     GRAFCET: betingelsesparser, kjøring, oversetting til stigediagram og editoren
js/pls-feil.js        feilsøking i skap: skjulte feil, multimeter (spenning og motstand), diagnose, og motorstart-oppdraget
js/pls-egen.js        egne anlegg: fritt panel, skap laget fra I/O-lista, lærermodus, krav som steg og deling (deflate + base64url i lenken)
js/pls-anlegg.js      PLS-anleggene med tegning, krav (automatiske tester) og løsningsforslag
js/pls-anlegg2.js     motorstart, trafikklys, transportbånd, blandetank og stjerne–trekant
js/pls.js             PLS-sidene: oversikt, ladder-editor, symboler, tidsdiagram og kravtest
tests/solver.test.js  tester for kretsløseren: node tests/solver.test.js
tests/oppgaver.test.js  kjører alle regneoppgavene og utfordringene og sjekker at fasiten stemmer med løsningen: node tests/oppgaver.test.js
tests/m3d.test.js       sjekker at 3D-formene er lukkede og har normalene ut: node tests/m3d.test.js
tests/kobling.test.js   sjekker at koblingsoppgavene godkjenner løsningen og fanger typiske feil: node tests/kobling.test.js
tests/skap.test.js      sjekker at skapkoblingen godkjenner løsningen, kjører anlegget og fanger koblingsfeil: node tests/skap.test.js
tests/grafcet.test.js   sjekker GRAFCET-parseren, at løsningene består kravene, og at oversettingen til stigediagram gjør det samme: node tests/grafcet.test.js
tests/feil.test.js      sjekker at hver skjult feil gir et målbart avvik og riktig symptom: node tests/feil.test.js
tests/egen.test.js      sjekker egne anlegg, krav som steg, skapet fra I/O-lista og koding/rydding av delte koder: node tests/egen.test.js
tests/anlegg2.test.js   sjekker at typiske feil i de nye anleggene fanges av kravene og skapsjekken: node tests/anlegg2.test.js
tests/pls.test.js       sjekker PLS-kjernen, at løsningsforslagene består kravene og at feilprogram stryker: node tests/pls.test.js
```

Et nytt kapittel lages som en ny fil i `js/kapitler/` som kaller
`EV.registerChapter('kapN', { generators, lead, question, render })`, og legges til i `index.html`.

## Klasseprøve

Under **Øving → Prøvemodus** velger du kapitler, antall oppgaver og tid, og trykker
**Lag lenke til klassen**. Lenken inneholder et frø for tilfeldige tall, så alle som åpner
den får nøyaktig de samme oppgavene og tallene. Resultatene lagres bare i nettleseren til
hver enkelt.
