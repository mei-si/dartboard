import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkoutFor, dartValue, isPossibleVisit } from '../js/checkout.js';
import { computeX01, computeHunter, computeCricket, computeBobs27, isBust, rematchPlayers } from '../js/logic.js';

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

test('X01: Checkout nur, wenn der Rest auscheckbar ist', () => {
  assert.equal(isBust(40, 40), false);
  assert.equal(isBust(170, 170), false);
  assert.equal(isBust(180, 180), true, 'über 170 geht mit Double Out nicht');
  for (const b of [159, 162, 163, 165, 166, 168, 169]) assert.equal(isBust(b, b), true, `Bogey ${b}`);
  assert.equal(isBust(50, 49), true, 'Rest 1');
  assert.equal(isBust(50, 60), true, 'überworfen');

  let r = computeX01(x01(['A']), [s(121), s(180)]); // Rest 180, dann 180
  assert.equal(r.done, false);
  assert.equal(r.rests[0], 180);
  assert.equal(r.last.bust, true);
  r = computeX01(x01(['A']), [s(142), s(159)]); // Rest 159, dann 159
  assert.equal(r.done, false);
  assert.equal(r.last.bust, true);
  r = computeX01(x01(['A']), [s(131), s(170)]); // Rest 170, dann 170
  assert.equal(r.done, true);
});

