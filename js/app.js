import { compute, isBust, rematchPlayers, CRICKET_ROWS, MAX_HUNTER_HITS, BOBS_TARGETS, bobsValue, bobsMiss } from './logic.js';
import { checkoutFor, isPossibleVisit } from './checkout.js';

/* =================================================================== Basis */

const app = document.getElementById('app');
const LS = {
  names: 'dartboard.names', game: 'dartboard.game', setup: 'dartboard.setup',
  seeded: 'dartboard.seeded', migrated: 'dartboard.migrated', records: 'dartboard.records',
};

const store = {
  get(k, def) {
    try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; }
  },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privat / voll */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* egal */ } },
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ICON = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  grip: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h4v4M4 20L20 4M20 16v4h-4M15 15l5 5M4 4l5 5"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.6-9.5-9.2C1 8.2 3.3 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.7 0 6 3.7 4.5 7.3C19.5 16.4 12 21 12 21z"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 21h8M9 18h6"/></svg>',
  board: '<svg viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="21" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="24" r="13" stroke="currentColor" stroke-width="3" opacity=".55"/><circle cx="24" cy="24" r="5" fill="currentColor"/></svg>',
  // Doppelring hervorgehoben
  double: '<svg viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="19.5" stroke="currentColor" stroke-width="5"/><circle cx="24" cy="24" r="12" stroke="currentColor" stroke-width="2.5" opacity=".4"/><circle cx="24" cy="24" r="4.5" fill="currentColor" opacity=".4"/></svg>',
};

// Cricket-Markierungen: 1 = /, 2 = X, 3 = ⊗
const MARK = [
  '<svg viewBox="0 0 40 40"><path d="M10 30L30 10" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/></svg>',
  '<svg viewBox="0 0 40 40"><path d="M10 30L30 10" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/></svg>',
  '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"><path d="M10 30L30 10M10 10l20 20"/></svg>',
  '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><circle cx="20" cy="20" r="16"/><path d="M11 29L29 11M11 11l18 18"/></svg>',
];

const GAMES = {
  301: { title: '301', sub: 'Double Out · 1–6 Spieler', min: 1, max: 6 },
  501: { title: '501', sub: 'Double Out · 1–6 Spieler', min: 1, max: 6 },
  cricket: { title: 'Cricket', sub: '20 bis Bull · 2 Spieler', min: 2, max: 2 },
  hunter: { title: 'Hunter', sub: 'Jagd mit Leben · 2–6 Spieler', min: 2, max: 6 },
  bobs27: { title: "Bob's 27", sub: 'Doppeltraining · 1–6 Spieler', min: 1, max: 6 },
};
const TILE_ICON = {
  301: ICON.board,
  501: ICON.board,
  cricket: MARK[3],
  hunter: ICON.heart,
  bobs27: ICON.double,
};
const kindOf = (cfg) => (cfg.type === 'x01' ? String(cfg.start) : cfg.type);

// iOS braucht einen Touch-Listener, damit :active sofort greift
document.addEventListener('touchstart', () => {}, { passive: true });

// Nach FERTIG, BUST und Weiter kurz sperren: ein versehentlicher Doppeltipp
// würde sonst gleich auch den nächsten Spieler abschließen.
const TAP_LOCK_MS = 500;

/* ---------------------------------------------------------- Toast, Dialog */

