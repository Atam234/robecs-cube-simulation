// Patakbuhin: node test.js
const assert = require('assert'), C = require('./cube.js');
const S = C.solved();
for (const m of 'URFDLBy') assert.deepStrictEqual(C.run(S, [m, m, m, m]), S);
const rep = (a, n) => Array(n).fill(a.split(' ')).flat();
assert(C.isSolved(C.run(S, rep("R U R' U'", 6))) && !C.isSolved(C.run(S, rep("R U R' U'", 3))));
assert(C.isSolved(C.run(S, rep("R U", 105))));
assert.deepStrictEqual(C.run(S, "R U R' U R U2 R'".split(' ')).slice(0, 9).filter(c => c === 'Y').length, 6);
assert.deepStrictEqual(C.solve(S), []);
const N = +process.argv[2] || 5000; let sum = 0, max = 0;
for (let i = 0; i < N; i++) {
  const s = C.run(S, C.scramble(1 + i % 30));
  assert.strictEqual(C.check(s), null);
  let q = s, ph = 0, n = 0;
  for (const c of C.solve(s)) { assert(c.ph >= ph); ph = c.ph; q = C.run(q, c.moves); assert(!c.moves.some(m => m[0] === 'B')); n += c.moves.filter(m => m[0] !== 'y').length; }
  assert(C.isSolved(q)); if (i % 30 >= 20) { sum += n; } max = Math.max(max, n);
  // tatlong uri ng imposibleng cube
  const sw = (...ix) => { const t = s.slice(); ix.forEach((a, k) => { t[a] = s[ix[(k + 1) % ix.length]]; }); return t; };
  assert.match(C.check(sw(7, 19)), /baligtad/); assert.match(C.check(sw(8, 20, 9)), /baluktot/);
  let p = sw(7, 5); p[19] = s[10]; p[10] = s[19]; assert.match(C.check(p), /nagkapalit/);
}
assert.match(C.check(S.map((c, i) => i ? c : '')), /walang kulay/);
console.log(`OK: ${N} gulo, lahat nabuo. Karaniwan ${(sum / (N / 3)).toFixed(0)} ikot, pinakamarami ${max}.`);
