import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkoutFor, dartValue, isPossibleVisit } from '../js/checkout.js';
import { computeX01, computeHunter, computeCricket } from '../js/logic.js';

const isDouble = (d) => d === 'Bull' || d[0] === 'D';
const validDart = (d) => {
  if (d === 'Bull' || d === '25') return true;
  const m = /^([TD]?)(\d+)$/.exec(d);
  return !!m && +m[2] >= 1 && +m[2] <= 20;
};

test('Finisher: alle Werte 2–170 korrekt, Bogeys leer', () => {
  const bogeys = [159, 162, 163, 165, 166, 168, 169];
  for (let r = 2; r <= 170; r++) {
    const c = checkoutFor(r);
    if (bogeys.includes(r)) { assert.equal(c, null, `Bogey ${r}`); continue; }
    assert.ok(c, `Finisher fehlt für ${r}`);
    assert.ok(c.length <= 3, `${r}: zu viele Darts`);
    assert.ok(c.every(validDart), `${r}: ungültiger Dart ${c}`);
    assert.ok(isDouble(c[c.length - 1]), `${r}: endet nicht auf Doppel ${c}`);
    assert.equal(c.reduce((s, d) => s + dartValue(d), 0), r, `${r}: Summe falsch ${c}`);
  }
  assert.equal(checkoutFor(1), null);
  assert.equal(checkoutFor(171), null);
});

test('Finisher: kürzester Weg (2 Darts wo möglich)', () => {
  // Mit 2 Darts auscheckbar: X + Doppel, X beliebiger Dart
  const singles = [0];
  for (let i = 1; i <= 20; i++) singles.push(i, 2 * i, 3 * i);
  singles.push(25, 50);
  const doubles = [];
  for (let i = 1; i <= 20; i++) doubles.push(2 * i);
  doubles.push(50);
  for (let r = 2; r <= 170; r++) {
    const c = checkoutFor(r);
    if (!c) continue;
    const one = doubles.includes(r);
    const two = singles.some((s) => doubles.includes(r - s));
    if (one) assert.equal(c.length, 1, `${r} geht mit 1 Dart: ${c}`);
    else if (two) assert.equal(c.length, 2, `${r} geht mit 2 Darts: ${c}`);
  }
});

test('Unmögliche Summen', () => {
  for (const v of [163, 166, 169, 172, 173, 175, 176, 178, 179, 181, -1]) assert.equal(isPossibleVisit(v), false, v);
  for (const v of [0, 1, 60, 120, 171, 174, 177, 180]) assert.equal(isPossibleVisit(v), true, v);
});

const x01 = (players, extra = {}) => ({ type: 'x01', start: 301, players, legsToWin: 1, ...extra });
const s = (v) => ({ t: 'score', v });

test('X01: Bust bei Überwerfen und Rest 1', () => {
  const cfg = x01(['A', 'B']);
  let r = computeX01(cfg, [s(180), s(0), s(100)]); // A: 21
  assert.equal(r.rests[0], 21);
  r = computeX01(cfg, [s(180), s(0), s(100), s(0), s(20)]); // Rest 1 -> Bust
  assert.equal(r.rests[0], 21);
  assert.equal(r.last.bust, true);
  r = computeX01(cfg, [s(180), s(0), s(100), s(0), s(30)]); // drüber -> Bust
  assert.equal(r.rests[0], 21);
  assert.equal(r.stats[0].visits, 3);
  assert.equal(r.stats[0].points, 280);
});

test('X01: um die Plätze spielen, ausgecheckte werden übersprungen', () => {
  const cfg = x01(['A', 'B', 'C']);
  const ev = [s(180), s(0), s(0), s(121)]; // A checkt aus
  let r = computeX01(cfg, ev);
  assert.deepEqual(r.finished, [0]);
  assert.equal(r.done, false);
  assert.equal(r.active, 1);
  ev.push(s(180), s(0), s(121)); // B, C, B checkt aus
  r = computeX01(cfg, ev);
  assert.equal(r.done, true);
  assert.deepEqual(r.standings, [0, 1, 2]);
});

test('X01: Solo endet beim Checkout', () => {
  const r = computeX01(x01(['A']), [s(180), s(121)]);
  assert.equal(r.done, true);
  assert.deepEqual(r.standings, [0]);
});

test('X01: Legs, Startspieler wechselt, Match endet bei First to 2', () => {
  const cfg = x01(['A', 'B'], { legsToWin: 2 });
  const ev = [s(180), s(0), s(121)]; // Leg 1: A
  let r = computeX01(cfg, ev);
  assert.equal(r.leg, 1);
  assert.equal(r.active, 1, 'B beginnt Leg 2');
  assert.deepEqual(r.rests, [301, 301]);
  ev.push(s(180), s(0), s(121)); // Leg 2: B
  r = computeX01(cfg, ev);
  assert.equal(r.active, 0, 'A beginnt Leg 3');
  ev.push(s(180), s(0), s(121)); // Leg 3: A
  r = computeX01(cfg, ev);
  assert.equal(r.done, true);
  assert.equal(r.stats[0].legs, 2);
  assert.deepEqual(r.standings, [0, 1]);
});

const hunter = (n) => ({ type: 'hunter', players: Array.from({ length: n }, (_, i) => 'P' + i), numbers: [20, 19, 18, 17, 16, 15].slice(0, n), lives: 3 });
const hit = (target, mult) => ({ t: 'hit', target, mult });
const miss = { t: 'miss' };