let toastTimer;
function toast(text, kind = '') {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.className = `toast show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = `toast ${kind}`; }, 1600);
}

function dialog({ title, text = '', actions }) {
  const bd = document.getElementById('dialog');
  bd.innerHTML = `<div class="dialog" role="dialog" aria-modal="true">
    <h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}
    <div class="actions">${actions.map((a, i) => `<button class="btn ${a.cls || ''}" data-i="${i}">${esc(a.label)}</button>`).join('')}</div>
  </div>`;
  bd.hidden = false;
  const close = () => { bd.hidden = true; bd.innerHTML = ''; bd.onclick = null; };
  bd.onclick = (e) => {
    if (e.target === bd) { close(); return; }
    const b = e.target.closest('button[data-i]');
    if (!b) return;
    const a = actions[+b.dataset.i];
    close();
    a.run?.();
  };
}

function flash(el, kind) {
  if (!el) return;
  const cls = kind === 'bad' ? 'flash-bad' : kind === 'gold' ? 'flash-gold' : 'flash-good';
  el.classList.remove('flash-bad', 'flash-good', 'flash-gold');
  void el.offsetWidth;
  el.classList.add(cls);
}

// Vollbild schwarz mit großer weißer Schrift, verschwindet nach ca. 1,5 s (Tipp schließt sofort)
function easterEgg(text) {
  document.querySelector('.egg')?.remove();
  const el = document.createElement('div');
  el.className = 'egg';
  el.textContent = text;
  const close = () => el.remove();
  el.addEventListener('click', close);
  el.addEventListener('animationend', close);
  setTimeout(close, 1700); // falls die Animation nicht läuft
  document.body.appendChild(el);
}

/* -------------------------------------------------------- Bildschirm an */

let wakeLock = null, wantWake = false;
async function keepAwake(on) {
  wantWake = on;
  try {
    if (on && !wakeLock && 'wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && wantWake) keepAwake(true);
});

/* ==================================================================== Spiel */

let game = null; // { cfg, events }
let updatePending = false; // neue Version bereit, wird beim nächsten Startbildschirm geladen

function saveGame() { if (game) store.set(LS.game, game); }
function clearGame() { game = null; store.del(LS.game); }

function startGame(cfg) {
  game = { cfg, events: [] };
  saveGame();
  showGame();
}

// Liefert false, wenn das Spiel schon vorbei ist (z. B. Tipp während der Sieger-Anzeige)
function pushEvent(ev) {
  if (compute(game).done) return false;
  game.events.push(ev);
  saveGame();
  return true;
}

function popEvent() {
  const ev = game.events.pop();
  saveGame();
  return ev;
}

function showGame() {
  keepAwake(true);
  const st = compute(game);
  if (st.done) { showResult(); return; }
  if (game.cfg.type === 'x01') renderX01();
  else if (game.cfg.type === 'hunter') renderHunter();
  else if (game.cfg.type === 'bobs27') renderBobs27();
  else renderCricket();
}

function openMenu() {
  dialog({
    title: 'Menü',
    actions: [
      { label: 'Weiterspielen', cls: 'primary' },
      {
        label: 'Spiel beenden', cls: 'danger', run: () => dialog({
          title: 'Spiel wirklich beenden?',
          text: 'Der Spielstand geht verloren.',
          actions: [
            { label: 'Beenden', cls: 'danger', run: () => { clearGame(); keepAwake(false); showHome(); } },
            { label: 'Abbrechen' },
          ],
        }),
      },
    ],
  });
}

/* --------------------------------------------------------------- Startseite */

function showHome() {
  if (updatePending) { location.reload(); return; }
  keepAwake(false);
  app.innerHTML = `<div class="screen home">
    <header class="brand">${ICON.board.replace('<svg', '<svg style="color:var(--accent)"')}
      <div><h1>Dartboard</h1><p>Spiel auswählen</p></div>
    </header>
    <div class="tiles">
      ${Object.entries(GAMES).map(([k, g]) => `
        <button class="tile" data-kind="${k}">
          <span class="tile-mark">${TILE_ICON[k]}</span>
          <span class="tile-big">${g.title}</span>
          <span class="tile-sub">${g.sub}</span>
        </button>`).join('')}
    </div>
    <div class="home-foot">Daten bleiben nur auf diesem Handy<span data-version></span></div>
  </div>`;
  app.querySelectorAll('.tile').forEach((t) => t.addEventListener('click', () => showSetup(t.dataset.kind)));
  showVersion();
}

// Version aus dem Offline-Cache anzeigen (dartboard-v1.8 → „Version 1.8“), damit man sieht, was läuft
function showVersion() {
  if (!('caches' in window)) return;
  caches.keys().then((keys) => {
    const k = keys.find((x) => x.startsWith('dartboard-v'));
    const el = app.querySelector('[data-version]');
    if (k && el) el.textContent = ` · Version ${k.slice('dartboard-v'.length)}`;
  }).catch(() => {});
}

/* ----------------------------------------------------------- Spielerauswahl */

let setup = null;

function savedNames() { return store.get(LS.names, []); }

// Beispielnamen für alle: werden einmalig in die gespeicherten Namen übernommen,
// danach wie eigene Namen behandelt (über "Bearbeiten" löschbar, bleiben gelöscht).
const DEFAULT_NAMES = ['Uli', 'Simon', 'Peter', 'Felix', 'Chris', 'Bini', 'Flo'];
function seedNames() {
  if (store.get(LS.seeded, false)) return;
  const have = savedNames();
  const add = DEFAULT_NAMES.filter((n) => !have.some((h) => h.toLowerCase() === n.toLowerCase()));
  store.set(LS.names, [...have, ...add].slice(0, 40));
  store.set(LS.seeded, true);
}

// Einmalige Anpassungen gespeicherter Daten auf Handys mit älterer Version
function migrate() {
  if (store.get(LS.migrated, 0) >= 1) return;
  // 1: Beispielname „Peda“ heißt jetzt „Peter“ (gespeicherte Namen und letzte Spielerrunden)
  const rename = (n) => (n === 'Peda' ? 'Peter' : n);
  const unique = (list, key = (x) => x) => list.filter((x, i) => list.findIndex((y) => key(y).toLowerCase() === key(x).toLowerCase()) === i);
  store.set(LS.names, unique(savedNames().map(rename)));
  const last = store.get(LS.setup, null);
  if (last) {
    for (const k of Object.keys(last)) {
      if (!Array.isArray(last[k]?.players)) continue;
      last[k].players = unique(last[k].players.map((p) => ({ ...p, name: rename(p.name) })), (p) => p.name);
    }
    store.set(LS.setup, last);
  }
  store.set(LS.migrated, 1);
}

function showSetup(kind, players) {
  const last = store.get(LS.setup, {});
  const prev = last[kind] || {};
  const known = new Set(savedNames());
  setup = {
    kind,
    players: players
      ? players.map((name) => ({ name, guest: !known.has(name) }))
      : (prev.players || []).map((p) => ({ ...p })),
    legs: prev.legs || 1,
    lives: prev.lives || 3,
    editSaved: false,
  };
  const g = GAMES[kind];
  if (setup.players.length > g.max) setup.players.length = g.max;
  renderSetup();
}

function nextGuestName() {
  for (let i = 1; ; i++) {
    const n = `Spieler ${i}`;
    if (!setup.players.some((p) => p.name === n)) return n;
  }
}

function renderSetup() {
  const g = GAMES[setup.kind];
  const sel = setup.players;
  const selNames = new Set(sel.map((p) => p.name.toLowerCase()));
  const saved = savedNames().filter((n) => !selNames.has(n.toLowerCase()));
  const full = sel.length >= g.max;

  let hint = '';
  if (sel.length < g.min) hint = g.min === g.max ? `${g.title} braucht genau ${g.min} Spieler` : `Mindestens ${g.min} Spieler`;

  const settings = [];
  if (setup.kind === '301' || setup.kind === '501') {
    settings.push(`<div class="setting">
      <div class="setting-label">Legs<small>First to ${setup.legs} ${setup.legs === 1 ? '· ein Spiel' : ''}</small></div>
      <div class="stepper" data-key="legs" data-min="1" data-max="9">
        <button data-d="-1" ${setup.legs <= 1 ? 'disabled' : ''} aria-label="weniger">−</button>
        <output class="num">${setup.legs}</output>
        <button data-d="1" ${setup.legs >= 9 ? 'disabled' : ''} aria-label="mehr">+</button>
      </div></div>`);
  }
  if (setup.kind === 'hunter') {
    settings.push(`<div class="setting">
      <div class="setting-label">Leben</div>
      <div class="stepper" data-key="lives" data-min="1" data-max="5">
        <button data-d="-1" ${setup.lives <= 1 ? 'disabled' : ''} aria-label="weniger">−</button>
        <output class="num">${setup.lives}</output>
        <button data-d="1" ${setup.lives >= 5 ? 'disabled' : ''} aria-label="mehr">+</button>
      </div></div>`);
  }

  const focused = document.activeElement?.id === 'newName';

  app.innerHTML = `<div class="screen setup">
    <div class="topbar">
      <button class="icon-btn" data-act="home" aria-label="Zurück">${ICON.back}</button>
      <h2>${g.title}</h2>
    </div>
    <div class="setup-body">
      <div class="section-label"><span>Spieler · ${sel.length}/${g.max}</span>
        ${sel.length > 1 ? `<button data-act="shuffle">Mischen</button>` : ''}</div>
      ${sel.length ? `<ul class="plist" id="plist">
        ${sel.map((p, i) => `<li data-i="${i}">
          <span class="grip" aria-label="Verschieben">${ICON.grip}</span>
          <span class="pos num">${i + 1}.</span>
          <span class="pname ${p.guest ? 'guest' : ''}">${esc(p.name)}</span>
          <button class="remove" data-rm="${i}" aria-label="Entfernen">${ICON.x}</button>
        </li>`).join('')}
      </ul>` : `<div class="empty-hint">Noch keine Spieler. Namen unten antippen oder neu eingeben.</div>`}
      ${full ? '' : `<form class="add-row" id="addForm" autocomplete="off">
        <input id="newName" maxlength="14" placeholder="Name (leer = ${esc(nextGuestName())})" enterkeyhint="done" autocapitalize="words" autocorrect="off" spellcheck="false">
        <button class="btn primary" type="submit" aria-label="Hinzufügen">${ICON.plus}</button>
      </form>`}
      ${saved.length ? `<div class="section-label"><span>Gespeichert</span>
          <button data-act="editSaved">${setup.editSaved ? 'Fertig' : 'Bearbeiten'}</button></div>
        <div class="chips">${saved.map((n) => `<button class="chip ${setup.editSaved ? 'del' : ''}" data-name="${esc(n)}" ${!setup.editSaved && full ? 'disabled style="opacity:.4"' : ''}>
          ${setup.editSaved ? ICON.x : ICON.plus}${esc(n)}</button>`).join('')}</div>` : ''}
      ${settings.length ? `<div class="section-label"><span>Einstellungen</span></div>${settings.join('')}` : ''}
    </div>
    <div class="setup-foot">
      <div class="hint">${esc(hint)}</div>
      <button class="btn primary" data-act="start" ${hint ? 'disabled' : ''}>${setup.kind === 'hunter' ? 'Weiter zum Auswerfen' : 'Spiel starten'}</button>
    </div>
  </div>`;

  if (focused) document.getElementById('newName')?.focus();

  app.querySelector('[data-act="home"]').onclick = showHome;
  app.querySelector('[data-act="shuffle"]')?.addEventListener('click', () => {
    const a = setup.players;
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    renderSetup();
  });
  app.querySelector('[data-act="editSaved"]')?.addEventListener('click', () => {
    setup.editSaved = !setup.editSaved;
    renderSetup();
  });
  app.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => {
    setup.players.splice(+b.dataset.rm, 1);
    renderSetup();
  }));
  app.querySelectorAll('.chip').forEach((c) => c.addEventListener('click', () => {
    const name = c.dataset.name;
    if (setup.editSaved) {
      store.set(LS.names, savedNames().filter((n) => n !== name));
    } else if (setup.players.length < g.max) {
      setup.players.push({ name, guest: false });
    }
    renderSetup();
  }));
  app.querySelector('#addForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('newName');
    const name = input.value.trim().replace(/\s+/g, ' ');
    if (!name) {
      setup.players.push({ name: nextGuestName(), guest: true });
    } else if (setup.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      toast('Name ist schon dabei', 'bad');
      return;
    } else {
      setup.players.push({ name, guest: false });
    }
    renderSetup();
    // Tastatur offen lassen, damit man direkt den nächsten Namen tippen kann
    if (name && setup.players.length < g.max) document.getElementById('newName')?.focus();
  });
  app.querySelectorAll('.stepper').forEach((s) => s.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const key = s.dataset.key;
    setup[key] = Math.min(+s.dataset.max, Math.max(+s.dataset.min, setup[key] + +b.dataset.d));
    renderSetup();
  }));
  app.querySelector('[data-act="start"]').onclick = startFromSetup;

  const list = document.getElementById('plist');
  if (list) enableDrag(list, (from, to) => {
    const [p] = setup.players.splice(from, 1);
    setup.players.splice(to, 0, p);
    renderSetup();
  });
}

function enableDrag(list, onDrop) {
  list.addEventListener('pointerdown', (e) => {
    const grip = e.target.closest('.grip');
    if (!grip) return;
    e.preventDefault();
    const item = grip.closest('li');
    const items = [...list.children];
    const from = items.indexOf(item);
    const step = item.getBoundingClientRect().height + 6;
    const startY = e.clientY;
    let to = from;
    item.classList.add('dragging');
    grip.setPointerCapture(e.pointerId);

    const move = (ev) => {
      const dy = ev.clientY - startY;
      item.style.transform = `translateY(${dy}px)`;
      to = Math.max(0, Math.min(items.length - 1, from + Math.round(dy / step)));
      items.forEach((it, i) => {
        if (it === item) return;
        let shift = 0;
        if (from < to && i > from && i <= to) shift = -step;
        if (from > to && i < from && i >= to) shift = step;
        it.style.transform = shift ? `translateY(${shift}px)` : '';
      });
    };
    const up = () => {
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', up);
      grip.removeEventListener('pointercancel', up);
      if (to !== from) onDrop(from, to);
      else { item.classList.remove('dragging'); item.style.transform = ''; }
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
    grip.addEventListener('pointercancel', up);
  });
}

function startFromSetup() {
  const names = setup.players.map((p) => p.name);
  // Namen für die Vorauswahl merken
  const keep = setup.players.filter((p) => !p.guest).map((p) => p.name);
  const saved = savedNames().filter((n) => !keep.some((k) => k.toLowerCase() === n.toLowerCase()));
  store.set(LS.names, [...keep, ...saved].slice(0, 40));
  const last = store.get(LS.setup, {});
  last[setup.kind] = { players: setup.players, legs: setup.legs, lives: setup.lives };
  store.set(LS.setup, last);

  if (setup.kind === 'cricket') startGame({ type: 'cricket', players: names });
  else if (setup.kind === 'bobs27') startGame(bobsCfg(names));
  else if (setup.kind === 'hunter') showAssign(names, setup.lives);
  else startGame({ type: 'x01', start: +setup.kind, players: names, legsToWin: setup.legs });
}

/* -------------------------------------------------- Hunter: Zahlen auswerfen */

function showAssign(players, lives) {
  const nums = [];
  const render = () => {
    const cur = nums.length;
    const doneAll = cur >= players.length;
    const owner = (n) => players[nums.indexOf(n)];
    app.innerHTML = `<div class="screen assign">
      <div class="topbar">
        <button class="icon-btn" data-act="back" aria-label="Zurück">${ICON.back}</button>
        <h2>Zahlen auswerfen</h2>
      </div>
      <div class="assign-body">
        ${doneAll
          ? `<div class="assign-who">Alle Zahlen sind verteilt</div><div class="assign-sub">Viel Glück beim Jagen!</div>`
          : `<div class="assign-who"><span>${esc(players[cur])}</span> wirft</div>
             <div class="assign-sub">mit der schwachen Hand · Bull, daneben oder vergeben = nochmal</div>`}
        <div class="assign-list">${players.map((p, i) => `<div class="assign-pill ${i === cur ? 'current' : ''} ${i < cur ? 'set' : ''}">
          ${esc(p)}<b class="num">${i < cur ? nums[i] : '–'}</b></div>`).join('')}</div>
        <div class="numgrid">${Array.from({ length: 20 }, (_, i) => i + 1).map((n) => {
          const taken = nums.includes(n);
          return `<button data-n="${n}" ${taken || doneAll ? 'disabled' : ''} class="num">${n}${taken ? `<span>${esc(owner(n))}</span>` : ''}</button>`;
        }).join('')}</div>
      </div>
      <div class="assign-foot">
        <button class="btn" data-act="undo" ${cur ? '' : 'disabled'}>${ICON.undo} Zurück</button>
        ${doneAll ? `<button class="btn primary" data-act="go">Los geht's</button>` : ''}
      </div>
    </div>`;
    app.querySelector('[data-act="back"]').onclick = () => showSetup('hunter', players);
    app.querySelector('[data-act="undo"]').onclick = () => { nums.pop(); render(); };
    app.querySelector('[data-act="go"]')?.addEventListener('click', () => startGame({ type: 'hunter', players, numbers: [...nums], lives }));
    app.querySelectorAll('.numgrid button').forEach((b) => b.addEventListener('click', () => {
      nums.push(+b.dataset.n);
      render();
    }));
  };
  render();
}

/* ===================================================================== X01 */

let x01 = null; // UI-Zustand: { input, lockUntil }

function renderX01() {
  const { cfg } = game;
  const n = cfg.players.length;
  const pages = Math.ceil(n / 2);
  x01 = { input: '', lockUntil: 0 };

  // Ab 3 Spielern: Übersicht aller Reste oben (zeigt auch, welche Seite gerade zu sehen ist)
  const board = n > 2 ? `<div class="board" id="board">
      ${cfg.players.map((name, i) => `<button class="mini" data-p="${i}">
        <span class="mini-name">${esc(name)}</span><span class="mini-rest num">${cfg.start}</span>
      </button>`).join('')}
    </div>` : '';

  app.innerHTML = `<div class="screen x01">
    ${board}
    <div class="pages" id="pages">
      ${Array.from({ length: pages }, (_, pg) => `<section class="page">
        ${cfg.players.slice(pg * 2, pg * 2 + 2).map((name, k) => {
          const i = pg * 2 + k;
          return `<div class="card" data-p="${i}">
            <div class="card-top">
              <span class="legs">${cfg.legsToWin > 1 ? `Legs <b class="num" data-f="legs">0</b>` : ''}</span>
              <span class="name">${esc(name)}</span>
              <span></span>
            </div>
            <div class="card-mid">
              <div class="rest num" data-f="rest">${cfg.start}</div>
              <div class="finish" data-f="finish"></div>
            </div>
            <div class="card-foot">
              <span class="last" data-f="last"></span>
              <div class="bar"><i data-f="bar" style="width:100%"></i></div>
              <span class="avg num" data-f="avg">Ø 0.0</span>
            </div>
          </div>`;
        }).join('')}
      </section>`).join('')}
    </div>
    ${cfg.legsToWin > 1 ? '<div class="leginfo" id="leginfo"></div>' : ''}
    <div class="pad">
      <div class="entry">
        <span class="entry-who" id="who"></span>
        <span class="entry-val num placeholder" id="val">0</span>
        <span class="entry-info" id="info"></span>
      </div>
      <div class="keys">
        ${[1, 2, 3].map((d) => `<button class="key num" data-k="${d}">${d}</button>`).join('')}
        <button class="key back" data-k="del" aria-label="Löschen / Rückgängig">${ICON.del}</button>
        ${[4, 5, 6, 7, 8, 9].map((d) => `<button class="key num" data-k="${d}">${d}</button>`).join('')}
        <button class="key ok" data-k="ok" id="ok">FERTIG</button>
        <button class="key fn bust" data-k="bust">BUST</button>
        <button class="key num" data-k="0">0</button>
        <button class="key fn" data-k="menu">MENÜ</button>
      </div>
    </div>
  </div>`;

  const pagesEl = document.getElementById('pages');
  pagesEl.addEventListener('scroll', () => markPage(currentPage()), { passive: true });
  app.querySelector('.keys').addEventListener('click', (e) => {
    const b = e.target.closest('.key');
    if (b && !b.disabled) x01Key(b.dataset.k);
  });
  // Tipp in der Übersicht blättert zur Seite dieses Spielers
  document.getElementById('board')?.addEventListener('click', (e) => {
    const m = e.target.closest('.mini');
    if (m) scrollToPage(Math.floor(+m.dataset.p / 2));
  });

  updateX01();
  scrollToActive(false);
}

function activePage(st) { return Math.floor(st.active / 2); }

function currentPage() {
  const el = document.getElementById('pages');
  return el ? Math.round(el.scrollLeft / Math.max(1, el.clientWidth)) : 0;
}

function scrollToPage(pg, smooth = true) {
  const el = document.getElementById('pages');
  if (!el) return;
  el.scrollTo({ left: pg * el.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
  markPage(pg);
}

function scrollToActive(smooth = true) {
  scrollToPage(activePage(compute(game)), smooth);
}

// Übersicht: Spieler der gerade sichtbaren Seite hervorheben
function markPage(pg) {
  document.querySelectorAll('#board .mini').forEach((m) => {
    m.classList.toggle('onpage', Math.floor(+m.dataset.p / 2) === pg);
  });
}

function lastVisitHtml(lv) {
  if (!lv) return 'Zuletzt <b>–</b>';
  if (lv.bust) return `Zuletzt <b class="bad">${lv.v != null ? `${lv.v} ` : ''}Bust</b>`;
  return `Zuletzt <b>${lv.v}</b>`;
}

function updateX01() {
  const { cfg } = game;
  const st = compute(game);
  cfg.players.forEach((_, i) => {
    const card = app.querySelector(`.card[data-p="${i}"]`);
    const f = (k) => card.querySelector(`[data-f="${k}"]`);
    const finishedPlace = st.finished.indexOf(i);
    const isDone = finishedPlace >= 0;
    card.classList.toggle('active', i === st.active && !st.done);
    card.classList.toggle('done', isDone);
    const restEl = f('rest');
    restEl.textContent = isDone ? `${finishedPlace + 1}. Platz` : st.rests[i];
    restEl.classList.toggle('small', isDone);
    f('avg').textContent = `Ø ${st.avg(i).toFixed(1)}`;
    f('last').innerHTML = lastVisitHtml(st.lastVisits[i]);
    if (cfg.legsToWin > 1) f('legs').textContent = st.stats[i].legs;
    f('bar').style.width = `${(st.rests[i] / cfg.start) * 100}%`;
    const co = isDone ? null : checkoutFor(st.rests[i]);
    f('finish').innerHTML = co ? co.map((d) => `<span>${d}</span>`).join('') : '';
    card.classList.toggle('has-finish', !!co);

    const mini = app.querySelector(`#board .mini[data-p="${i}"]`);
    if (mini) {
      mini.querySelector('.mini-rest').textContent = isDone ? `${finishedPlace + 1}.` : st.rests[i];
      mini.classList.toggle('active', i === st.active && !st.done);
      mini.classList.toggle('done', isDone);
    }
  });
  const leginfo = document.getElementById('leginfo');
  if (leginfo) leginfo.innerHTML = `Leg ${st.leg + 1} · <b>${esc(cfg.players[st.starter])}</b> beginnt`;
  updateEntry(st);
  markPage(currentPage());
}

