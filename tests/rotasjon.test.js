/* Sjekker rotasjonen: turer, bytte på dato og vanlig uke. Datoene er oppdiktede.
   Kjør: node tests/rotasjon.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const window = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/rotasjon.js'), 'utf8'), { window });
const R = window.Rotasjon, d = R.dag;
let fail = 0;
function expect(name, cond, extra) { if (!cond) { fail++; console.log('FEIL:', name, extra !== undefined ? JSON.stringify(extra) : ''); } else console.log('ok  ', name); }
const antall = (ps, fra, til) => { let n = 0; for (let i = d(fra); i <= d(til); i++) if (R.paaJobb(ps, i)) n++; return n; };

const gammel = R.perioder({ start: '2030-01-07', hrs: '11,5', rate: '400' });
expect('uten type gjelder 14/21', gammel[0].on === 14 && gammel[0].off === 21 && gammel[0].hrs === 11.5);
let s = R.status(gammel, d('2030-01-24'));
expect('hjemme dag 4 av 21, 18 igjen', !s.jobb && s.dag === 4 && s.av === 21 && s.igjen === 18, s);
expect('neste utreise og hjemreise', s.ut === d('2030-02-11') && s.hjem === d('2030-02-25') && s.tur === d('2030-01-07'), s);
expect('også bakover i tid', R.paaJobb(gammel, d('2029-12-03')) && !R.paaJobb(gammel, d('2029-12-02')));
s = R.status(gammel, d('2030-01-20'));
expect('siste dag på jobb', s.jobb && s.dag === 14 && s.igjen === 1 && s.hjem === d('2030-01-21') && s.ut === d('2030-02-11'), s);

// 1. april 2030 er en mandag
const bytte = R.perioder({ start: '2030-01-07', on: '14', off: '21', hrs: '11,5', rate: '400', tillegg: '10', bytter: [
  { fra: '2033-09-05', on: '14', off: '28', start: '' }, { fra: '2030-04-01', on: '5', off: '2', hrs: '7,5', rate: '' }] });
expect('byttene sorteres på dato', bytte.length === 3 && bytte[1].on === 5 && bytte[2].off === 28);
expect('månedene før byttet er uendret', antall(bytte, '2030-01-01', '2030-03-31') === antall(gammel, '2030-01-01', '2030-03-31'));
expect('vanlig uke: 22 arbeidsdager i april 2030', antall(bytte, '2030-04-01', '2030-04-30') === 22, antall(bytte, '2030-04-01', '2030-04-30'));
expect('fri lørdag og søndag', !R.paaJobb(bytte, d('2030-04-06')) && !R.paaJobb(bytte, d('2030-04-07')) && R.paaJobb(bytte, d('2030-04-08')));
expect('tomme lønnsfelt er som før', bytte[1].hrs === 7.5 && bytte[1].rate === 400 && bytte[1].tillegg === 10);
expect('ny rotasjon starter på byttedatoen', R.paaJobb(bytte, d('2033-09-05')) && R.paaJobb(bytte, d('2033-09-18')) && !R.paaJobb(bytte, d('2033-09-19')));
s = R.status(bytte, d('2030-03-20'));
expect('turen regnes riktig rett før byttet', s.jobb === R.paaJobb(gammel, d('2030-03-20')), s);
const midt = R.perioder({ start: '2030-01-07', on: 14, off: 21, bytter: [{ fra: '2030-01-28', on: 5, off: 2 }] });
s = R.status(midt, d('2030-01-24'));
expect('byttet korter ned friperioden', !s.jobb && s.dag === 4 && s.av === 7 && s.igjen === 4 && s.ut === d('2030-01-28'), s);
const onsdag = R.perioder({ start: '2030-01-07', on: 14, off: 21, bytter: [{ fra: '2030-05-01', on: 5, off: 2 }] });
expect('vanlig uke som starter midt i uka følger ukedagene', R.paaJobb(onsdag, d('2030-05-03')) && !R.paaJobb(onsdag, d('2030-05-04')) && R.paaJobb(onsdag, d('2030-05-06')));
expect('ufullstendige bytter overses', R.perioder({ start: '2030-01-07', bytter: [{ fra: '', on: 5, off: 2 }, { fra: '2030-05-01', on: '', off: 2 }] }).length === 1);
expect('uten startdato: ingen perioder og ingen status', !R.perioder({}).length && R.status([], 1) === null);
console.log(fail ? '\n' + fail + ' feil' : '\nAlle tester bestått');
process.exit(fail ? 1 : 0);
