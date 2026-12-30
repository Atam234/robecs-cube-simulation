// Utak ng Rubik's Cube: mga ikot, solver na palapag-palapag, at pagsusuri ng kulay.
// Ang state ay array ng 54 na kulay, ayos ng mukha: U R F D L B (tig-9, kaliwa-pakanan, taas-pababa).
(function (root) {
  'use strict';
  const FACES = 'URFDLB';
  const COLORS = 'YOGWRB'; // U dilaw, R kahel, F berde, D puti, L pula, B asul
  const NORMAL = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };
  const PLACE = {
    U: (r, c) => [c - 1, 1, r - 1], R: (r, c) => [1, 1 - r, 1 - c], F: (r, c) => [c - 1, 1 - r, 1],
    D: (r, c) => [c - 1, -1, 1 - r], L: (r, c) => [-1, 1 - r, c - 1], B: (r, c) => [1 - c, 1 - r, -1],
  };
  const facelets = [];
  for (const f of FACES) for (let i = 0; i < 9; i++) facelets.push({ p: PLACE[f]((i / 3) | 0, i % 3), n: NORMAL[f] });
  const key = (p, n) => p.join() + '|' + n.join();
  const lookup = new Map(facelets.map((f, i) => [key(f.p, f.n), i]));

  // axis 0=x 1=y 2=z; dir = palatandaan ng anggulo para sa isang clockwise na ikot
  const TURN = {
    R: { axis: 0, layers: [1], dir: -1 }, L: { axis: 0, layers: [-1], dir: 1 },
    U: { axis: 1, layers: [1], dir: -1 }, D: { axis: 1, layers: [-1], dir: 1 },
    F: { axis: 2, layers: [1], dir: -1 }, B: { axis: 2, layers: [-1], dir: 1 },
    y: { axis: 1, layers: [-1, 0, 1], dir: -1 },
  };
  const rot = (v, a, d) => {
    const w = v.slice(), b = (a + 1) % 3, c = (a + 2) % 3;
    w[b] = d > 0 ? -v[c] : v[c];
    w[c] = d > 0 ? v[b] : -v[b];
    return w.map(x => x + 0); // iwas -0
  };
  const PERM = {};
  for (const m in TURN) {
    const t = TURN[m];
    PERM[m] = facelets.map((f, i) =>
      t.layers.includes(f.p[t.axis]) ? lookup.get(key(rot(f.p, t.axis, t.dir), rot(f.n, t.axis, t.dir))) : i);
  }
  const times = m => (m[1] === '2' ? 2 : m[1] === "'" ? 3 : 1);
  const name = (f, k) => { k = ((k % 4) + 4) % 4; return k ? [f + ['', '', '2', "'"][k]] : []; };
  const inverse = m => name(m[0], -times(m))[0];
  function apply(s, m) {
    for (let k = times(m); k--;) { const o = s.slice(), p = PERM[m[0]]; for (let i = 0; i < 54; i++) o[p[i]] = s[i]; s = o; }
    return s;
  }
  const run = (s, ms) => ms.reduce(apply, s);
  const solved = () => facelets.map((_, i) => COLORS[(i / 9) | 0]);
  const isSolved = s => s.every((c, i) => c === s[((i / 9) | 0) * 9 + 4]);
  function scramble(n = 22, rnd = Math.random) {
    const out = []; let last = '', prev = '';
    const opp = { U: 'D', D: 'U', L: 'R', R: 'L', F: 'B', B: 'F' };
    while (out.length < n) {
      const f = FACES[(rnd() * 6) | 0];
      if (f === last || (f === prev && opp[f] === last)) continue;
      out.push(f + ['', "'", '2'][(rnd() * 3) | 0]); prev = last; last = f;
    }
    return out;
  }

  // Gilid 0..3 = harap, kanan, likod, kaliwa. Sulok/dugtong i ay nasa pagitan ng gilid i at i+1.
  const SIDE = [22, 13, 49, 40];
  const TE = [[7, 19], [5, 10], [1, 46], [3, 37]];
  const TC = [[8, 20, 9], [2, 11, 45], [0, 47, 36], [6, 38, 18]];
  const DC = [[29, 26, 15], [35, 17, 51], [33, 53, 42], [27, 44, 24]];
  const DE = [[28, 25], [32, 16], [34, 52], [30, 43]];
  const ME = [[23, 12], [14, 48], [50, 39], [41, 21]];
  const nx = i => (i + 1) % 4;
  const cost = k => [0, 1, 1, 1][k & 3];
  const SEXY = "R U R' U'".split(' ');
  const ALG = {
    right: "U R U' R' U' F' U F".split(' '), left: "U' L' U L U F U' F'".split(' '),
    cross: "F R U R' U' F'".split(' '), edges: "R U R' U R U2 R'".split(' '),
    corners: "U R U' L' U R' U' L".split(' '), twist: "R' D' R D".split(' '),
  };
  const Y = 'Y', W = 'W';
  const petals = s => TE.filter(e => s[e[0]] === W).length;
  // Walang B: hindi nakikita ng nag-aaral ang likod, kaya hindi ito kailanman ipinapagawa.
  const BASIC = [...'URFDL'].flatMap(f => [f, f + "'", f + '2']);

  // Pinakamaiksing daan para madagdagan ng isang talulot.
  function nextPetal(s) {
    const want = petals(s) + 1;
    let level = [[s, []]];
    for (let d = 0; d < 5; d++) {
      const next = [];
      for (const [q, path] of level) for (const m of BASIC) {
        if (path.length && path[path.length - 1][0] === m[0]) continue;
        const r = apply(q, m), p = path.concat(m);
        if (petals(r) >= want) return p;
        next.push([r, p]);
      }
      level = next;
    }
    throw Error('petal');
  }

  function solve(start) {
    let s = start.slice(), ph = 1;
    const plan = [];
    const go = (why, ms, alg) => { if (ms.length) { plan.push({ ph, why, moves: ms, alg: !!alg }); s = run(s, ms); } };
    const guard = n => { let k = 0; return () => { if (++k > n) throw Error('unsolvable level ' + ph); }; };
    const both = (u, y) => name('U', u).concat(name('y', y));
    const cen = i => s[SIDE[i & 3]];
    let tick;

    // 1 Bulaklak
    const crossDone = () => DE.every((e, i) => s[e[0]] === W && s[e[1]] === cen(i));
    if (!crossDone()) {
      while (petals(s) < 4) go(`Dalhin ang puting gilid sa tabi ng dilaw na gitna. Talulot ${petals(s) + 1} ng 4.`, nextPetal(s));
      // 2 Puting krus
      ph = 2;
      while (petals(s)) {
        let best;
        for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
          const j = (i - k + 4) & 3;
          if (s[TE[i][0]] === W && s[TE[i][1]] === cen(j) && (!best || cost(k) + cost(j) < best.c)) best = { k, j, c: cost(k) + cost(j) };
        }
        go('Itapat ang gilid ng talulot sa kakulay nitong gitna, at iharap ito sa iyo.', both(best.k, best.j));
        go('Magkatapat na ang kulay. Dalawang ikot para bumaba ang puti.', ['F2']);
      }
    }

    // 3 Puting sulok
    ph = 3; tick = guard(20);
    const dcOk = i => { const c = DC[i]; return s[c[0]] === W && s[c[1]] === cen(i) && s[c[2]] === cen(i + 1); };
    while (![0, 1, 2, 3].every(dcOk)) {
      tick();
      let best;
      for (let i = 0; i < 4; i++) {
        const cs = TC[i].map(x => s[x]);
        if (!cs.includes(W)) continue;
        for (let t = 0; t < 4; t++) if (cs.includes(cen(t)) && cs.includes(cen(t + 1))) {
          const k = (i - t + 4) & 3, c = cost(k) + cost(t);
          if (!best || c < best.c) best = { k, t, c };
        }
      }
      if (best) {
        go('Ilagay ang puting sulok sa itaas-kanan ng harap, tapat ng magiging bahay nito.', both(best.k, best.t));
        const ms = []; let q = s;
        do { ms.push(...SEXY); q = run(q, SEXY); if (ms.length > 24) throw Error('unsolvable level 3'); }
        while (!(q[29] === W && q[26] === q[22] && q[15] === q[13]));
        go(`Ulitin ang formula hanggang pumasok ang sulok nang tama. Dito: ${ms.length / 4} beses.`, ms, 1);
      } else {
        const b = [0, 1, 3, 2].find(i => !dcOk(i));
        go('May sulok na nasa ibaba pero mali ang ayos. Iharap muna ito sa kanan.', name('y', b));
        go('Isang formula para mailabas ang maling sulok.', SEXY, 1);
      }
    }

    // 4 Gitnang palapag
    ph = 4; tick = guard(20);
    const meOk = i => s[ME[i][0]] === cen(i) && s[ME[i][1]] === cen(i + 1);
    while (![0, 1, 2, 3].every(meOk)) {
      tick();
      let best;
      for (let i = 0; i < 4; i++) {
        const top = s[TE[i][0]], side = s[TE[i][1]];
        if (top === Y || side === Y) continue;
        for (let t = 0; t < 4; t++) if (cen(t) === side) {
          const k = (i - t + 4) & 3, c = cost(k) + cost(t);
          if (!best || c < best.c) best = { k, t, c, right: cen(t + 1) === top };
        }
      }
      if (best) {
        go('Humanap ng gilid sa taas na walang dilaw. Itapat ito sa kakulay na gitna sa harap.', both(best.k, best.t));
        go(best.right ? 'Pakanan ang bahay nito. Gamitin ang formula na pakanan.' : 'Pakaliwa ang bahay nito. Gamitin ang formula na pakaliwa.', best.right ? ALG.right : ALG.left, 1);
      } else {
        const b = [0, 1, 3, 2].find(i => !meOk(i));
        go('May gilid sa gitna na mali ang ayos. Iharap muna ito sa kanan.', name('y', b));
        go('Isang formula para mailabas ito sa taas.', ALG.right, 1);
      }
    }

    // 5 Dilaw na krus
    ph = 5; tick = guard(8);
    for (;;) {
      const on = TE.map(e => s[e[0]] === Y), n = on.filter(Boolean).length;
      if (n === 4) break;
      tick();
      if (n === 0) go('Tuldok lang ang dilaw. Gawin ang formula minsan.', ALG.cross, 1);
      else if (n !== 2) throw Error('unsolvable level 5');
      else if (on[0] === on[2]) {
        if (on[0]) go('Guhit ang dilaw. Ihiga muna ito.', ['U']);
        go('Nakahiga na ang guhit. Isang formula na lang!', ALG.cross, 1);
      } else {
        const i = on.findIndex((v, j) => v && on[nx(j)]);
        go('Hugis L ang dilaw. Ilagay ito sa likod at kaliwa.', name('U', i - 2));
        go('Nasa puwesto na ang L. Gawin ang formula para maging guhit.', ALG.cross, 1);
      }
    }

    // 6 Itapat ang mga gilid
    ph = 6; tick = guard(8);
    for (;;) {
      let best;
      for (let k = 0; k < 4; k++) {
        const ok = [0, 1, 2, 3].map(j => s[TE[(j + k) & 3][1]] === cen(j)), n = ok.filter(Boolean).length;
        if (!best || n > best.n) best = { k, ok, n };
      }
      if (best.n === 4) { go('Iikot ang taas para tumapat ang lahat ng gilid.', name('U', best.k)); break; }
      tick();
      if (best.n < 2) throw Error('unsolvable level 6');
      const i = best.ok.findIndex((v, j) => v && best.ok[nx(j)]);
      if (i >= 0) {
        go('Dalawang magkatabing gilid ang tama. Ilagay sila sa kanan at likod.', both(best.k, i - 1));
        go('Gawin ang formula para magpalitan ng puwesto ang iba.', ALG.edges, 1);
      } else {
        go('Magkaharap ang dalawang tamang gilid.', name('U', best.k));
        go('Gawin ang formula minsan para magkatabi na sila.', ALG.edges, 1);
      }
    }

    // 7 Sulok sa tamang bahay
    ph = 7; tick = guard(6);
    for (;;) {
      const ok = TC.map((c, i) => { const cs = c.map(x => s[x]); return cs.includes(cen(i)) && cs.includes(cen(i + 1)); });
      const n = ok.filter(Boolean).length;
      if (n === 4) break;
      tick();
      if (n > 1) throw Error('unsolvable level 7');
      if (n) {
        go('May isang sulok na nasa tamang bahay. Ilagay ito sa harap-kanan.', name('y', ok.indexOf(true)));
        go('Mananatili ang tamang sulok habang nag-iikutan ang tatlo.', ALG.corners, 1);
      } else go('Wala pang sulok sa tamang bahay. Gawin ang formula minsan.', ALG.corners, 1);
    }

    // 8 Ikutin ang mga sulok
    ph = 8; tick = guard(12);
    while (!TC.every(c => s[c[0]] === Y)) {
      tick();
      const k = [0, 1, 2, 3].find(i => s[TC[i][0]] !== Y);
      go('Taas lang ang iikot. Dalhin sa harap-kanan ang susunod na sulok na hindi dilaw sa taas.', name('U', k));
      const ms = []; let q = s;
      do { ms.push(...ALG.twist); q = run(q, ALG.twist); } while (q[8] !== Y && ms.length < 24);
      go('Ulitin hanggang dilaw ang taas ng sulok. Magugulo ang ibaba, normal iyon. Huwag bibitiw!', ms, 1);
    }
    go('Huling ikot! Itapat ang taas.', name('U', [0, 1, 2, 3].find(k => s[TE[k][1]] === cen(0))));
    if (!isSolved(s)) throw Error('unsolvable level 8');
    return plan;
  }

  // null kung tama; kung hindi, paliwanag kung ano ang mali.
  const NAMES = { Y: 'dilaw', O: 'kahel', G: 'berde', W: 'puti', R: 'pula', B: 'asul' };
  const cubies = (() => {
    const g = new Map();
    facelets.forEach((f, i) => { const k = f.p.join(); g.has(k) ? g.get(k).push(i) : g.set(k, [i]); });
    return [...g.values()];
  })();
  const EDGES = cubies.filter(c => c.length === 2);
  // Clockwise ang ayos ng mga sulok, U/D ang una
  const CORNERS = [...TC, ...DC.map(c => [c[0], c[2], c[1]])].map(c => [c[0], c[2], c[1]]);
  function parity(a) { let n = 0; a.forEach((x, i) => { for (let j = i + 1; j < a.length; j++) if (a[j] < x) n++; }); return n & 1; }
  function check(s) {
    const blank = s.filter(c => !NAMES[c]).length;
    if (blank) return `May ${blank} pang parisukat na walang kulay.`;
    for (const c of COLORS) {
      const n = s.filter(x => x === c).length;
      if (n !== 9) return `Dapat 9 ang ${NAMES[c]}, pero ${n} ang nakalagay.`;
    }
    const home = solved();
    const match = (sets, kind) => {
      const homes = sets.map(q => q.map(i => home[i]));
      const perm = [], turn = [];
      for (const q of sets) {
        const cs = q.map(i => s[i]);
        let hit = -1, o = 0;
        homes.forEach((h, i) => { for (let k = 0; k < h.length; k++) if (h.every((c, j) => cs[(j + k) % h.length] === c)) { hit = i; o = k; } });
        const label = cs.map(c => NAMES[c]).join(', ');
        if (hit < 0) return { err: `Walang ${kind} na ${label} sa totoong cube. Silipin ulit ang pirasong iyon.` };
        if (perm.includes(hit)) return { err: `Dalawang beses lumabas ang ${kind} na ${label}. May isang mali ang kulay.` };
        perm.push(hit); turn.push(o);
      }
      return { perm, sum: turn.reduce((a, b) => a + b, 0) };
    };
    const c = match(CORNERS, 'sulok'); if (c.err) return c.err;
    const e = match(EDGES, 'gilid'); if (e.err) return e.err;
    const tail = ' Silipin muna ulit ang mga kulay. Kung tama lahat, baka natanggal at naikabit nang mali ang isang piraso ng cube.';
    if (c.sum % 3) return 'May isang sulok na baluktot ang ikot.' + tail;
    if (!edgeFlipOk(s)) return 'May isang gilid na baligtad.' + tail;
    if (parity(c.perm) !== parity(e.perm)) return 'May dalawang pirasong nagkapalit.' + tail;
    return null;
  }
  // "Good/bad" na gilid: dapat even ang bilang ng baligtad
  function edgeFlipOk(s) {
    const rank = c => (c === Y || c === W ? 2 : c === 'G' || c === 'B' ? 1 : 0);
    const spot = i => 'UD'.includes(FACES[(i / 9) | 0]) ? 2 : 'FB'.includes(FACES[(i / 9) | 0]) ? 1 : 0;
    let bad = 0;
    for (const [a, b] of EDGES) if ((rank(s[a]) > rank(s[b])) !== (spot(a) > spot(b))) bad++;
    return bad % 2 === 0;
  }

  const api = { FACES, COLORS, NAMES, TURN, facelets, apply, run, times, name, inverse, solved, isSolved, scramble, solve, check };
  if (typeof module !== 'undefined') module.exports = api; else root.Cube = api;
})(typeof self !== 'undefined' ? self : this);