function updateEntry(st = compute(game)) {
  const { cfg } = game;
  const who = document.getElementById('who');
  const val = document.getElementById('val');
  const info = document.getElementById('info');
  const ok = document.getElementById('ok');
  who.innerHTML = `<b>${esc(cfg.players[st.active])}</b>`;
  const raw = x01.input;
  const v = raw === '' ? 0 : +raw;
  val.textContent = raw === '' ? '0' : raw;
  val.classList.toggle('placeholder', raw === '');
  const possible = isPossibleVisit(v);
  val.classList.toggle('invalid', !possible);
  ok.disabled = !possible;
  const rest = st.rests[st.active];
  info.className = 'entry-info';
  if (!possible) info.textContent = 'unmöglich';
  else if (raw === '') info.textContent = `Rest ${rest}`;
  else if (isBust(rest, v)) { info.textContent = 'BUST'; info.classList.add('bust'); }
  else if (v === rest) { info.textContent = 'Check!'; info.classList.add('out'); }
  else info.textContent = `Rest ${rest - v}`;
}

function x01Key(k) {
  if (/^\d$/.test(k)) {
    if (currentPage() !== activePage(compute(game))) scrollToActive();
    if (x01.input === '0') x01.input = '';
    if (x01.input.length < 3) x01.input += k;
    updateEntry();
    return;
  }
  if (k === 'del') {
    if (x01.input) { x01.input = x01.input.slice(0, -1); updateEntry(); return; }
    x01Undo();
    return;
  }
  if (k === 'menu') { openMenu(); return; }
  if ((k === 'bust' || k === 'ok') && Date.now() < x01.lockUntil) return;
  if (k === 'bust') { x01Submit({ t: 'bust' }); return; }
  if (k === 'ok') {
    const v = x01.input === '' ? 0 : +x01.input;
    if (!isPossibleVisit(v)) return;
    x01Submit({ t: 'score', v });
  }
}

