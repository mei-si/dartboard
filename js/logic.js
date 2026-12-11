// Spiellogik. Jedes Spiel = Konfiguration + Liste von Eingaben (events).
// Der Spielstand wird immer komplett aus den Eingaben neu berechnet,
// dadurch sind Rückgängig und Speichern trivial.

import { checkoutFor } from './checkout.js';

/* ------------------------------------------------------------------ X01 */

/**
 * Bust bei Double Out: überworfen, Rest 1 bliebe, oder genau den Rest getroffen,
 * obwohl der Rest gar nicht auscheckbar ist (über 170 oder Bogey-Zahl wie 159).
 */
export function isBust(rest, v) {
  return v > rest || rest - v === 1 || (v === rest && !checkoutFor(rest));
}

export function computeX01(cfg, events) {
  const n = cfg.players.length;
  const multi = cfg.legsToWin > 1;
  const stats = cfg.players.map(() => ({
    points: 0, visits: 0, high: 0, c100: 0, c140: 0, c180: 0, legs: 0,
  }));

  let leg = 0, starter = 0, rests = [], finished = [], active = 0;
  let lastVisits = []; // letzte Aufnahme je Spieler im laufenden Leg: { v, bust } oder null
  let done = false, last = null;

  const startLeg = () => {
    starter = leg % n;
    rests = cfg.players.map(() => cfg.start);
    finished = [];
    lastVisits = cfg.players.map(() => null);
    active = starter;
  };
  const nextActive = (p) => {
    for (let k = 1; k <= n; k++) {
      const q = (p + k) % n;
      if (!finished.includes(q)) return q;
    }
    return p;
  };

  startLeg();

  for (const ev of events) {
    if (done) break;
    const p = active;
    const rest = rests[p];
    const v = ev.t === 'bust' ? 0 : ev.v;
    const bust = ev.t === 'bust' || isBust(rest, v);
    const st = stats[p];
    st.visits++;
    lastVisits[p] = { v: ev.t === 'bust' ? null : v, bust };
    last = { p, v, bust, checkout: false, legWon: false, rest: bust ? rest : rest - v };

    if (bust) {
      active = nextActive(p);
      continue;
    }
    st.points += v;
    if (v > st.high) st.high = v;
    if (v === 180) st.c180++;
    else if (v >= 140) st.c140++;
    else if (v >= 100) st.c100++;

    rests[p] = rest - v;
    if (rests[p] === 0) {
      last.checkout = true;
      finished.push(p);
      if (multi) {
        st.legs++;
        last.legWon = true;
        if (st.legs >= cfg.legsToWin) { done = true; break; }
        leg++;
        startLeg();
        continue;
      }
      if (n - finished.length <= 1) { done = true; break; }
    }
    active = nextActive(p);
  }

  const avg = (i) => (stats[i].visits ? stats[i].points / stats[i].visits : 0);
  let standings;
  if (multi) {
    standings = cfg.players.map((_, i) => i)
      .sort((a, b) => stats[b].legs - stats[a].legs || avg(b) - avg(a));
  } else {
    const rest = cfg.players.map((_, i) => i).filter((i) => !finished.includes(i))
      .sort((a, b) => rests[a] - rests[b]);
    standings = [...finished, ...rest];
  }

  return { rests, active, finished, leg, starter, stats, avg, done, standings, last, lastVisits };
}

/* --------------------------------------------------------------- Hunter */

export const MAX_HUNTER_HITS = 9;

export function computeHunter(cfg, events) {
  const n = cfg.players.length;
  const pts = cfg.players.map(() => 0);
  const lives = cfg.players.map(() => cfg.lives);
  const out = [];
  let active = 0, done = false, last = null;
  let turn = []; // Treffer der laufenden Runde: { t, kind, hunter?, out?, bonus? }
  let bonus = null; // wer das Zusatzleben bekommen hat (es gibt nur eins pro Spiel)

  const alive = (i) => lives[i] > 0;
  const aliveCount = () => lives.filter((l) => l > 0).length;
  const nextAlive = (p) => {
    for (let k = 1; k <= n; k++) {
      const q = (p + k) % n;
      if (alive(q)) return q;
    }
    return p;
  };
  // Eigene Zahl zählt nur bis 3, fremde Zahlen nur als Hunter; Ausgeschiedene nie.
  // Mehr als 9 Treffer (3 Triple) gehen in einer Runde nicht.
  const canHit = (p, t) => {
    if (!alive(t) || turn.length >= MAX_HUNTER_HITS) return false;
    return t === p ? pts[p] < 3 : pts[p] === 3;
  };

  for (const ev of events) {
    if (done) break;
    const p = active;

    if (ev.t === 'next') {
      active = nextAlive(p);
      turn = [];
      last = { p, kind: 'next' };
      continue;
    }
    if (ev.t !== 'hit') continue;

    const t = ev.target;
    if (!canHit(p, t)) { last = { p, t, kind: 'none' }; continue; }

    if (t === p) {
      pts[p] += 1;
      last = { p, t, kind: 'build', hunter: pts[p] === 3 };
    } else if (pts[t] > 0) {
      pts[t] -= 1;
      last = { p, t, kind: 'attack', fromPts: 1, fromLives: 0, out: false };
    } else {
      lives[t] -= 1;
      // Wer als Erster sein letztes Leben verliert, bekommt das Zusatzleben statt rauszufliegen
      const gotBonus = lives[t] === 0 && bonus === null;
      if (gotBonus) { bonus = t; lives[t] = 1; }
      if (lives[t] === 0) out.push(t);
      last = { p, t, kind: 'attack', fromPts: 0, fromLives: 1, out: lives[t] === 0, bonus: gotBonus };
    }
    turn.push({ t, kind: last.kind, hunter: !!last.hunter, out: !!last.out, bonus: !!last.bonus });
    if (aliveCount() <= 1) done = true;
  }

  const winners = cfg.players.map((_, i) => i).filter(alive);
  const standings = [...winners, ...[...out].reverse()];
  const targets = cfg.players.map((_, t) => !done && canHit(active, t));
  return { pts, lives, out, bonus, active, next: nextAlive(active), turn, targets, done, last, standings };
}

