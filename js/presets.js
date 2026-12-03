/* Hjelp til å bygge kretser i kode, og eksempelkretser til labbenken. */
(function (EV) {
  'use strict';

  /**
   * Byggeklosser:
   *   const c = EV.circuit();
   *   c.wire([0,0],[4,0],[4,3]);           // ledning langs punktene (deles i enkeltruter)
   *   c.add('resistor', [4,3], [4,5], { R: 100 }, 'R1');
   *   c.done() → { elements: [...] }
   */
  EV.circuit = function () {
    const els = [];
    let id = 1;
    const api = {
      wire(...pts) {
        for (let i = 0; i + 1 < pts.length; i++) {
          let p = pts[i].slice();
          const q = pts[i + 1];
          while (p[0] !== q[0] || p[1] !== q[1]) {
            const n = [p[0] + Math.sign(q[0] - p[0]), p[1] + (p[0] === q[0] ? Math.sign(q[1] - p[1]) : 0)];
            els.push({ id: 'e' + (id++), type: 'wire', a: p, b: n, props: {} });
            p = n;
          }
        }
        return api;
      },
      add(type, a, b, props, name) {
        els.push({ id: 'e' + (id++), type, a, b, props: Object.assign({}, props || {}), name });
        return api;
      },
      done() { return { elements: els }; }
    };
    return api;
  };

  const C = EV.circuit;

  EV.benchPresets = [
    { name: 'Enkel krets: batteri, bryter og lampe', circuit: C()
      .add('battery', [2, 7], [2, 3], { E: 12, Ri: 0.1 }, 'B1')
      .wire([2, 3], [2, 1], [6, 1])
      .add('switch', [6, 1], [8, 1], { closed: true }, 'S1')
      .wire([8, 1], [12, 1], [12, 3])
      .add('lamp', [12, 3], [12, 5], { U: 12, P: 6 }, 'L1')
      .wire([12, 5], [12, 7], [2, 7]).done() },

    { name: 'Seriekrets med tre motstander', circuit: C()
      .add('battery', [2, 8], [2, 4], { E: 24, Ri: 0.05 }, 'B1')
      .wire([2, 4], [2, 1], [5, 1])
      .add('resistor', [5, 1], [7, 1], { R: 100, Pmax: 5 }, 'R1')
      .wire([7, 1], [10, 1])
      .add('resistor', [10, 1], [12, 1], { R: 220, Pmax: 5 }, 'R2')
      .wire([12, 1], [15, 1], [15, 4])
      .add('resistor', [15, 4], [15, 6], { R: 470, Pmax: 5 }, 'R3')
      .wire([15, 6], [15, 8], [2, 8]).done() },

    { name: 'Parallellkrets med tre greiner', circuit: C()
      .add('battery', [2, 8], [2, 4], { E: 12, Ri: 0.05 }, 'B1')
      .wire([2, 4], [2, 1], [14, 1])
      .wire([6, 1], [6, 3]).add('resistor', [6, 3], [6, 5], { R: 100, Pmax: 5 }, 'R1').wire([6, 5], [6, 8])
      .wire([10, 1], [10, 3]).add('resistor', [10, 3], [10, 5], { R: 220, Pmax: 5 }, 'R2').wire([10, 5], [10, 8])
      .wire([14, 1], [14, 3]).add('lamp', [14, 3], [14, 5], { U: 12, P: 6 }, 'L1').wire([14, 5], [14, 8])
      .wire([14, 8], [2, 8]).done() },

    { name: 'Spenningsdeler med last', circuit: C()
      .add('battery', [2, 9], [2, 3], { E: 100, Ri: 0.01 }, 'B1')
      .wire([2, 3], [2, 1], [7, 1], [7, 2])
      .add('resistor', [7, 2], [7, 4], { R: 10, Pmax: 1000 }, 'R1')
      .wire([7, 4], [7, 5])
      .add('resistor', [7, 5], [7, 7], { R: 10, Pmax: 1000 }, 'R2')
      .wire([7, 7], [7, 9], [2, 9])
      .wire([7, 5], [11, 5])
      .add('switch', [11, 5], [13, 5], { closed: false }, 'S1')
      .wire([13, 5], [15, 5])
      .add('resistor', [15, 5], [15, 7], { R: 10, Pmax: 1000 }, 'RL')
      .wire([15, 7], [15, 9], [7, 9])
      .add('voltmeter', [9, 9], [9, 5], {}, 'V1').done() },

    { name: 'Tomt brett', circuit: { elements: [] } }
  ];
})(window.EV);