function x01Submit(ev) {
  if (!pushEvent(ev)) return;
  x01.lockUntil = Date.now() + TAP_LOCK_MS;
  x01.input = '';
  const st = compute(game);
  const last = st.last;
  const card = app.querySelector(`.card[data-p="${last.p}"]`);
  const name = game.cfg.players[last.p];
  if (last.bust) {
    flash(card, 'bad');
    toast(`BUST · ${name}`, 'bad');
  } else if (last.legWon) {
    flash(card, 'good');
    const score = game.cfg.players.map((_, i) => st.stats[i].legs).join(':');
    toast(st.done ? `${name} gewinnt!` : `Leg an ${name} · ${score}`, 'good');
  } else if (last.checkout) {
    flash(card, 'good');
    toast(`${name} checkt aus · ${st.finished.length}. Platz`, 'good');
  } else if (last.v === 180) {
    toast('180!', 'accent');
  } else if (last.v === 60) {
    easterEgg('59+1');
  }
  updateX01();
  if (st.done) { setTimeout(showResult, 1100); return; }
  setTimeout(() => scrollToActive(), last.bust || last.checkout ? 450 : 150);
}

function x01Undo() {
  if (!game.events.length) { toast('Nichts zum Zurücknehmen'); return; }
  const st = compute(game);
  const last = st.last;
  const name = game.cfg.players[last.p];
  const what = game.events[game.events.length - 1].t === 'bust' ? 'BUST' : last.v;
  dialog({
    title: `${name}: ${what} zurücknehmen?`,
    text: 'Danach ist dieser Spieler wieder dran.',
    actions: [
      { label: 'Zurücknehmen', cls: 'primary', run: () => { popEvent(); updateX01(); scrollToActive(); } },
      { label: 'Abbrechen' },
    ],
  });
}