test('Hunter: Punkte aufbauen, Überschuss verfällt', () => {
  const r = computeHunter(hunter(2), [hit(0, 2), hit(0, 3)]);
  assert.equal(r.pts[0], 3);
});

test('Hunter: Treffer ohne Hunter-Status bewirkt nichts', () => {
  const r = computeHunter(hunter(2), [hit(1, 3), miss, miss]);
  assert.deepEqual(r.pts, [0, 0]);
  assert.deepEqual(r.lives, [3, 3]);
  assert.equal(r.active, 1);
});

test('Hunter: Schaden erst Punkte, dann Leben; Hunter-Status geht verloren', () => {
  // A wird Hunter, B baut 2 Punkte, A trifft B Triple: 2 Punkte + 1 Leben
  const r = computeHunter(hunter(2), [hit(0, 3), miss, miss, hit(1, 2), miss, miss, hit(1, 3)]);
  assert.deepEqual(r.pts, [3, 0]);
  assert.deepEqual(r.lives, [3, 2]);
  // A trifft sich selbst Doppel: verliert 2 Punkte, kein Hunter mehr, dann baut er wieder auf
  const r2 = computeHunter(hunter(2), [hit(0, 3), miss, miss, miss, miss, miss, hit(0, 2), hit(0, 1), hit(1, 3)]);
  assert.deepEqual(r2.pts, [2, 0]);
  assert.deepEqual(r2.lives, [3, 3], 'Angriff ohne Hunter-Status wirkt nicht');
});

test('Hunter: Eigentor als Hunter kostet erst die Hunter-Punkte', () => {
  const ev = [hit(0, 3), miss, miss, miss, miss, miss, // A Hunter
    hit(0, 3), hit(0, 1)]; // -3 Punkte (kein Hunter mehr), dann wieder +1
  const r = computeHunter(hunter(2), ev);
  assert.deepEqual(r.pts, [1, 0]);
  assert.deepEqual(r.lives, [3, 3]);
});

test('Hunter: Angriff bis zum Ausscheiden beendet das Spiel', () => {
  const ev = [hit(0, 3), hit(1, 3), hit(1, 3)]; // A Hunter, B -3 Leben
  const r = computeHunter(hunter(2), ev);
  assert.equal(r.lives[1], 0);
  assert.equal(r.done, true);
  assert.deepEqual(r.standings, [0, 1]);
});

test('Hunter: Treffer auf ausgeschiedenen Spieler bewirkt nichts', () => {
  const ev = [hit(0, 3), hit(2, 3), hit(2, 3), miss, miss, miss, hit(2, 3)];
  const r = computeHunter(hunter(3), ev);
  assert.deepEqual(r.lives, [3, 3, 0]);
  assert.equal(r.last.kind, 'none');
});

test('Hunter: Ausgeschiedene werden übersprungen, Reihenfolge der Plätze', () => {
  const ev = [hit(0, 3), hit(2, 3), hit(2, 3), // A Hunter, C: -3, -3 → raus
    miss, miss, miss]; // B
  const r = computeHunter(hunter(3), ev);
  assert.equal(r.lives[2], 0);
  assert.equal(r.active, 0, 'C wird übersprungen');
  assert.equal(r.done, false);
});

const tap = (p) => ({ p });
const taps = (p, k) => Array.from({ length: k }, () => tap(p));

test('Cricket: Zeile wird erst frei, wenn beide zu haben; Punkte dazwischen', () => {
  let ev = [...taps(0, 3), ...taps(0, 2)]; // A zu + 2x20 Punkte
  let r = computeCricket({ players: ['A', 'B'] }, ev);
  assert.equal(r.row, 0);
  assert.deepEqual(r.points, [40, 0]);
  ev = [...ev, ...taps(1, 3)];
  r = computeCricket({ players: ['A', 'B'] }, ev);
  assert.equal(r.row, 1);
});

test('Cricket: Führender schließt Bull → Sieg', () => {
  const ev = [];
  for (let i = 0; i < 6; i++) ev.push(...taps(0, 3), ...(i === 0 ? taps(0, 1) : []), ...taps(1, 3));
  ev.push(...taps(0, 3));
  const r = computeCricket({ players: ['A', 'B'] }, ev);
  assert.equal(r.done, true);
  assert.equal(r.winner, 0);
});

test('Cricket: Zurückliegender schließt Bull und sammelt, bis er gleichzieht', () => {
  const ev = [];
  for (let i = 0; i < 6; i++) ev.push(...taps(0, 3), ...(i === 0 ? taps(0, 2) : []), ...taps(1, 3)); // A 40 Punkte
  ev.push(...taps(1, 3)); // B Bull zu, liegt hinten
  let r = computeCricket({ players: ['A', 'B'] }, ev);
  assert.equal(r.done, false);
  ev.push(tap(1)); // +25
  r = computeCricket({ players: ['A', 'B'] }, ev);
  assert.equal(r.done, false);
  ev.push(tap(1)); // 50 ≥ 40
  r = computeCricket({ players: ['A', 'B'] }, ev);
  assert.equal(r.done, true);
  assert.equal(r.winner, 1);
});

test('Cricket: Gleichstand → wer Bull zuerst zu hat', () => {
  const ev = [];
  for (let i = 0; i < 6; i++) ev.push(...taps(0, 3), ...taps(1, 3));
  ev.push(...taps(1, 3));
  const r = computeCricket({ players: ['A', 'B'] }, ev);
  assert.equal(r.done, true);
  assert.equal(r.winner, 1);
});
