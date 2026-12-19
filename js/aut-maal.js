/* Kompetansemålene i læreplanene AUT02-03 (Vg2 automatisering) og AUT03-05 (Vg3 automatiseringsfaget),
   ordrett fra Utdanningsdirektoratets data (data.udir.no, hentet 19.12.2026). Skrivefeil i originalen er beholdt.
   Eksamen AUT2102 Automatisering bygger på Vg2-planen, AUT3103 Automatiseringsfaget, skriftlig på Vg3-planen. */
window.EV = window.EV || {};
(function (EV) {
  'use strict';
  const A = EV.AUT = EV.AUT || {};
  A.EKSAMEN = {
    AUT2102: { kode: 'AUT2102', navn: 'Automatisering', plan: 'AUT02-03', trinn: 'Vg2', url: 'https://www.udir.no/lk20/aut02-03', om: 'Tverrfaglig skriftlig eksamen laget ut fra læreplanen i programfagene på vg2 automatisering. Utarbeides sentralt og sensureres lokalt. Må være bestått før fagprøven for alle som ikke har fulgt normalt opplæringsløp.' },
    AUT3103: { kode: 'AUT3103', navn: 'Automatiseringsfaget, skriftlig', plan: 'AUT03-05', trinn: 'Vg3', url: 'https://www.udir.no/lk20/aut03-05', om: 'Tverrfaglig skriftlig eksamen laget ut fra læreplanene i programfagene i vg3 automatiseringsfaget. Utarbeides sentralt og sensureres lokalt. Alle må ha bestått den før fagprøven.' }
  };
  A.MAALSETT = [
    { id: 'KV463', eksamen: 'AUT2102', plan: 'Vg2 automatisering (AUT02-03)', fag: 'Automatiseringssystemer', maal: [
      ["KM5086", "risikovurdere og utføre arbeidet på automatiseringssystemer fagmessig, nøyaktig og i overensstemmelse med gjeldende lover, forskrifter, normer og produsentenes tekniske dokumentasjon"],
      ["KM5093", "planlegge, gjennomføre, vurdere og dokumentere yrkesoppgaver knyttet til automatiseringssystemer individuelt og i samarbeid med andre og begrunne valg som er gjort"],
      ["KM5095", "montere, sette i drift, programmere og funksjonsteste programmerbare styringssystemer knyttet til elektriske motoranlegg og hydrauliske og pneumatiske anlegg"],
      ["KM5090", "løse automatiseringsoppgaver ved å programmere og funksjonsteste en industrirobot og gjøre rede for roboters funksjon og bruksområder"],
      ["KM5069", "montere, kalibrere og sette i drift flere typer reguleringssløyfer for å oppnå ønsket resultat og å gjøre rede for komponentenes og kretsenes funksjon og virkemåte"],
      ["KM5088", "montere, sette i drift og funksjonsteste maskin-til-maskin-kommunikasjon i automatiserte anlegg, gjøre rede for komponentenes virkemåte og vurdere tiltak for å etablere et sikkert elektronisk kommunikasjonsnett"],
      ["KM5092", "installere og konfigurere menneske–maskin-grensesnitt (HMI) for et automatiseringssystem og gjøre rede for bruksområdene"],
      ["KM5094", "utforske og koble sensorer til et automatisert styresystem, utføre målinger på disse og gjøre rede for digitale og analoge signaler"],
      ["KM5089", "utvikle og bygge et selvvalgt produkt hvor sensorer og programmerbare elektroniske komponenter inngår"],
      ["KM5087", "framstille mekaniske komponenter og deler ved riktig bruk av håndverktøy, maskiner og additiv tilvirkningsmetode, utføre sammenføyingsmetoder, som låsing av skrueforbindelser, liming, poppnagling og lodding, og vurdere kvaliteten på arbeidet"],
      ["KM5091", "utføre systematisk feilsøking i automatiseringssystemer ved hjelp av riktige instrumenter, programmer og dokumentasjon og ta hensyn til måleinstrumentets nøyaktighet"],
      ["KM5085", "gjøre rede for ulike energibærere og hvordan justering av styre- og reguleringssystemene påvirker energiforbruket"],
      ["KM5083", "kildesortere avfall etter eget arbeid i samsvar med internkontrollsystemet og beskrive klima- og miljøbelastningen av ulike komponenter og materialer i faget automatiseringssystemer"],
      ["KM5096", "drøfte hvilke krav og forventninger som stilles til et likeverdig og inkluderende yrkesfellesskap, og beskrive plikter og rettigheter arbeidsgiver og arbeidstaker har i arbeidslivet"],
      ["KM5084", "vurdere hvordan styre- og reguleringssystemer bidrar i samfunnsutviklingen i et miljø- og bærekraftperspektiv"]
    ] },
    { id: 'KV464', eksamen: 'AUT2102', plan: 'Vg2 automatisering (AUT02-03)', fag: 'Elenergisystemer', maal: [
      ["KM5077", "risikovurdere og utføre arbeidet i elenegisystemer fagmessig, nøyaktig og i overensstemmelse med gjeldende lover, forskrifter, normer og produsentenes tekniske dokumentasjon"],
      ["KM5080", "planlegge, gjennomføre, vurdere og dokumentere yrkesoppgaver knyttet til elenergisystemer individuelt og i samarbeid med andre og begrunne valg som er gjort"],
      ["KM5097", "utføre sluttkontroll av yrkesoppgaver og vurdere måleresultatet opp mot gjeldende regelverk og beregnede verdier"],
      ["KM5076", "utføre arbeid i elenergisystemer i overensstemmelse med regler for elsikkerhet og utføre livreddende førstehjelp"],
      ["KM5081", "installere, sette i drift og dokumentere automatiserte anlegg i bygg og fordelingsanlegg i industri basert på ulike spenningssystemer og installasjonsmetoder med tilhørende jordingssystemer"],
      ["KM5071", "velge ledning, kabel og vern og dokumentere beskyttelse mot overbelastning, elektrisk sjokk og kortslutning basert på beregninger"],
      ["KM5079", "montere, koble opp, sette i drift og funksjonsteste flere typer motordrift, gjøre rede for ulike start- og reguleringsmetoder og krav til effektivitetsnivå på motorer"],
      ["KM5078", "koble opp og funksjonsteste en avbruddsfri spenningsforsyning og gjøre rede for anleggets virkemåte"],
      ["KM5075", "identifisere, vurdere og iverksette tiltak i forbindelse med elektriske støykilder"],
      ["KM5073", "feilsøke, reparere og vedlikeholde elektromotorer og gjøre rede for ulike typer transformatorer, generatorer og elektriske motorer"],
      ["KM5074", "utføre systematisk feilsøking i elenergisystemer ved hjelp av riktige måleinstrumenter og dokumentasjon og ta hensyn til måleinstrumentets nøyaktighet"],
      ["KM5072", "kildesortere avfall etter eget arbeid i samsvar med internkontrollsystemet og beskrive klima- og miljøbelastningen av ulike komponenter og materialer i faget elenergisystemer"],
      ["KM5070", "reflektere over betydningen av å mestre et fag og hvordan dette påvirker egen livskvalitet"],
      ["KM5082", "utforske metoder for å håndtere meningsforskjeller"]
    ] },
    { id: 'KV997', eksamen: 'AUT3103', plan: 'Vg3 automatiseringsfaget (AUT03-05)', fag: 'Automatiseringssystemer', maal: [
      ["KM12923", "utføre risikovurdering og vurdere tiltak som skal ivareta person- og maskinsikkerheten, i henhold til hvilke regelverk og normer som gjelder for arbeidet som skal utføres"],
      ["KM12921", "utføre arbeid på automatiserte anlegg fagmessig, nøyaktig og i overensstemmelse med gjeldende regelverk og normer for elektriske installasjoner og maskiner"],
      ["KM12932", "planlegge, gjennomføre, vurdere kvalitet, sluttkontrollere og digitalt dokumentere arbeidsoppdragene i faget automatiseringssystemer, individuelt og i samarbeid med andre, og begrunne valgene som er gjort"],
      ["KM12938", "tegne tekniske flytskjemaer og annen dokumentasjon, og anvende dette i utførelsen av alle arbeidsoppdrag"],
      ["KM12935", "utføre vedlikehold, systematisk feilsøking og feilretting med egnede instrumenter og verktøy, og vurdere måleresultater opp mot forventede og beregnede verdier"],
      ["KM12937", "montere, konfigurere, kalibrere, justere og sette i drift reguleringssløyfer for motor- og servodrift, temperatur, trykk, nivå og strømning, og simulere og optimalisere regulatorer basert på prosessbehov og gjøre rede for funksjon og virkemåte"],
      ["KM12928", "gjøre rede for måleprinsipper for veiing, deteksjon med kamera, vibrasjon, gassdekteksjon, pH-måling og konduktivitet for analyse og montere, konfigurere, kalibrere, justere og sette i drift minst ett av disse målesystemene"],
      ["KM12927", "montere og sette i drift ulike typer pådragsorganer med tilhørende forstillingselementer og hjelpeutstyr i henhold til leverandørens dokumentasjon, og gjøre rede for hvordan utstyret fungerer, og hvilke funksjoner det har"],
      ["KM12930", "montere og sette i drift sikkerhetskomponenter og -utstyr for nødstopp- og sikkerhetskretser, og gjøre rede for sikkerhetskategoriene Safety Integrity Level (SIL) og Performance Level (PL)"],
      ["KM12929", "programmere, montere og sette i drift programmerbare styresystemer for elektriske-, pneumatiske- og hydrauliske anlegg og gjøre rede for hvordan utstyret fungerer, og hvilke funksjoner det har"],
      ["KM12936", "installere bus-systemer og konfigurere digital og analog kommunikasjon i automatiserte anlegg, og gjøre rede for hvordan komponentene fungerer, hvordan datasignaler bearbeides og transporteres mellom nettverk, og vurdere tiltak for å etablere et sikkert elektronisk kommunikasjonsnett"],
      ["KM12924", "installere, terminere og skjøte elektriske og optiske kabler og måle kvaliteten på forbindelsen og beskrive faktorer som påvirker kvaliteten på forbindelsen"],
      ["KM12925", "installere, programmere, konfigurere og brukertilpasse «Human–Machine Interface» (HMI) for et automatiseringssystem og gjøre rede for bruksområdene"],
      ["KM12926", "simulere, sette i drift, programmere og optimalisere robot og gjøre rede for roboters funksjon og anvendelse i automatiserte anlegg"],
      ["KM12931", "foreslå, vurdere og utprøve forenklinger og forbedringer av produkter og produksjonsprosesser og gjøre rede for mulig bruk i nye produkter og tjenester"],
      ["KM12922", "håndtere avfall etter eget arbeid i industrielle og automatiserte anlegg på en miljøvennlig og økonomisk måte, drøfte produkters miljøprestasjon, slette sensitiv informasjon ved avhending og gjøre etiske og økonomiske refleksjoner rundt bærekraft, sirkulær økonomi og produktkvalitet"],
      ["KM12933", "diskutere verdien av å oppleve mestring og stolthet over eget arbeid og av å oppleve tilhørighet og trygghet i et arbeidsmiljø uavhengig av kjønn og kultur"],
      ["KM12934", "reflektere over bedriftsdemokratiets og det organiserte arbeidslivets forutsetninger, verdier og regler og hvordan et regulert arbeidsliv kan bidra til å motvirke arbeidslivskriminalitet, diskriminering og forskjellbehandling"],
      ["KM12939", "dokumentere eget arbeid, vurdere arbeidsmetoder, faglige løsninger, kvalitet og estetikk i arbeidsoppdraget, foreslå forbedringer og reflektere rundt mulige endringer"]
    ] },
    { id: 'KV998', eksamen: 'AUT3103', plan: 'Vg3 automatiseringsfaget (AUT03-05)', fag: 'Mekanisk arbeid', maal: [
      ["KM12940", "risikovurdere og utføre arbeidet fagmessig, nøyaktig og i overensstemmelse med gjeldende lover, forskrifter, normer, rutiner for kvalitetssikring og internkontroll og produsentenes tekniske dokumentasjon"],
      ["KM12947", "planlegge, gjennomføre, vurdere, dokumentere og sluttkontrollere arbeidsoppdrag individuelt og i samarbeid med andre og begrunne valgene som er gjort"],
      ["KM12948", "utarbeide digitale tegninger i 2D og 3D tilpasset arbeidsoppdragene og vurdere materialbehov med hensyn til ressursutnyttelse og miljøpåvirkning"],
      ["KM12941", "velge og bruke egnede materialer og håndverktøy med korrekt bruk av kraft og dreiemoment i arbeidsoppdrag"],
      ["KM12942", "tilvirke deler og komponenter til automatiserte anlegg ved bruk av verktøy og maskiner for kutting, saging, knekking, boring, gjenging, dreiing, fresing, skjæring og rørbøying i henhold til arbeidstegninger, toleranser og spesifikasjoner"],
      ["KM12943", "tilvirke og sammenføye deler og komponenter til automatiserte anlegg ved låsing av skrueforbindelser, liming, poppnagling, lodding og relevante sveisemetoder samt additive tilvirkingsmetoder i henhold til arbeidstegninger, toleranser og spesifikasjoner"],
      ["KM12944", "montere, modifisere, sette i drift, vedlikeholde og funksjonsteste mekanisk utstyr i automatiserte anlegg ut fra ytre påvirkninger og materialenes kjemiske, elektriske og magnetiske egenskaper og strekkfasthet"],
      ["KM12945", "gjennomføre og dokumentere vedlikehold av reguleringsventiler og ventilutrustning etter bedriftens og leverandørens spesifikasjoner"],
      ["KM12946", "montere, modifisere, sette i drift, vedlikeholde og funksjonsteste pneumatiske og hydrauliske komponenter og anlegg med tilhørende rørsystemer på en sikker måte med dimensjonering med utgangspunkt i beregninger av trykk og kraft"]
    ] },
    { id: 'KV999', eksamen: 'AUT3103', plan: 'Vg3 automatiseringsfaget (AUT03-05)', fag: 'Elenergisystemer', maal: [
      ["KM12953", "risikovurdere, planlegge, gjennomføre, sluttkontrollere, sette i drift og dokumentere arbeidsoppdragene i elenergisystemer fagmessig, individuelt og i samarbeid med andre, i henhold til gjeldende regelverk, internkontrollsystemer og produsentenes dokumentasjon, og begrunne valg"],
      ["KM12952", "utføre arbeidet i henhold til forskrift om sikkerhet ved arbeid i og drift av elektriske anlegg, utføre livreddende førstehjelp og forklare hvordan sikkerhetsarbeid kan forebygge ulykker og skader"],
      ["KM12951", "velge og bruke verktøy, maskiner og materiell ved utførelse av arbeidsoppdragene og vurdere materialbehov og økonomi"],
      ["KM12954", "dimensjonere og velge ledning, kabel og vern i industrielle og automatiserte anlegg og gjøre beregninger og bruke tabeller for å dokumentere beskyttelse mot overbelastning, elektrisk sjokk og kortslutning"],
      ["KM12955", "montere føringsvei og installere ledning, kabel og fiber i automatiserte anlegg i henhold til krav til forlegning, og gjøre rede for hvordan forlegning og elektromagnetisk støy påvirker strømføringsevne og transmisjonsegenskaper"],
      ["KM12949", "installere elektriske lavspenningsanlegg i industrielle og automatiserte anlegg med tilhørende jordingssystemer, og gjøre rede for ulike spenningssystemer og installasjonsmetoder"],
      ["KM12956", "montere og installere veksel- og likespenningsmotorer med frekvens- og servodrift for styring, regulering og posisjonering med tilhørende valg av motordrifter og motorytelse ut fra beregnet last"],
      ["KM12957", "bygge og sette i drift en elektrisk tavle for et automatiseringssystem med tilkobling til nettsystem og gjøre rede for ulike spenningssystemer"],
      ["KM12959", "utføre systematisk feilsøking og feilretting med egnede instrumenter og verktøy, og vurdere måleresultater opp mot forventede og beregnede verdier"],
      ["KM12950", "skjøte og terminere ulike kabler for signal- og effektkretser og andre ledende forbindelser ved bruk av egnet metode, verktøy, pressutstyr og dreiemoment, og gjøre rede for materialenes mekaniske og kjemiske egenskaper"],
      ["KM12958", "måle og identifisere elektriske støykilder i elektriske anlegg og vurdere og iverksette tiltak for å redusere effekten av elektromagnetisk støy (EMI/EMC)"],
      ["KM12960", "gjøre rede for forskriftskrav for arbeid på automatiserte anlegg i eksplosjonsfarlige områder og krav til verktøy, instrumenter og utstyr"]
    ] }
  ];
  A.MAAL = {};
  A.MAALSETT.forEach(s => s.maal.forEach(([kode, tekst], i) => { A.MAAL[kode] = { kode, tekst, nr: i + 1, sett: s.id, eksamen: s.eksamen, fag: s.fag, plan: s.plan }; }));
})(window.EV);