/* ================================================================== Hunter */

// Treffer der Runde zusammenfassen: aufeinanderfolgende Tipps auf dieselbe Kachel = eine Zeile
function hunterTurnChips(st, P) {
  const groups = [];
  for (const h of st.turn) {
    const g = groups[groups.length - 1];
    if (g && g.t === h.t && g.kind === h.kind) { g.n++; g.hunter ||= h.hunter; g.out ||= h.out; }
    else groups.push({ ...h, n: 1 });
    if (h.bonus) groups.push({ t: h.t, kind: 'bonus' });
  }
  return groups.map((g) => {
    if (g.kind === 'build') return `<span class="hchip good">${g.hunter ? `+${g.n} → Hunter` : `+${g.n} Pkt`}</span>`;
    if (g.kind === 'bonus') return `<span class="hchip gold">${esc(P[g.t])} ${ICON.heart} Zusatzleben</span>`;
    return `<span class="hchip bad">${esc(P[g.t])} ${g.out ? 'raus' : `−${g.n}`}</span>`;
  }).join('');
}

// Herzen einer Kachel; wer das Zusatzleben hat, bekommt hinter den verlorenen Herzen ein goldenes
function hunterHearts(max, lives, hasBonus) {
  const heart = (cls) => ICON.heart.replace('<svg', `<svg class="${cls}"`);
  if (!hasBonus) return `<div class="hearts">${Array.from({ length: max }, (_, k) => heart(k < lives ? '' : 'lost')).join('')}</div>`;
  const all = Array.from({ length: max }, () => heart('lost')).join('') + heart(lives > 0 ? 'bonus' : 'bonus lost');
  return `<div class="hearts${max >= 5 ? ' tight' : ''}">${all}</div>`; // 6 Herzen: etwas kleiner, damit sie in die Kachel passen
}

function renderHunter(flashRow, flashKind) {
  const { cfg } = game;
  const st = compute(game);
  const P = cfg.players;
  const me = st.active;
  const meHunter = st.pts[me] === 3;
  const n = P.length;
  const cols = n <= 3 ? 'one' : (n % 2 ? 'odd' : '');
  const hint = meHunter
    ? 'Treffer bei Gegnern antippen'
    : `Eigene ${cfg.numbers[me]} antippen`;

  app.innerHTML = `<div class="screen hunter">
    <div class="ghead">
      <button class="icon-btn" data-act="menu" aria-label="Menü">${ICON.menu}</button>
      <div class="turn"><b>${esc(P[me])}</b> wirft</div>
      ${meHunter ? '<em class="htag">HUNTER</em>' : ''}
    </div>
    <div class="hlog">${st.turn.length ? hunterTurnChips(st, P) : `<span class="hint">${hint} · Doppel 2×, Triple 3×</span>`}</div>
    <div class="hgrid ${cols}">
      ${P.map((name, i) => {
        const out = st.lives[i] === 0;
        const hunter = st.pts[i] === 3 && !out;
        const locked = !st.targets[i];
        const hasBonus = st.bonus === i;
        const tag = out ? '<em class="htag dim">RAUS</em>' : hunter ? '<em class="htag">HUNTER</em>' : (locked && i !== me ? ICON.lock : '');
        return `<button class="htile ${i === me ? 'active' : ''} ${hunter ? 'hunter' : ''} ${out ? 'out' : ''} ${locked ? 'locked' : ''}" data-t="${i}"
            aria-disabled="${locked}" aria-label="${esc(name)}, Zahl ${cfg.numbers[i]}, ${st.pts[i]} Punkte, ${hasBonus ? (out ? '0 Leben' : 'Zusatzleben') : `${st.lives[i]} Leben`}">
          <div class="htop"><span class="hn">${esc(name)}</span>${tag}</div>
          <div class="hbig num">${cfg.numbers[i]}</div>
          <div class="hfoot">
            <div class="pips">${[0, 1, 2].map((k) => `<i class="${k < st.pts[i] ? 'on' : ''}"></i>`).join('')}</div>
            ${hunterHearts(cfg.lives, st.lives[i], hasBonus)}
          </div>
        </button>`;
      }).join('')}
    </div>
    <div class="gfoot">
      <button class="btn square" data-act="undo" aria-label="Rückgängig">${ICON.undo}</button>
      <button class="btn grow primary" data-act="next">Weiter · ${esc(P[st.next])}</button>
    </div>
  </div>`;

  app.querySelector('[data-act="menu"]').onclick = openMenu;
  app.querySelector('[data-act="undo"]').onclick = hunterUndo;
  app.querySelector('[data-act="next"]').onclick = hunterNext;
  app.querySelector('.hgrid').addEventListener('click', (e) => {
    const b = e.target.closest('.htile');
    if (b) hunterTap(+b.dataset.t);
  });
  if (flashRow != null) flash(app.querySelector(`.htile[data-t="${flashRow}"]`), flashKind);
}

