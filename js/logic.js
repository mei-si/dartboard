// Spiellogik. Jedes Spiel = Konfiguration + Liste von Eingaben (events).
// Der Spielstand wird immer komplett aus den Eingaben neu berechnet,
// dadurch sind Rückgängig und Speichern trivial.

import { isPossibleVisit } from './checkout.js';

/* ------------------------------------------------------------------ X01 */

export function computeX01(cfg, events) {
  const n = cfg.players.length;
  const multi = cfg.legsToWin > 1;
  const stats = cfg.players.map(() => ({
    points: 0, visits: 0, high: 0, c100: 0, c140: 0, c180: 0, legs: 0,
  }));

  let leg = 0, starter = 0, rests = [], finished = [], active = 0;
  let done = false, last = null;

  const startLeg = () => {
    starter = leg % n;
    rests = cfg.players.map(() => cfg.start);
    finished = [];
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
    const bust = ev.t === 'bust' || v > rest || rest - v === 1;
    const st = stats[p];
    st.visits++;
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

  return { rests, active, finished, leg, starter, stats, avg, done, standings, last };
}

export function validVisit(v) {
  return isPossibleVisit(v);
}

/* --------------------------------------------------------------- Hunter */

export function computeHunter(cfg, events) {
  const n = cfg.players.length;
  const pts = cfg.players.map(() => 0);
  const lives = cfg.players.map(() => cfg.lives);
  const out = [];
  let active = 0, dart = 0, done = false, last = null;

  const alive = (i) => lives[i] > 0;
  const aliveCount = () => lives.filter((l) => l > 0).length;
  const nextAlive = (p) => {
    for (let k = 1; k <= n; k++) {
      const q = (p + k) % n;
      if (alive(q)) return q;
    }
    return p;
  };
  const damage = (t, m) => {
    const fromPts = Math.min(pts[t], m);
    pts[t] -= fromPts;
    const fromLives = Math.min(lives[t], m - fromPts);
    lives[t] -= fromLives;
    if (lives[t] === 0) out.push(t);
    return { fromPts, fromLives, out: lives[t] === 0 };
  };

  for (const ev of events) {
    if (done) break;
    const p = active;
    last = { p, ev, kind: 'miss' };

    if (ev.t === 'hit') {
      const t = ev.target, m = ev.mult;
      if (t === p) {
        if (pts[p] < 3) {
          const before = pts[p];
          pts[p] = Math.min(3, pts[p] + m);
          last = { p, ev, kind: 'build', gained: pts[p] - before, hunter: pts[p] === 3 };
        } else {
          last = { p, ev, kind: 'self', t: p, ...damage(p, m) };
        }
      } else if (pts[p] === 3 && alive(t)) {
        last = { p, ev, kind: 'attack', t, ...damage(t, m) };
      } else {
        last = { p, ev, kind: 'none', t };
      }
    }

    dart++;
    if (aliveCount() <= 1) { done = true; break; }
    if (!alive(p) || dart >= 3) {
      dart = 0;
      active = nextAlive(p);
    }
  }

  const winners = cfg.players.map((_, i) => i).filter(alive);
  const standings = [...winners, ...[...out].reverse()];
  return { pts, lives, out, active, dart, done, last, standings };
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

/* ------------------------------------------------------------ allgemein */

export function compute(game) {
  const { cfg, events } = game;
  if (cfg.type === 'x01') return computeX01(cfg, events);
  if (cfg.type === 'hunter') return computeHunter(cfg, events);
  return computeCricket(cfg, events);
}