/* -------------------------------------------------------------- Cricket */

export const CRICKET_ROWS = [20, 19, 18, 17, 16, 15, 25];

export function computeCricket(cfg, events) {
  const marks = [CRICKET_ROWS.map(() => 0), CRICKET_ROWS.map(() => 0)];
  const points = [0, 0];
  const bullClosed = [];
  let row = 0, done = false, winner = null, last = null;
  const BULL = CRICKET_ROWS.length - 1;

  for (const ev of events) {
    if (done) break;
    const p = ev.p, o = 1 - p;
    if (marks[p][row] < 3) {
      marks[p][row]++;
      last = { p, row, kind: 'mark' };
      if (marks[p][row] === 3 && row === BULL) bullClosed.push(p);
    } else if (marks[o][row] < 3) {
      points[p] += CRICKET_ROWS[row];
      last = { p, row, kind: 'points', v: CRICKET_ROWS[row] };
    } else {
      continue;
    }
    if (row < BULL && marks[0][row] >= 3 && marks[1][row] >= 3) row++;
    if (row === BULL) {
      for (const q of bullClosed) {
        if (points[q] >= points[1 - q]) { winner = q; done = true; break; }
      }
    }
  }

  const standings = winner === null ? [0, 1] : [winner, 1 - winner];
  return { marks, points, row, done, winner, last, standings };
}

/* ------------------------------------------------------------- Bob's 27 */

// Ziele der Reihe nach: D1 bis D20, dann Bull (25 → Doppel-Bull = 50)
export const BOBS_TARGETS = [...Array.from({ length: 20 }, (_, i) => i + 1), 25];
export const BOBS_START = 27;
export const bobsValue = (target) => target * 2; // pro Treffer: Doppelwert
export const bobsMiss = (target) => target; // kein Treffer: nur der Einzelwert (Bull 25)

/**
 * Bob's 27: Start mit 27 Punkten, pro Runde 3 Darts aufs Doppel.
 * Eingabe je Runde: { h } = Treffer 0–3. Jeder Treffer bringt den Wert des Doppels,
 * kein Treffer kostet nur den Einzelwert (D7 daneben = −7). Unter 0 = raus (genau 0 geht weiter).
 * Mehrere Spieler werfen reihum aufs selbe Doppel; Ausgeschiedene werden übersprungen.
 */
export function computeBobs27(cfg, events) {
  const n = cfg.players.length;
  const score = cfg.players.map(() => BOBS_START);
  const hits = cfg.players.map(() => []); // Treffer je Runde (0–3)
  const outAt = cfg.players.map(() => null); // Runde, in der jemand rausgeflogen ist
  let round = 0, active = 0, done = false, last = null;

  const alive = (i) => outAt[i] === null;
  const advance = (p) => {
    for (let q = p + 1; q < n; q++) if (alive(q)) { active = q; return; }
    round++;
    const first = cfg.players.findIndex((_, i) => alive(i));
    if (round >= BOBS_TARGETS.length || first < 0) { done = true; return; }
    active = first;
  };

  for (const ev of events) {
    if (done) break;
    const p = active;
    const k = Math.max(0, Math.min(3, ev.h | 0));
    const target = BOBS_TARGETS[round];
    const delta = k > 0 ? k * bobsValue(target) : -bobsMiss(target);
    score[p] += delta;
    hits[p].push(k);
    const out = score[p] < 0;
    if (out) outAt[p] = round;
    last = { p, round, k, delta, out };
    advance(p);
  }

  const stats = cfg.players.map((_, i) => {
    const h = hits[i];
    const darts = h.length * 3;
    const total = h.reduce((s, k) => s + k, 0);
    return { darts, hits: total, doubles: h.filter((k) => k > 0).length, rate: darts ? total / darts : 0 };
  });
  // Wer bis Bull durchkommt, nach Punkten; danach Ausgeschiedene: später raus = besser
  const idx = cfg.players.map((_, i) => i);
  const survivors = idx.filter(alive).sort((a, b) => score[b] - score[a]);
  const fallen = idx.filter((i) => !alive(i)).sort((a, b) => outAt[b] - outAt[a] || score[b] - score[a]);
  const standings = [...survivors, ...fallen];

  return {
    score, hits, outAt, round, active, done, last, stats, standings,
    target: done ? null : BOBS_TARGETS[round],
  };
}

/* ------------------------------------------------------------ allgemein */

export function compute(game) {
  const { cfg, events } = game;
  if (cfg.type === 'x01') return computeX01(cfg, events);
  if (cfg.type === 'hunter') return computeHunter(cfg, events);
  if (cfg.type === 'bobs27') return computeBobs27(cfg, events);
  return computeCricket(cfg, events);
}

/** Revanche: umgekehrte Rangliste, der Letzte beginnt, der Sieger wirft zuletzt. */
export function rematchPlayers(game) {
  const { standings } = compute(game);
  const n = game.cfg.players.length;
  const complete = standings.length === n && new Set(standings).size === n;
  const order = complete ? [...standings].reverse() : game.cfg.players.map((_, i) => i);
  return order.map((i) => game.cfg.players[i]);
}