function hunterTap(t) {
  const before = compute(game);
  if (before.done) return;
  const P = game.cfg.players;
  if (!before.targets[t]) {
    const me = before.active;
    if (before.lives[t] === 0) toast(`${P[t]} ist raus`);
    else if (before.turn.length >= MAX_HUNTER_HITS) toast('Mehr als 3 Triple geht nicht');
    else if (t === me) toast('Schon Hunter, die eigene Zahl zählt nicht mehr');
    else toast('Erst Hunter werden, dann angreifen');
    return;
  }
  if (!pushEvent({ t: 'hit', target: t })) return;
  const st = compute(game);
  const L = st.last;
  if (L.kind === 'attack' && L.out) toast(`${P[t]} ist raus!`, 'bad');
  else if (L.bonus) toast(`Zusatzleben für ${P[t]}!`, 'gold');
  else if (L.kind === 'build' && L.hunter) toast(`${P[t]} ist Hunter!`, 'good');
  renderHunter(t, L.bonus ? 'gold' : L.kind === 'attack' ? 'bad' : 'good');
  if (st.done) {
    toast(`${P[st.standings[0]]} gewinnt!`, 'good');
    setTimeout(showResult, 1200);
  }
}

let hunterLockUntil = 0;
function hunterNext() {
  if (Date.now() < hunterLockUntil) return;
  if (!pushEvent({ t: 'next' })) return;
  hunterLockUntil = Date.now() + TAP_LOCK_MS;
  renderHunter();
}

function hunterUndo() {
  if (!game.events.length) { toast('Nichts zum Zurücknehmen'); return; }
  const ev = popEvent();
  renderHunter();
  if (ev.t === 'next') toast(`Zurück zu ${game.cfg.players[compute(game).active]}`);
}

/* ================================================================= Cricket */

function renderCricket() {
  const { cfg } = game;
  const st = compute(game);
  const lead = st.points[0] === st.points[1] ? -1 : st.points[0] > st.points[1] ? 0 : 1;
  const cell = (p, r) => {
    const m = st.marks[p][r];
    const state = r < st.row ? 'done' : r === st.row ? 'current' : 'locked';
    return `<button class="ccell ${m === 0 ? 'empty' : ''} ${m >= 3 ? 'closed' : ''}" data-p="${p}" ${state !== 'current' ? 'disabled' : ''} aria-label="${esc(cfg.players[p])} ${CRICKET_ROWS[r] === 25 ? 'Bull' : CRICKET_ROWS[r]}">${MARK[Math.min(m, 3)]}</button>`;
  };
  app.innerHTML = `<div class="screen cricket">
    <div class="chead">
      ${[0, 1].map((p) => `<div class="cplayer ${lead === p ? 'lead' : ''}" style="grid-column:${p === 0 ? 1 : 3}">
        <div class="cname">${esc(cfg.players[p])}</div>
        <div class="cscore num" data-score="${p}">${st.points[p]}</div>
      </div>`).join('')}
      <button class="icon-btn cmenu" data-act="menu" aria-label="Menü" style="grid-column:2;grid-row:1">${ICON.menu}</button>
    </div>
    <div class="cgrid">
      ${CRICKET_ROWS.map((num, r) => `<div class="crow ${r < st.row ? 'done' : r === st.row ? 'current' : 'locked'}">
        ${cell(0, r)}<div class="cnum num">${num === 25 ? 'B' : num}</div>${cell(1, r)}
      </div>`).join('')}
    </div>
    <div class="gfoot">
      <button class="btn grow" data-act="undo">${ICON.undo} Rückgängig</button>
    </div>
  </div>`;

  app.querySelector('[data-act="menu"]').onclick = openMenu;
  app.querySelector('[data-act="undo"]').onclick = () => {
    if (!game.events.length) { toast('Nichts zum Zurücknehmen'); return; }
    popEvent();
    renderCricket();
  };
  app.querySelector('.cgrid').addEventListener('click', (e) => {
    const b = e.target.closest('.ccell');
    if (!b || b.disabled) return;
    if (!pushEvent({ p: +b.dataset.p })) return;
    const after = compute(game);
    renderCricket();
    if (after.last?.kind === 'points') {
      const s = app.querySelector(`[data-score="${after.last.p}"]`);
      s?.animate([{ color: 'var(--accent)', transform: 'scale(1.08)' }, { color: 'var(--text)', transform: 'scale(1)' }], { duration: 450 });
    }
    if (after.row > st.row) toast(`Weiter mit ${CRICKET_ROWS[after.row] === 25 ? 'Bull' : CRICKET_ROWS[after.row]}`, 'accent');
    if (after.done) {
      toast(`${cfg.players[after.winner]} gewinnt!`, 'good');
      setTimeout(showResult, 1100);
    }
  });
}

/* ================================================================ Bob's 27 */

const bobsLabel = (t) => (t === 25 ? 'Bull' : `D${t}`);
const signed = (v) => (v < 0 ? `−${-v}` : `+${v}`);
const fmtScore = (v) => (v < 0 ? `−${-v}` : String(v));
const hasOwn = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);

// Bestwerte gibt es nur für gespeicherte Namen (nicht für Gäste). Der Stand vor dem Spiel
// steht in cfg.best, damit Rückgängig am Ende den Rekord wieder richtig setzt.
function bobsCfg(players) {
  const rec = store.get(LS.records, {}).bobs27 || {};
  const known = new Set(savedNames().map((n) => n.toLowerCase()));
  const best = {};
  for (const n of players) if (known.has(n.toLowerCase())) best[n] = rec[n.toLowerCase()] ?? null;
  return { type: 'bobs27', players, best };
}