test('X01: letzte Aufnahme je Spieler, neues Leg beginnt leer', () => {
  const cfg = x01(['A', 'B'], { legsToWin: 2 });
  let r = computeX01(cfg, []);
  assert.deepEqual(r.lastVisits, [null, null]);
  r = computeX01(cfg, [s(60), { t: 'bust' }, s(100), s(45)]);
  assert.deepEqual(r.lastVisits, [{ v: 100, bust: false }, { v: 45, bust: false }]);
  r = computeX01(cfg, [s(60), { t: 'bust' }]);
  assert.deepEqual(r.lastVisits[1], { v: null, bust: true }, 'BUST-Taste');
  r = computeX01(cfg, [s(180), s(0), s(150)]); // A: Rest 121, B: 0, A wirft 150 → Bust
  assert.deepEqual(r.lastVisits[0], { v: 150, bust: true }, 'überworfen');
  r = computeX01(cfg, [s(180), s(0), s(121)]); // A gewinnt Leg 1
  assert.deepEqual(r.lastVisits, [null, null]);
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

const hunter = (n, lives = 3) => ({ type: 'hunter', players: Array.from({ length: n }, (_, i) => 'P' + i), numbers: [20, 19, 18, 17, 16, 15].slice(0, n), lives });
// k Tipps auf die Kachel von Spieler t (Doppel = 2 Tipps, Triple = 3 Tipps)
const hit = (t, k = 1) => Array.from({ length: k }, () => ({ t: 'hit', target: t }));
const next = { t: 'next' };

test('Hunter: Aufbauen auf eigener Zahl, Überschuss verfällt', () => {
  const r = computeHunter(hunter(2), [...hit(0, 2), ...hit(0, 3)]);
  assert.equal(r.pts[0], 3);
  assert.equal(r.turn.length, 3, 'nur 3 Treffer zählen');
  assert.equal(r.last.kind, 'none');
});

test('Hunter: fremde Zahl ohne Hunter-Status ist gesperrt, Weiter wechselt den Spieler', () => {
  const r = computeHunter(hunter(2), hit(1, 3));
  assert.deepEqual(r.pts, [0, 0]);
  assert.deepEqual(r.lives, [3, 3]);
  assert.deepEqual(r.targets, [true, false]);
  const r2 = computeHunter(hunter(2), [...hit(1, 3), next]);
  assert.equal(r2.active, 1);
  assert.deepEqual(r2.turn, []);
});

test('Hunter: ganze Runde – Triple aufbauen, Doppel und Triple auf zwei Gegner', () => {
  const r = computeHunter(hunter(3), [...hit(0, 3), ...hit(1, 2), ...hit(2, 3)]);
  assert.deepEqual(r.pts, [3, 0, 0]);
  assert.deepEqual(r.lives, [3, 1, 1], 'C verliert alle Leben und bekommt das Zusatzleben');
  assert.equal(r.bonus, 2);
  assert.equal(r.active, 0, 'Runde endet erst mit Weiter');
  assert.equal(r.turn.length, 8);
  assert.equal(r.done, false);
  const r2 = computeHunter(hunter(3), [...hit(0, 3), ...hit(1, 2), ...hit(2, 3), next]);
  assert.equal(r2.active, 1);
});

test('Hunter: Schaden erst Punkte, dann Leben; Hunter-Status geht verloren', () => {
  const r = computeHunter(hunter(2), [...hit(0, 3), next, ...hit(1, 2), next, ...hit(1, 3)]);
  assert.deepEqual(r.pts, [3, 0]);
  assert.deepEqual(r.lives, [3, 2]);
  // B ist Hunter, verliert durch A einen Punkt und muss neu aufbauen
  const ev = [...hit(0, 3), next, ...hit(1, 3), next, ...hit(1, 1), next];
  const r2 = computeHunter(hunter(2), ev);
  assert.deepEqual(r2.pts, [3, 2]);
  assert.deepEqual(r2.targets, [false, true], 'B kann A nicht angreifen, aber wieder aufbauen');
  const r3 = computeHunter(hunter(2), [...ev, ...hit(0), ...hit(1)]);
  assert.deepEqual(r3.pts, [3, 3]);
  assert.deepEqual(r3.lives, [3, 3]);
});

test('Hunter: kein Eigentor – eigene Zahl als Hunter bewirkt nichts', () => {
  const r = computeHunter(hunter(2), [...hit(0, 3), next, next, ...hit(0, 3)]);
  assert.deepEqual(r.pts, [3, 0]);
  assert.deepEqual(r.lives, [3, 3]);
  assert.deepEqual(r.targets, [false, true]);
});

test('Hunter: Angriff bis zum Ausscheiden beendet das Spiel', () => {
  const r = computeHunter(hunter(2), [...hit(0, 3), ...hit(1, 4)]); // 3 Leben + Zusatzleben
  assert.equal(r.lives[1], 0);
  assert.equal(r.done, true);
  assert.deepEqual(r.standings, [0, 1]);
  assert.deepEqual(r.targets, [false, false]);
});

test('Hunter: Ausgeschiedene sind gesperrt und werden übersprungen', () => {
  const r = computeHunter(hunter(3), [...hit(0, 3), ...hit(2, 4), ...hit(2)]);
  assert.deepEqual(r.lives, [3, 3, 0]);
  assert.equal(r.last.kind, 'none');
  assert.equal(r.targets[2], false);
  const r2 = computeHunter(hunter(3), [...hit(0, 3), ...hit(2, 4), next, next]);
  assert.equal(r2.active, 0, 'C wird übersprungen');
  assert.equal(r2.done, false);
});

test('Hunter: höchstens 9 Treffer pro Runde', () => {
  const r = computeHunter(hunter(2, 9), [...hit(0, 3), ...hit(1, 7)]);
  assert.equal(r.lives[1], 3);
  assert.equal(r.turn.length, 9);
  assert.deepEqual(r.targets, [false, false]);
});

test('Hunter: Rückgängig über die Rundengrenze stellt die Runde wieder her', () => {
  const ev = [...hit(0, 3), ...hit(1, 2), next];
  const r = computeHunter(hunter(2), ev.slice(0, -1));
  assert.equal(r.active, 0);
  assert.equal(r.turn.length, 5);
  assert.deepEqual(r.lives, [3, 1]);
});

test('Hunter: Zusatzleben für den Ersten, der alle Leben verliert', () => {
  const ev = [...hit(0, 3), ...hit(1, 3)];
  const r = computeHunter(hunter(3), ev);
  assert.deepEqual(r.lives, [3, 1, 3]);
  assert.equal(r.bonus, 1);
  assert.equal(r.last.bonus, true);
  assert.equal(r.last.out, false);
  assert.deepEqual(r.out, []);
  assert.equal(r.turn[r.turn.length - 1].bonus, true);
  assert.equal(r.done, false);
  // Variante A: ein weiterer Treffer in derselben Runde nimmt das Zusatzleben wieder
  const r2 = computeHunter(hunter(3), [...ev, ...hit(1)]);
  assert.deepEqual(r2.lives, [3, 0, 3]);
  assert.equal(r2.last.out, true);
  assert.deepEqual(r2.out, [1]);
  // Es gibt nur eins: der Nächste fliegt direkt raus
  const r3 = computeHunter(hunter(3), [...ev, next, next, next, ...hit(2, 3)]);
  assert.deepEqual(r3.lives, [3, 1, 0]);
  assert.equal(r3.bonus, 1);
  assert.equal(r3.last.bonus, false);
  assert.deepEqual(r3.out, [2]);
});

test('Hunter: Zusatzleben auch bei 1 Leben und im Spiel zu zweit', () => {
  const r = computeHunter(hunter(2, 1), [...hit(0, 3), ...hit(1)]);
  assert.deepEqual(r.lives, [1, 1]);
  assert.equal(r.bonus, 1);
  assert.equal(r.done, false, 'Spiel geht weiter');
  const r2 = computeHunter(hunter(2, 1), [...hit(0, 3), ...hit(1, 2)]);
  assert.equal(r2.done, true);
  assert.deepEqual(r2.standings, [0, 1]);
});

test('Hunter: mit Zusatzleben muss man sich neu zum Hunter aufbauen', () => {
  // B wird Hunter, verliert die 3 Punkte und alle Leben, bekommt das Zusatzleben ohne Punkte
  const ev = [next, ...hit(1, 3), next, ...hit(0, 3), next, next, ...hit(1, 6)];
  const r = computeHunter(hunter(2), ev);
  assert.deepEqual(r.pts, [3, 0]);
  assert.deepEqual(r.lives, [3, 1]);
  assert.equal(r.bonus, 1);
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

test('Revanche: Rangliste von hinten, der Letzte beginnt', () => {
  // X01 um die Plätze: B checkt zuerst aus, dann C, A bleibt Letzter
  const ev = [s(0), s(180), s(0), s(0), s(121), s(180), s(0), s(121)];
  assert.deepEqual(rematchPlayers({ cfg: x01(['A', 'B', 'C']), events: ev }), ['A', 'C', 'B']);
  // X01 mit Legs: A gewinnt 2:1
  const legs = [s(180), s(0), s(121), s(180), s(0), s(121), s(180), s(0), s(121)];
  assert.deepEqual(rematchPlayers({ cfg: x01(['A', 'B'], { legsToWin: 2 }), events: legs }), ['B', 'A']);
  // Hunter: P2 fliegt zuerst raus (nach dem Zusatzleben), dann P1
  const h = [...hit(0, 3), ...hit(2, 4), next, next, next, ...hit(1, 3)];
  assert.deepEqual(rematchPlayers({ cfg: hunter(3), events: h }), ['P2', 'P1', 'P0']);
  // Cricket: B gewinnt → A beginnt
  const c = [];
  for (let i = 0; i < 6; i++) c.push(...taps(0, 3), ...taps(1, 3));
  c.push(...taps(1, 3));
  assert.deepEqual(rematchPlayers({ cfg: { players: ['A', 'B'] }, events: c }), ['A', 'B']);
  // Cricket: A gewinnt → B beginnt
  const c2 = [];
  for (let i = 0; i < 6; i++) c2.push(...taps(0, 3), ...(i === 0 ? taps(0, 1) : []), ...taps(1, 3));
  c2.push(...taps(0, 3));
  assert.deepEqual(rematchPlayers({ cfg: { players: ['A', 'B'] }, events: c2 }), ['B', 'A']);
  // Solo bleibt solo
  assert.deepEqual(rematchPlayers({ cfg: x01(['A']), events: [s(180), s(121)] }), ['A']);
});

const bobs = (players) => ({ type: 'bobs27', players });
const rounds = (...ks) => ks.map((h) => ({ h }));

test("Bob's 27: perfektes Spiel ergibt 1437 Punkte", () => {
  const r = computeBobs27(bobs(['A']), rounds(...Array(21).fill(3)));
  assert.equal(r.score[0], 1437);
  assert.equal(r.done, true);
  assert.equal(r.outAt[0], null);
  assert.deepEqual(r.stats[0], { darts: 63, hits: 63, doubles: 21, rate: 1 });
});

test("Bob's 27: Treffer zählen den Doppelwert, kein Treffer kostet nur den Einzelwert", () => {
  let r = computeBobs27(bobs(['A']), rounds(0));
  assert.equal(r.score[0], 26, 'D1 verfehlt: −1');
  assert.equal(r.target, 2);
  r = computeBobs27(bobs(['A']), rounds(0, 2, 1));
  assert.equal(r.score[0], 27 - 1 + 8 + 6);
  assert.deepEqual(r.last, { p: 0, round: 2, k: 1, delta: 6, out: false });
  assert.deepEqual(r.hits[0], [0, 2, 1]);
  // D7 verfehlt: −7 (nicht −14)
  r = computeBobs27(bobs(['A']), rounds(1, 1, 1, 1, 1, 1, 0));
  assert.equal(r.last.delta, -7);
  // Bull: Treffer 50, verfehlt −25
  r = computeBobs27(bobs(['A']), rounds(...Array(20).fill(1), 2));
  assert.equal(r.score[0], 27 + 420 + 100);
  assert.equal(r.done, true);
  r = computeBobs27(bobs(['A']), rounds(...Array(20).fill(1), 0));
  assert.equal(r.score[0], 27 + 420 - 25);
});

test("Bob's 27: unter 0 ist das Spiel vorbei, genau 0 geht weiter", () => {
  // 27 − 1 − 2 − 3 − 4 − 5 − 6 = 6, D7 verfehlt: −1
  const r = computeBobs27(bobs(['A']), rounds(0, 0, 0, 0, 0, 0, 0));
  assert.equal(r.score[0], -1);
  assert.equal(r.outAt[0], 6);
  assert.equal(r.last.out, true);
  assert.equal(r.done, true);
  const r2 = computeBobs27(bobs(['A']), rounds(0, 0, 0, 0, 0, 0));
  assert.equal(r2.score[0], 6);
  assert.equal(r2.done, false);
  // 27 − 1 − 2 + 6 − 4 − 5 − 6 − 7 − 8 = 0
  const zero = rounds(0, 0, 1, 0, 0, 0, 0, 0);
  const r3 = computeBobs27(bobs(['A']), zero);
  assert.equal(r3.score[0], 0);
  assert.equal(r3.done, false);
  assert.equal(r3.outAt[0], null);
  assert.equal(computeBobs27(bobs(['A']), [...zero, ...rounds(1)]).score[0], 18);
});

test("Bob's 27: mehrere Spieler reihum, Ausgeschiedene werden übersprungen", () => {
  const cfg = bobs(['A', 'B', 'C']);
  // D1–D6: A und C treffen je einmal, B nie (27 − 21 = 6); D7: A trifft
  const ev = [];
  for (let i = 0; i < 6; i++) ev.push(...rounds(1, 0, 1));
  ev.push(...rounds(1));
  let r = computeBobs27(cfg, ev);
  assert.equal(r.round, 6);
  assert.equal(r.active, 1);
  assert.equal(r.score[1], 6);
  ev.push(...rounds(0)); // B verfehlt D7 → −1, raus
  r = computeBobs27(cfg, ev);
  assert.equal(r.outAt[1], 6);
  assert.equal(r.active, 2, 'C ist dran');
  ev.push(...rounds(1)); // C D7
  r = computeBobs27(cfg, ev);
  assert.equal(r.round, 7);
  assert.equal(r.active, 0);
  ev.push(...rounds(1)); // A D8 → B wird übersprungen
  r = computeBobs27(cfg, ev);
  assert.equal(r.active, 2);
  assert.equal(r.done, false);
});

test("Bob's 27: Rangliste – durchgekommen nach Punkten, dann später raus = besser", () => {
  const cfg = bobs(['A', 'B', 'C']);
  const ev = rounds(0, 0, 0, 0, 0, 0, 0, 0, 0); // D1–D3 alle verfehlt: je 21
  ev.push(...rounds(0, 0, 1)); // D4: A 17, B 17, C 29
  ev.push(...rounds(0, 3, 0)); // D5: A 12, B 47, C 24
  ev.push(...rounds(0, 0, 3)); // D6: A 6, B 41, C 60
  ev.push(...rounds(0, 1, 0)); // D7: A −1 → raus, B 55, C 53
  let r = computeBobs27(cfg, ev);
  assert.equal(r.outAt[0], 6);
  assert.deepEqual(r.score, [-1, 55, 53]);
  // B trifft ab D8 immer einmal, C verfehlt: 45, 36, 26, 15, 3, bei D13 −10 → raus
  for (let t = 8; t <= 13; t++) ev.push(...rounds(1, 0));
  r = computeBobs27(cfg, ev);
  assert.equal(r.outAt[2], 12);
  assert.equal(r.score[2], -10);
  for (let t = 14; t <= 21; t++) ev.push(...rounds(1)); // B allein bis Bull
  r = computeBobs27(cfg, ev);
  assert.equal(r.done, true);
  assert.deepEqual(r.standings, [1, 2, 0]);
  assert.deepEqual(rematchPlayers({ cfg, events: ev }), ['A', 'C', 'B']);
});