function bobsRecord(cfg, st, i) {
  const n = cfg.players[i];
  if (!hasOwn(cfg.best, n)) return null;
  const prev = cfg.best[n];
  return { prev, first: prev == null, isNew: prev != null && st.score[i] > prev, best: prev == null ? st.score[i] : Math.max(prev, st.score[i]) };
}

function saveBobsRecords(cfg, st) {
  const all = store.get(LS.records, {});
  const rec = all.bobs27 || {};
  cfg.players.forEach((n, i) => {
    const r = bobsRecord(cfg, st, i);
    if (r) rec[n.toLowerCase()] = r.best;
  });
  all.bobs27 = rec;
  store.set(LS.records, all);
}

// 21 Doppel als Raster 7 × 3: grün = getroffen (Punkte = wie oft), rot = keiner, umrandet = aktuelles Ziel
function bobsGridHtml(hits, current) {
  return `<div class="bgrid">${BOBS_TARGETS.map((t, r) => {
    const k = hits[r];
    let cls = 'todo', inner = '';
    if (k != null) {
      cls = k ? 'hit' : 'miss';
      inner = k
        ? `<span class="bdots">${[0, 1, 2].map((d) => `<i class="${d < k ? 'on' : ''}"></i>`).join('')}</span>`
        : `<span class="bminus num">${signed(-bobsMiss(t))}</span>`;
    } else if (r === current) cls = 'cur';
    return `<div class="bcell ${cls}" data-r="${r}"><span class="blabel">${bobsLabel(t)}</span>${inner}</div>`;
  }).join('')}</div>`;
}

let bobsLockUntil = 0;

function renderBobs27() {
  const { cfg } = game;
  const st = compute(game);
  const P = cfg.players;
  const multi = P.length > 1;
  const me = st.active;
  const v = bobsValue(st.target);

  const board = multi ? `<div class="board bboard">${P.map((name, i) => `<div class="mini ${i === me ? 'active' : ''} ${st.outAt[i] != null ? 'out' : ''}" data-p="${i}">
      <span class="mini-name">${esc(name)}</span><span class="mini-rest num">${fmtScore(st.score[i])}</span>
    </div>`).join('')}</div>` : '';

  app.innerHTML = `<div class="screen bobs">
    <div class="ghead">
      <button class="icon-btn" data-act="menu" aria-label="Menü">${ICON.menu}</button>
      <div class="turn">${multi ? `<b>${esc(P[me])}</b> wirft` : "Bob's 27"}</div>
      <span class="bround num">${st.round + 1}/${BOBS_TARGETS.length}</span>
    </div>
    ${board}
    <div class="bmain">
      <div class="bscore num" id="bscore">${fmtScore(st.score[me])}</div>
      <div class="btarget">Ziel <b>${bobsLabel(st.target)}</b> · ${v} pro Treffer</div>
    </div>
    ${bobsGridHtml(st.hits[me], st.round)}
    <div class="bask">Wie viele Darts im Doppel?</div>
    <div class="gfoot bfoot">
      <button class="btn square" data-act="undo" aria-label="Rückgängig">${ICON.undo}</button>
      ${[0, 1, 2, 3].map((k) => `<button class="btn bhit ${k ? '' : 'zero'}" data-h="${k}" aria-label="${k} Treffer">
        <span class="bn num">${k}</span><span class="bd num">${signed(k ? k * v : -bobsMiss(st.target))}</span>
      </button>`).join('')}
    </div>
  </div>`;

  app.querySelector('[data-act="menu"]').onclick = openMenu;
  app.querySelector('[data-act="undo"]').onclick = bobsUndo;
  app.querySelectorAll('.bhit').forEach((b) => b.addEventListener('click', () => bobsEnter(+b.dataset.h)));
}

function bobsEnter(k) {
  if (Date.now() < bobsLockUntil) return;
  const before = compute(game);
  if (!pushEvent({ h: k })) return;
  bobsLockUntil = Date.now() + TAP_LOCK_MS;
  const st = compute(game);
  const L = st.last;
  const P = game.cfg.players;
  const multi = P.length > 1;
  if (st.done) bobsShowFinal(st); else renderBobs27();

  // Rückmeldung: allein blitzt das Feld und die Punktzahl, sonst der Spieler in der Übersicht
  const good = L.k > 0;
  if (multi) {
    flash(app.querySelector(`.bboard .mini[data-p="${L.p}"]`), good ? 'good' : 'bad');
  } else {
    flash(app.querySelector(`.bcell[data-r="${L.round}"]`), good ? 'good' : 'bad');
    app.querySelector('#bscore')?.animate(
      [{ color: good ? 'var(--green)' : 'var(--red)', transform: 'scale(1.06)' }, { color: 'var(--text)', transform: 'scale(1)' }],
      { duration: 500 },
    );
  }

  if (st.done) {
    if (!multi) toast(L.out ? `Unter 0 · Spiel vorbei` : `Geschafft! ${st.score[0]} Punkte`, L.out ? 'bad' : 'good');
    else toast(`${P[st.standings[0]]} gewinnt!`, 'good');
    setTimeout(showResult, 1200);
    return;
  }
  if (L.out) toast(`${P[L.p]} ist raus!`, 'bad');
  else if (multi && st.round > before.round) toast(`Weiter mit ${bobsLabel(st.target)}`, 'accent');
}

// Spiel vorbei: es gibt kein Ziel mehr, also nur noch Punkte und Raster aktualisieren und sperren
function bobsShowFinal(st) {
  app.querySelectorAll('.bhit, [data-act="undo"]').forEach((b) => { b.disabled = true; });
  const p = st.last.p;
  const mini = app.querySelector(`.bboard .mini[data-p="${p}"]`);
  if (mini) {
    mini.querySelector('.mini-rest').textContent = fmtScore(st.score[p]);
    mini.classList.toggle('out', st.last.out);
    mini.classList.remove('active');
  }
  if (game.cfg.players.length === 1) {
    app.querySelector('#bscore').textContent = fmtScore(st.score[0]);
    app.querySelector('.bgrid').outerHTML = bobsGridHtml(st.hits[0], -1);
  }
}

function bobsUndo() {
  if (!game.events.length) { toast('Nichts zum Zurücknehmen'); return; }
  popEvent();
  const st = compute(game);
  renderBobs27();
  const P = game.cfg.players;
  toast(P.length > 1 ? `Zurück zu ${P[st.active]} · ${bobsLabel(st.target)}` : `Zurück zu ${bobsLabel(st.target)}`);
}

/* ================================================================ Ergebnis */

function showResult() {
  keepAwake(false);
  const { cfg } = game;
  const st = compute(game);
  const P = cfg.players;
  const winner = P[st.standings[0]];
  const kind = kindOf(cfg);

  let body = '';
  let head = `<div class="winner">${ICON.trophy}<h1>${esc(winner)} gewinnt!</h1><p>${esc(GAMES[kind].title)}${cfg.type === 'x01' && cfg.legsToWin > 1 ? ` · First to ${cfg.legsToWin}` : ''}</p></div>`;
  let againLabel = 'Revanche';
  if (cfg.type === 'x01') {
    // Rangliste und Statistik in einer Tabelle, damit auch 6 Spieler ohne Scrollen passen
    const sub = (i) => {
      if (cfg.legsToWin > 1) return `${st.stats[i].legs} ${st.stats[i].legs === 1 ? 'Leg' : 'Legs'}`;
      return st.finished.includes(i) ? '' : `Rest ${st.rests[i]}`;
    };
    body = `<table class="stats num">
      <tr><th></th><th>Spieler</th><th>Ø</th><th>Max</th><th>100+</th><th>140+</th><th>180</th></tr>
      ${st.standings.map((i, k) => {
        const s = st.stats[i];
        const sb = sub(i);
        return `<tr class="${k === 0 ? 'first' : ''}">
          <td><span class="place">${k + 1}</span></td>
          <td class="who"><div class="rname">${esc(P[i])}</div>${sb ? `<small>${esc(sb)}</small>` : ''}</td>
          <td>${st.avg(i).toFixed(1)}</td><td>${s.high}</td><td>${s.c100}</td><td>${s.c140}</td><td>${s.c180}</td>
        </tr>`;
      }).join('')}
    </table>`;
  } else if (cfg.type === 'bobs27') {
    saveBobsRecords(cfg, st);
    const reach = (i) => (st.outAt[i] == null ? 'Bull geschafft' : `Raus bei ${bobsLabel(BOBS_TARGETS[st.outAt[i]])}`);
    const pct = (i) => `${Math.round(st.stats[i].rate * 100)} %`;
    if (P.length === 1) {
      const s = st.stats[0];
      const rec = bobsRecord(cfg, st, 0);
      head = `<div class="winner bwin">${ICON.double}<h1>${fmtScore(st.score[0])} Punkte</h1><p>Bob's 27 · ${reach(0)}</p></div>`;
      const tiles = [
        `<div class="bstat"><b class="num">${pct(0)}</b><span>Quote</span><small>${s.hits} von ${s.darts} Darts</small></div>`,
        `<div class="bstat"><b class="num">${s.doubles}/${st.hits[0].length}</b><span>Doppel</span><small>getroffen</small></div>`,
      ];
      if (rec) {
        tiles.push(rec.isNew
          ? `<div class="bstat gold"><b class="num">${fmtScore(st.score[0])}</b><span>Neuer Rekord!</span><small>vorher ${fmtScore(rec.prev)}</small></div>`
          : `<div class="bstat"><b class="num">${fmtScore(rec.best)}</b><span>Rekord</span><small>${rec.first ? 'erstes Spiel' : 'dein Bestwert'}</small></div>`);
      }
      body = `${bobsGridHtml(st.hits[0], -1)}<div class="bstats">${tiles.join('')}</div>`;
      againLabel = 'Nochmal';
    } else {
      body = `<table class="stats num">
        <tr><th></th><th>Spieler</th><th>Punkte</th><th>Quote</th></tr>
        ${st.standings.map((i, k) => {
          const rec = bobsRecord(cfg, st, i);
          return `<tr class="${k === 0 ? 'first' : ''}">
            <td><span class="place">${k + 1}</span></td>
            <td class="who"><div class="rname">${esc(P[i])}</div><small>${reach(i)}${rec?.isNew ? ' · <em class="brec">Neuer Rekord!</em>' : ''}</small></td>
            <td>${fmtScore(st.score[i])}</td><td>${pct(i)}</td>
          </tr>`;
        }).join('')}
      </table>`;
    }
  } else if (P.length > 1) {
    const meta = (i) => {
      if (cfg.type === 'cricket') return `${st.points[i]} Punkte`;
      return st.lives[i] > 0 ? `${st.lives[i]} ♥ übrig` : 'raus';
    };
    body = `<ol class="ranking">${st.standings.map((i, k) => `<li>
      <span class="place num">${k + 1}</span><span class="rname">${esc(P[i])}</span><span class="rmeta num">${esc(meta(i))}</span>
    </li>`).join('')}</ol>`;
  }

  app.innerHTML = `<div class="screen result">
    <div class="result-body">
      ${head}
      ${body}
    </div>
    <div class="result-foot">
      <div class="row">
        <button class="btn" data-act="new">Neues Spiel</button>
        <button class="btn primary" data-act="again">${againLabel}</button>
      </div>
      <button class="btn ghost" data-act="undo">Letzte Eingabe zurücknehmen</button>
    </div>
  </div>`;

  app.querySelector('[data-act="again"]').onclick = () => {
    // Wer schlechter war, beginnt: Reihenfolge = Rangliste von hinten
    const order = rematchPlayers(game);
    if (cfg.type === 'hunter') { clearGame(); showAssign(order, cfg.lives); return; }
    if (cfg.type === 'bobs27') { startGame(bobsCfg(order)); return; }
    startGame({ ...cfg, players: order });
  };
  app.querySelector('[data-act="new"]').onclick = () => { clearGame(); showHome(); };
  app.querySelector('[data-act="undo"]').onclick = () => { popEvent(); showGame(); };
}

/* =================================================================== Start */

function boot() {
  migrate();
  seedNames();
  const saved = store.get(LS.game, null);
  showHome();
  if (saved && saved.cfg && Array.isArray(saved.events)) {
    let st;
    try { st = compute(saved); } catch { st = null; }
    // Hunter-Spiele aus der alten Version (Eingabe pro Dart) passen nicht mehr zur neuen Logik
    const oldHunter = saved.cfg.type === 'hunter' && saved.events.some((e) => e.t === 'miss' || 'mult' in e);
    if (!st || st.done || oldHunter) { store.del(LS.game); return; }
    const kind = kindOf(saved.cfg);
    dialog({
      title: 'Laufendes Spiel fortsetzen?',
      text: `${GAMES[kind].title} · ${saved.cfg.players.join(', ')}`,
      actions: [
        { label: 'Fortsetzen', cls: 'primary', run: () => { game = saved; showGame(); } },
        { label: 'Neues Spiel', run: () => store.del(LS.game) },
      ],
    });
  }
}

boot();

// Offline-Cache nur in der echten Installation, nicht beim lokalen Entwickeln
const isLocal = ['localhost', '127.0.0.1', ''].includes(location.hostname);
if ('serviceWorker' in navigator && !isLocal) {
  // Übernimmt eine neue Version, wird neu geladen: sofort auf Start- und Einstellungsseite,
  // mitten im Spiel erst beim nächsten Startbildschirm (der Spielstand bleibt so oder so erhalten).
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    if (game) { updatePending = true; return; }
    reloading = true;
    location.reload();
  });
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      // iOS lädt eine Home-Bildschirm-App beim Zurückkehren oft nicht neu: dann selbst nach Updates schauen
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    } catch { /* offline oder nicht unterstützt */ }
  });
}
