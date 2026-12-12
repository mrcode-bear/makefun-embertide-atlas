// Embertide Atlas — a complete roguelike deckbuilder in the browser.
// Chart eight drowned districts, build a deck from what the tide gives you,
// read every enemy's intent, and take the atlas back from the Drowned Queen.
//
//   Mouse: click a card, then click its target.  Keyboard: 1-9 select/play,
//   ←/→ aim, Enter confirm, Space end turn, D view deck, M mute, Esc close.

import { CARDS, STARTER_DECK, REWARD_POOL, ENEMIES, RELICS, EVENTS } from './data.js';
import { cardArt, foeArt, heroArt } from './art.js';
import { sfx, startAmbience, setMuted, isMuted } from './audio.js';

const $screen = document.getElementById('screen');
const $hud = document.getElementById('hud');
const $toast = document.getElementById('toast');
const $modal = document.getElementById('modal');
const params = new URLSearchParams(location.search);

// ---------- seeded randomness: a run is a place, and places repeat ----------
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rng = mulberry32(1);
const rand = (n) => Math.floor(rng() * n);
const pick = (arr) => arr[rand(arr.length)];
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- run state ----------
const S = {
  screen: 'title',
  seed: 1,
  hp: 80, maxHp: 80, gold: 60,
  deck: [], relics: [],
  map: [], floor: -1, node: null, visited: new Set(),
  combat: null, reward: null, shop: null, event: null,
  stats: { kills: 0, played: 0, turns: 0, goldEarned: 0, floors: 0 },
  log: '',
};
let uid = 1;
const newCard = (id) => ({ uid: uid++, id, up: false });
const hasRelic = (id) => S.relics.some((r) => r.id === id);

function toast(msg) {
  $toast.textContent = msg;
  $toast.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $toast.classList.remove('show'), 2400);
}

// A card instance resolved against its definition; upgrades add weight.
function view(inst) {
  const def = CARDS[inst.id];
  const fx = { ...def.fx };
  if (inst.up) {
    if (fx.dmg) fx.dmg += 3;
    if (fx.block) fx.block += 3;
    if (fx.heal) fx.heal += 3;
    if (fx.poison) fx.poison += 3;
  }
  return { ...def, fx, inst, name: def.name + (inst.up ? '+' : '') };
}
const needsTarget = (v) =>
  !v.all && Boolean(v.fx.dmg || v.fx.poison || v.fx.weak || v.fx.vuln || v.fx.frail);

function cardHTML(inst, opts = {}) {
  const v = view(inst);
  const classes = ['card', v.type];
  if (v.rarity === 'rare') classes.push('rare');
  if (opts.mini) classes.push('mini');
  if (opts.unaffordable) classes.push('unaffordable');
  if (opts.selected) classes.push('selected');
  const tilt = opts.tilt ? `style="transform:rotate(${opts.tilt}deg) translateY(${Math.abs(opts.tilt) * 2.2}px)"` : '';
  return `<button class="${classes.join(' ')}" ${tilt}
      data-action="${opts.action || 'card'}" data-uid="${inst.uid}"
      ${opts.index !== undefined ? `data-index="${opts.index}"` : ''}
      aria-label="${v.name}, cost ${v.cost}. ${v.text.replace(/<[^>]+>/g, '')}">
    <span class="cost">${v.cost}</span>
    <span class="cname">${v.name}</span>
    <span class="ctype">${v.rarity === 'starter' ? '' : v.rarity + ' · '}${v.type}</span>
    <span class="cart">${cardArt(v.art)}</span>
    <span class="ctext">${v.text}${inst.up ? ' <b>(Upgraded)</b>' : ''}</span>
    ${opts.index !== undefined ? `<span class="ckey">${opts.index + 1}</span>` : ''}
  </button>`;
}

// ---------- HUD ----------
function renderHUD() {
  const pct = Math.max(0, Math.round((S.hp / S.maxHp) * 100));
  const where = S.floor < 0 ? 'The shore' : `District ${S.floor + 1} of 8`;
  $hud.innerHTML = `
    <span class="brand">✦ Embertide Atlas</span>
    <span class="stat">❤️ <span class="hpbar"><i style="width:${pct}%"></i></span>
      <b>${Math.max(0, S.hp)}/${S.maxHp}</b></span>
    <span class="stat">🪙 <b>${S.gold}</b></span>
    <span class="stat">🗺️ ${where}</span>
    <span class="stat">${S.relics.map((r) => `<span title="${r.name}: ${r.text}">${r.icon}</span>`).join(' ')}</span>
    <span class="spacer"></span>
    <button class="iconbtn" data-action="deck">▦ Deck (${S.deck.length})</button>
    <button class="iconbtn" data-action="help">? Help</button>
    <button class="iconbtn" data-action="mute">${isMuted() ? '🔇' : '🔊'}</button>`;
}

// ---------- the map of drowned districts ----------
const NODE_ICON = { battle: '⚔️', elite: '💀', rest: '🔥', shop: '🛒', event: '✨', boss: '👑' };
const NODE_LABEL = { battle: 'Battle', elite: 'Elite', rest: 'Rest', shop: 'Shop', event: 'Event', boss: 'Queen' };

function buildMap() {
  const plan = [
    ['battle', 'battle'],
    ['battle', 'event', 'battle'],
    ['elite', 'battle', 'shop'],
    ['rest', 'battle', 'event'],
    ['battle', 'elite', 'battle'],
    ['shop', 'rest'],
    ['rest', 'battle'],
    ['boss'],
  ];
  S.map = plan.map((types, floor) =>
    shuffle(types).map((type, i) => ({
      id: `${floor}-${i}`, floor, type,
      x: 6.5 + floor * 11.9,
      y: types.length === 1 ? 50 : 16 + (68 / (types.length - 1)) * i + (rng() * 6 - 3),
      next: [],
    })),
  );
  for (let f = 0; f < S.map.length - 1; f++) {
    for (const node of S.map[f]) {
      const sorted = [...S.map[f + 1]].sort(
        (a, b) => Math.abs(a.y - node.y) - Math.abs(b.y - node.y),
      );
      node.next = sorted.slice(0, node.floor % 2 ? 2 : 1).map((n) => n.id);
      if (!node.next.length) node.next = [sorted[0].id];
    }
    // Every room must be reachable from somewhere.
    for (const target of S.map[f + 1]) {
      if (!S.map[f].some((n) => n.next.includes(target.id))) {
        const nearest = [...S.map[f]].sort(
          (a, b) => Math.abs(a.y - target.y) - Math.abs(b.y - target.y),
        )[0];
        nearest.next.push(target.id);
      }
    }
  }
}
const nodeById = (id) => S.map.flat().find((n) => n.id === id);
function availableNodes() {
  if (S.floor < 0) return S.map[0].map((n) => n.id);
  const cur = nodeById(S.node);
  return cur ? cur.next : [];
}

function renderMap() {
  S.screen = 'map';
  renderHUD();
  const avail = new Set(availableNodes());
  const links = [];
  for (const floor of S.map) {
    for (const node of floor) {
      for (const nextId of node.next) {
        const t = nodeById(nextId);
        const lit = S.visited.has(node.id) && (S.visited.has(t.id) || avail.has(t.id));
        links.push(`<line x1="${node.x}%" y1="${node.y}%" x2="${t.x}%" y2="${t.y}%"
          stroke="${lit ? '#ffcf7a' : '#3d7c86'}" stroke-width="${lit ? 3 : 2}"
          stroke-dasharray="7 6" opacity="${lit ? 0.95 : 0.55}"/>`);
      }
    }
  }
  const nodes = S.map.flat().map((n) => {
    const cls = ['node'];
    if (n.type === 'boss') cls.push('boss');
    if (S.visited.has(n.id)) cls.push('done');
    if (n.id === S.node) cls.push('current');
    else if (avail.has(n.id)) cls.push('avail');
    else cls.push('locked');
    return `<button class="${cls.join(' ')}" style="left:${n.x}%;top:${n.y}%"
      data-action="node" data-id="${n.id}" ${avail.has(n.id) ? '' : 'disabled'}
      aria-label="${NODE_LABEL[n.type]} in district ${n.floor + 1}">
      ${NODE_ICON[n.type]}<small>${NODE_LABEL[n.type]}</small></button>`;
  }).join('');
  $screen.innerHTML = `
    <div class="map-wrap">
      <div class="map-head"><h2>The Drowned Districts</h2>
        <p>${S.floor < 0
          ? 'Choose where your atlas begins. Every road ends at the Queen.'
          : 'The tide is rising. Choose the next room — ⚔️ battle · 💀 elite (relic) · 🔥 rest · 🛒 shop · ✨ event'}</p></div>
      <div class="map-board">
        <svg class="links" aria-hidden="true">${links.join('')}</svg>${nodes}
      </div>
      <div class="map-legend"><span>Deck: ${S.deck.length} cards</span>
        <span>Relics: ${S.relics.length ? S.relics.map((r) => r.icon + ' ' + r.name).join(' · ') : 'none yet'}</span>
        <span>Seed ${S.seed}</span></div>
    </div>`;
}

// ---------- title ----------
function renderTitle() {
  S.screen = 'title';
  renderHUD();
  const showcase = ['leviathanPage', 'drownedBell', 'atlasHeart'].map((id, i) =>
    cardHTML(newCard(id), { mini: true, tilt: (i - 1) * 5, action: 'noop' }),
  ).join('');
  const best = Number(localStorage.getItem('embertide-best') || 0);
  $screen.innerHTML = `
    <div class="title-wrap">
      <div class="title-kicker">A roguelike deckbuilder</div>
      <h1 class="game-title">Ember<em>tide</em> Atlas</h1>
      <p class="title-sub">The city drowned with its atlas open. You are the cartographer
        sent to finish the map — one card, one room, one rising tide at a time.
        Read every enemy's intent, build a deck worth drowning for, and take
        the last page back from <b>the Drowned Queen</b>.</p>
      <div class="title-cards">${showcase}</div>
      <div class="title-actions">
        <button class="btn" data-action="start">⛵ Begin the run</button>
        <button class="btn ghost" data-action="help">How to play</button>
      </div>
      <p class="title-note">8 districts · ${Object.keys(CARDS).length} cards · relics, shops, shrines
        ${best ? `· best score ${best}` : ''} · keyboard + mouse · works offline</p>
    </div>`;
}

function newRun(seed) {
  S.seed = seed;
  rng = mulberry32(seed);
  uid = 1;
  S.hp = 80; S.maxHp = 80; S.gold = 60;
  S.deck = STARTER_DECK.map(newCard);
  S.relics = [];
  S.floor = -1; S.node = null; S.visited = new Set();
  S.combat = null; S.reward = null;
  S.stats = { kills: 0, played: 0, turns: 0, goldEarned: 0, floors: 0 };
  buildMap();
}

// ---------- combat ----------
function makeEnemy(key, floor) {
  const def = ENEMIES[key];
  const hp = def.hp[0] + rand(def.hp[1] - def.hp[0] + 1) + floor;
  return {
    key, name: def.name, art: def.art, hue: def.hue, elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0, strength: 0, weak: 0, frail: 0, poison: 0, vuln: 0,
    intentIdx: rand(def.intents.length), intents: def.intents,
    intents2: def.intents2 || null, phase2: false, hitFlash: 0,
  };
}
const intentOf = (e) => e.intents[e.intentIdx % e.intents.length];

function encounterFor(node) {
  const f = node.floor;
  if (node.type === 'boss') return ['drownedQueen'];
  if (node.type === 'elite') return [pick(['reefKnight']), pick(['glassEel', 'tideCultist'])];
  const pool = ['glassEel', 'barnacleBrute', 'bellWraith', 'tideCultist', 'inkSquid'];
  if (f === 0) return [pick(['glassEel', 'tideCultist'])];
  if (f <= 2) return shuffle(pool).slice(0, 2);
  return shuffle(pool).slice(0, rng() < 0.45 ? 3 : 2);
}

function startCombat(node) {
  const enemies = encounterFor(node).map((k) => makeEnemy(k, node.floor));
  S.combat = {
    node, enemies,
    drawPile: shuffle(S.deck), hand: [], discard: [], exhausted: [],
    energy: 3, maxEnergy: 3, block: hasRelic('emberLantern') ? 6 : 0,
    strength: 0, weak: 0, frail: 0, turn: 0, tide: hasRelic('tidePearl') ? 1 : 0,
    selected: -1, target: 0, busy: false, over: false,
  };
  S.log = node.type === 'boss'
    ? 'The Drowned Queen rises, atlas in hand. "Cartographer. You are late."'
    : `${enemies.map((e) => e.name).join(' and ')} ${enemies.length > 1 ? 'bar' : 'bars'} the flooded street.`;
  beginTurn(true);
  renderCombat();
}

function drawCards(n) {
  const c = S.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = shuffle(c.discard);
      c.discard = [];
      toast('Discard shuffled back into your deck');
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
  sfx.draw();
}

// The Rising Tide: +1 each turn, and at 3 the water surges — 5 damage to
// every foe and draw 1 — then falls back to 0. Tide cards hurry it along.
function raiseTide(n) {
  const c = S.combat;
  c.tide += n;
  if (c.tide < 3) return false;
  c.tide = 0;
  for (const e of aliveEnemies()) damageEnemy(e, 5);
  drawCards(1);
  sfx.hit();
  burst(0.5, 0.55, '#4fb3a9');
  S.log = '🌊 The tide surges — 5 damage to every foe, and the water hands you a card.';
  return true;
}

function beginTurn(first = false) {
  const c = S.combat;
  c.turn += 1;
  S.stats.turns += 1;
  if (!first) c.block = 0;
  if (!first) raiseTide(1);
  c.energy = c.maxEnergy + (first && hasRelic('stormPearl') ? 1 : 0);
  c.selected = -1;
  drawCards(5 + (first && hasRelic('brassCompass') ? 1 : 0));
}

function intentText(e) {
  const it = intentOf(e);
  if (it.kind === 'attack') {
    let dmg = it.dmg + e.strength;
    if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
    return `⚔️ ${dmg}${it.hits ? ` ×${it.hits}` : ''}`;
  }
  if (it.kind === 'block') return `🛡️ ${it.label}`;
  if (it.kind === 'buff') return `⬆️ ${it.label}`;
  if (it.kind === 'poison') return `☠️ ${it.label} ${it.amt}`;
  return `🌀 ${it.label}`;
}

function badges(e) {
  const out = [`<span class="badge intent" title="What it will do next">${intentText(e)}</span>`];
  if (e.block > 0) out.push(`<span class="badge block">🛡️ ${e.block}</span>`);
  if (e.strength) out.push(`<span class="badge buff">💪 +${e.strength}</span>`);
  if (e.poison) out.push(`<span class="badge debuff">☠️ ${e.poison}</span>`);
  if (e.weak) out.push(`<span class="badge debuff">Weak ${e.weak}</span>`);
  if (e.vuln) out.push(`<span class="badge debuff">Vuln ${e.vuln}</span>`);
  if (e.frail) out.push(`<span class="badge debuff">Frail ${e.frail}</span>`);
  if (e.phase2) out.push('<span class="badge debuff">👑 Second tide</span>');
  return out.join('');
}

function floatNum(anchorEl, text, good = false) {
  if (!anchorEl) return;
  const el = document.createElement('div');
  el.className = 'floatnum' + (good ? ' good' : '');
  el.textContent = text;
  anchorEl.appendChild(el);
  setTimeout(() => el.remove(), 1050);
}

function renderCombat() {
  S.screen = 'combat';
  renderHUD();
  const c = S.combat;
  const sel = c.selected >= 0 ? view(c.hand[c.selected]) : null;
  const aiming = sel && needsTarget(sel);
  const enemies = c.enemies.map((e, i) => `
    <button class="fighter enemy ${e.hp <= 0 ? 'dead' : ''} ${aiming && e.hp > 0 ? 'targetable' : ''} ${e.hitFlash ? 'hit' : ''}"
      data-action="enemy" data-index="${i}" aria-label="${e.name}, ${e.hp} of ${e.maxHp} HP, intent ${intentText(e)}">
      <div class="badges">${badges(e)}</div>
      <div class="art">${foeArt(e.art, e.hue)}</div>
      <div class="fname">${e.name}</div>
      <div class="fhp"><div class="hpbar"><i style="width:${Math.max(0, (e.hp / e.maxHp) * 100)}%"></i></div>
      <span>${Math.max(0, e.hp)} / ${e.maxHp} HP</span></div>
    </button>`).join('');
  const hand = c.hand.map((inst, i) => {
    const v = view(inst);
    const tilt = c.hand.length > 1 ? (i - (c.hand.length - 1) / 2) * 3.2 : 0;
    return cardHTML(inst, {
      index: i, tilt, selected: i === c.selected,
      unaffordable: v.cost > c.energy,
    });
  }).join('');
  const pBadges = [
    `<span class="badge tide" title="Rising Tide: at 3 it surges for 5 damage to all foes and you draw 1">🌊 Tide ${c.tide}/3</span>`,
    c.block > 0 ? `<span class="badge block">🛡️ ${c.block} Block</span>` : '',
    c.strength ? `<span class="badge buff">💪 +${c.strength} Strength</span>` : '',
    c.weak ? `<span class="badge debuff">Weak ${c.weak}</span>` : '',
    c.frail ? `<span class="badge debuff">Frail ${c.frail}</span>` : '',
  ].join('');
  $screen.innerHTML = `
    <div class="combat">
      <div class="arena">
        <div class="fighter" id="hero">
          <div class="badges">${pBadges || '<span class="badge">The Cartographer</span>'}</div>
          <div class="art">${heroArt()}</div>
          <div class="fname">The Cartographer</div>
          <div class="fhp"><div class="hpbar"><i style="width:${Math.max(0, (S.hp / S.maxHp) * 100)}%"></i></div>
          <span>${Math.max(0, S.hp)} / ${S.maxHp} HP</span></div>
        </div>
        <div class="enemies">${enemies}</div>
      </div>
      <div class="combat-log">${S.log}</div>
      <div class="hand-row">
        <div class="energy"><div class="orb">${c.energy}/${c.maxEnergy}</div><small>Energy</small></div>
        <button class="pile" data-action="pile" data-which="draw" aria-label="Draw pile, ${c.drawPile.length} cards">
          <span class="stack">${c.drawPile.length}</span>Draw pile</button>
        <div class="hand">${hand || '<p style="color:var(--muted);padding-bottom:60px">Hand empty — end the turn.</p>'}</div>
        <button class="pile discard" data-action="pile" data-which="discard" aria-label="Discard pile, ${c.discard.length} cards">
          <span class="stack">${c.discard.length}</span>Discard</button>
        <div class="endturn"><button class="btn" data-action="endturn" ${c.busy ? 'disabled' : ''}>
          End turn ⏎</button></div>
      </div>
    </div>`;
}

// ---------- dealing and taking damage ----------
function damageEnemy(e, raw) {
  let dmg = raw;
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const absorbed = Math.min(e.block, dmg);
  e.block -= absorbed;
  dmg -= absorbed;
  e.hp -= dmg;
  e.hitFlash = 1;
  setTimeout(() => { e.hitFlash = 0; }, 380);
  if (e.intents2 && !e.phase2 && e.hp > 0 && e.hp <= e.maxHp / 2) {
    e.phase2 = true;
    e.intents = e.intents2;
    e.intentIdx = 0;
    e.strength += 2;
    S.log = '👑 The Drowned Queen sheds her pearl aegis — the second tide is all teeth (+2 Strength).';
    sfx.power();
  }
  return dmg + absorbed;
}
function damagePlayer(raw) {
  const c = S.combat;
  const absorbed = Math.min(c.block, raw);
  c.block -= absorbed;
  const dmg = raw - absorbed;
  S.hp -= dmg;
  return dmg;
}
const aliveEnemies = () => S.combat.enemies.filter((e) => e.hp > 0);

function playCard(handIdx, targetIdx = null) {
  const c = S.combat;
  if (c.busy || c.over) return;
  const inst = c.hand[handIdx];
  if (!inst) return;
  const v = view(inst);
  if (v.cost > c.energy) { toast(`Not enough energy for ${v.name}`); return; }
  if (needsTarget(v) && targetIdx === null) {
    c.selected = c.selected === handIdx ? -1 : handIdx;
    sfx.click();
    renderCombat();
    if (c.selected >= 0) toast(`${v.name}: choose a target (click, or ←/→ + Enter)`);
    return;
  }
  c.energy -= v.cost;
  c.hand.splice(handIdx, 1);
  c.selected = -1;
  S.stats.played += 1;
  sfx.play();
  const fx = v.fx;
  const targets = v.all ? aliveEnemies()
    : needsTarget(v) ? [c.enemies[targetIdx]].filter((e) => e && e.hp > 0)
    : [];
  let dealt = 0;
  for (const e of targets) {
    if (fx.dmg) {
      for (let h = 0; h < (fx.hits || 1); h++) {
        let dmg = fx.dmg + c.strength;
        if (c.weak > 0) dmg = Math.floor(dmg * 0.75);
        dealt += damageEnemy(e, Math.max(0, dmg));
      }
      sfx.hit();
      burst(0.68, 0.42, '#ff9b3d');
    }
    if (fx.poison) { e.poison += fx.poison; sfx.poison(); }
    if (fx.weak) e.weak += fx.weak;
    if (fx.vuln) e.vuln += fx.vuln;
    if (fx.frail) e.frail += fx.frail;
  }
  if (fx.block) {
    const gain = c.frail > 0 ? Math.floor(fx.block * 0.75) : fx.block;
    c.block += gain;
    sfx.block();
    floatNum(document.getElementById('hero'), `+${gain} 🛡️`, true);
  }
  if (fx.heal) { S.hp = Math.min(S.maxHp, S.hp + fx.heal); sfx.heal(); }
  if (fx.energy) c.energy += fx.energy;
  if (fx.strength) { c.strength += fx.strength; sfx.power(); }
  if (fx.gold) { S.gold += fx.gold; S.stats.goldEarned += fx.gold; sfx.coin(); }
  if (fx.selfDmg) S.hp -= fx.selfDmg;
  if (v.exhaust) c.exhausted.push(inst); else c.discard.push(inst);
  if (fx.draw) drawCards(fx.draw);
  const surged = fx.surge ? raiseTide(3) : fx.tide ? raiseTide(fx.tide) : false;
  if (!surged) {
    S.log = dealt > 0
      ? `${v.name} lands for ${dealt}. ${aliveEnemies().length ? `🌊 Tide ${c.tide}/3.` : ''}`
      : `${v.name}. ${fx.block ? 'The tide breaks against you.' : 'Ink dries. The page turns.'}`;
  }
  checkCombatEnd();
  if (!c.over) renderCombat();
}

function checkCombatEnd() {
  const c = S.combat;
  if (S.hp <= 0) { c.over = true; setTimeout(renderLose, 700); renderCombat(); return true; }
  if (!aliveEnemies().length) {
    c.over = true;
    S.stats.kills += c.enemies.length;
    sfx.win();
    setTimeout(() => winCombat(c.node), 800);
    renderCombat();
    return true;
  }
  return false;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function endTurn() {
  const c = S.combat;
  if (c.busy || c.over) return;
  c.busy = true;
  c.selected = -1;
  c.discard.push(...c.hand);
  c.hand = [];
  renderCombat();
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    await sleep(430);
    if (e.poison > 0) {
      e.hp -= e.poison;
      e.poison -= 1;
      S.log = `☠️ Poison eats at the ${e.name} (${e.hp > 0 ? e.hp + ' HP left' : 'it dissolves'}).`;
      sfx.poison();
      renderCombat();
      if (checkCombatEnd()) return;
      if (e.hp <= 0) continue;
      await sleep(360);
    }
    const it = intentOf(e);
    e.intentIdx += 1;
    if (it.kind === 'attack') {
      let total = 0;
      for (let h = 0; h < (it.hits || 1); h++) {
        let dmg = it.dmg + e.strength;
        if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
        total += damagePlayer(Math.max(0, dmg));
      }
      S.log = total > 0
        ? `${e.name} strikes for ${total}. ${S.hp <= 12 ? 'Your lantern gutters…' : ''}`
        : `${e.name} strikes — your Block holds.`;
      if (total > 0) sfx.hurt(); else sfx.block();
      burst(0.16, 0.45, '#e4574e');
    } else if (it.kind === 'block') {
      const gain = e.frail > 0 ? Math.floor(it.amt * 0.75) : it.amt;
      e.block += gain;
      S.log = `${e.name}: ${it.label} (+${gain} Block).`;
      sfx.block();
    } else if (it.kind === 'buff') {
      e.strength += it.strength;
      S.log = `${e.name}: ${it.label} (+${it.strength} Strength).`;
      sfx.power();
    } else if (it.kind === 'poison') {
      const dmg = damagePlayer(it.amt);
      S.log = `${e.name} spits venom (${dmg} through your guard).`;
      sfx.poison();
    } else {
      if (it.weak) c.weak += it.weak;
      if (it.frail) c.frail += it.frail;
      S.log = `${e.name}: ${it.label}. Your ink runs thin.`;
      sfx.poison();
    }
    // Statuses tick down at the end of their owner's turn.
    if (e.weak > 0) e.weak -= 1;
    if (e.vuln > 0) e.vuln -= 1;
    if (e.frail > 0) e.frail -= 1;
    renderCombat();
    if (checkCombatEnd()) return;
  }
  if (c.weak > 0) c.weak -= 1;
  if (c.frail > 0) c.frail -= 1;
  c.busy = false;
  const tideBefore = c.tide;
  beginTurn();
  if (checkCombatEnd()) return; // the surge may have finished the fight
  if (c.tide > tideBefore || tideBefore === 0) {
    S.log = `Turn ${c.turn}. 🌊 Tide ${c.tide}/3 — the water is at your ankles. Draw, cartographer.`;
  }
  renderCombat();
}

// ---------- rewards and the rooms between fights ----------
function rollCardChoices(n = 3, rareOnly = false) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 200) {
    const roll = rng();
    const rarity = rareOnly ? 'rare' : roll < 0.12 ? 'rare' : roll < 0.45 ? 'uncommon' : 'common';
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity && !out.includes(id));
    if (pool.length) out.push(pick(pool));
  }
  return out;
}
function grantRelic() {
  const pool = RELICS.filter((r) => !hasRelic(r.id));
  if (!pool.length) return null;
  const relic = pick(pool);
  S.relics.push(relic);
  if (relic.id === 'ironKeel') { S.maxHp += 12; S.hp += 12; }
  return relic;
}

function winCombat(node) {
  if (node.type === 'boss') { renderWin(); return; }
  let gold = node.type === 'elite' ? 45 + rand(26) : 18 + rand(18);
  if (hasRelic('goldenHook')) gold = Math.round(gold * 1.4);
  S.gold += gold;
  S.stats.goldEarned += gold;
  if (hasRelic('sailorsKnot')) S.hp = Math.min(S.maxHp, S.hp + 4);
  const relic = node.type === 'elite' ? grantRelic() : null;
  S.reward = { gold, relic, choices: rollCardChoices(3) };
  sfx.coin();
  renderReward();
}

function renderReward() {
  S.screen = 'reward';
  renderHUD();
  const r = S.reward;
  $screen.innerHTML = `
    <div class="choice-wrap">
      <h2>✦ Victory — the street is yours</h2>
      <p class="sub">You salvage <b style="color:var(--gold)">🪙 ${r.gold} gold</b>
        ${r.relic ? `and claim a relic: <b>${r.relic.icon} ${r.relic.name}</b> — ${r.relic.text}` : ''}
        ${hasRelic('sailorsKnot') ? '· Sailor\'s Knot mends 4 HP' : ''}<br>
        Add one card to your atlas, or travel light.</p>
      <div class="choice-row">
        ${r.choices.map((id) => `<button class="pick" data-action="reward-card" data-id="${id}">
          ${cardHTML(newCard(id), { action: 'noop' })}</button>`).join('')}
      </div>
      <button class="btn ghost" data-action="reward-skip">Skip — keep the deck lean</button>
    </div>`;
}

function renderRest() {
  S.screen = 'rest';
  renderHUD();
  const heal = Math.round(S.maxHp * 0.3);
  $screen.innerHTML = `
    <div class="choice-wrap">
      <h2>🔥 A Dry Rooftop</h2>
      <p class="sub">Above the waterline, someone has left a brazier, a whetstone and
        a view of the whole drowned city. Rest, or sharpen the atlas.</p>
      <div class="choice-row">
        <button class="option panel" data-action="rest-heal">
          <span class="oicon">🛌</span><h3>Rest</h3>
          <p>Heal <b>${heal} HP</b> (30% of max).<br>Currently ${S.hp}/${S.maxHp}.</p></button>
        <button class="option panel" data-action="rest-upgrade">
          <span class="oicon">✒️</span><h3>Annotate</h3>
          <p>Upgrade a card in your deck:<br>+3 damage / Block / healing, forever.</p></button>
      </div>
    </div>`;
}

function renderShop() {
  S.screen = 'shop';
  if (!S.shop) {
    S.shop = {
      cards: rollCardChoices(3).map((id) => ({
        id, price: CARDS[id].rarity === 'rare' ? 130 : CARDS[id].rarity === 'uncommon' ? 85 : 55,
        sold: false,
      })),
      healed: false, removed: false,
    };
  }
  renderHUD();
  const shop = S.shop;
  $screen.innerHTML = `
    <div class="choice-wrap">
      <h2>🛒 The Ferryman's Stall</h2>
      <p class="sub">"Coin spends the same wet or dry, cartographer." You have
        <b style="color:var(--gold)">🪙 ${S.gold}</b>.</p>
      <div class="choice-row">
        ${shop.cards.map((item, i) => item.sold
          ? `<div class="option panel" style="width:150px"><span class="oicon">🕳️</span><p>Sold</p></div>`
          : `<button class="pick" data-action="shop-card" data-index="${i}" ${S.gold < item.price ? 'disabled' : ''}>
               ${cardHTML(newCard(item.id), { action: 'noop', unaffordable: S.gold < item.price })}
               <div class="price">🪙 ${item.price}</div></button>`).join('')}
      </div>
      <div class="choice-row">
        <button class="btn ghost" data-action="shop-heal" ${shop.healed || S.gold < 40 ? 'disabled' : ''}>
          🍲 Hot soup — heal 14 (🪙40)</button>
        <button class="btn ghost" data-action="shop-remove" ${shop.removed || S.gold < 60 ? 'disabled' : ''}>
          🗑️ Thin the deck — remove a card (🪙60)</button>
        <button class="btn" data-action="leave">Sail on →</button>
      </div>
    </div>`;
}

function renderEvent(resultText = null) {
  S.screen = 'event';
  renderHUD();
  const ev = S.event;
  if (resultText !== null) {
    $screen.innerHTML = `
      <div class="choice-wrap">
        <h2>${ev.icon} ${ev.title}</h2>
        <p class="sub">${resultText}</p>
        <button class="btn" data-action="leave">Sail on →</button>
      </div>`;
    return;
  }
  $screen.innerHTML = `
    <div class="choice-wrap">
      <h2>${ev.icon} ${ev.title}</h2>
      <p class="sub">${ev.text}</p>
      <div class="choice-row">
        ${ev.choices.map((ch, i) => `
          <button class="option panel" data-action="event-choice" data-index="${i}"
            ${ch.need && S.gold < ch.need.gold ? 'disabled' : ''}>
            <h3>${ch.label}</h3>
            <p>${ch.need ? `Needs 🪙 ${ch.need.gold} — you have ${S.gold}` : 'The tide holds its breath…'}</p>
          </button>`).join('')}
      </div>
    </div>`;
}

function applyEventFx(fx) {
  let extra = '';
  if (fx.gold) { S.gold += fx.gold; if (fx.gold > 0) S.stats.goldEarned += fx.gold; }
  if (fx.heal) S.hp = Math.min(S.maxHp, S.hp + fx.heal);
  if (fx.selfDmg) S.hp -= fx.selfDmg;
  if (fx.relic) { const r = grantRelic(); if (r) extra = ` (${r.icon} ${r.name}: ${r.text})`; }
  if (fx.card) {
    const id = pick(rollCardChoices(1));
    S.deck.push(newCard(id));
    extra = ` (${CARDS[id].name} joins your deck.)`;
  }
  if (fx.tradeRare) {
    const removable = S.deck.filter((c) => CARDS[c.id].rarity === 'starter');
    if (removable.length) S.deck.splice(S.deck.indexOf(pick(removable)), 1);
    const id = pick(rollCardChoices(1, true));
    S.deck.push(newCard(id));
    extra = ` (${CARDS[id].name} joins your deck.)`;
  }
  return extra;
}

function enterNode(node) {
  S.floor = node.floor;
  S.node = node.id;
  S.visited.add(node.id);
  S.stats.floors = Math.max(S.stats.floors, node.floor + 1);
  S.shop = null;
  sfx.click();
  startAmbience();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startCombat(node);
  else if (node.type === 'rest') renderRest();
  else if (node.type === 'shop') renderShop();
  else { S.event = pick(EVENTS); renderEvent(); }
}

// ---------- endings ----------
function score() {
  return S.stats.kills * 120 + S.stats.floors * 150 + S.gold * 2 +
    S.deck.length * 15 + S.relics.length * 200 + Math.max(0, S.hp) * 5;
}
function statsHTML() {
  return `<div class="stats-row">
    <div class="statbox panel"><b>${S.stats.floors}/8</b><span>Districts</span></div>
    <div class="statbox panel"><b>${S.stats.kills}</b><span>Foes beaten</span></div>
    <div class="statbox panel"><b>${S.deck.length}</b><span>Cards in atlas</span></div>
    <div class="statbox panel"><b>${S.stats.played}</b><span>Cards played</span></div>
    <div class="statbox panel"><b>${score()}</b><span>Score</span></div>
  </div>
  ${S.relics.length ? `<div class="relic-row">${S.relics.map(
    (r) => `<span class="relic">${r.icon} ${r.name}</span>`).join('')}</div>` : ''}`;
}
function renderWin() {
  S.screen = 'win';
  renderHUD();
  sfx.win();
  burst(0.5, 0.35, '#f4c95d'); burst(0.3, 0.4, '#7fd4c9'); burst(0.7, 0.4, '#ff9b3d');
  const best = Math.max(score(), Number(localStorage.getItem('embertide-best') || 0));
  localStorage.setItem('embertide-best', String(best));
  $screen.innerHTML = `
    <div class="choice-wrap">
      <h2>👑 The Atlas Is Whole</h2>
      <p class="sub">The Drowned Queen bows — or is that the tide going out?
        Either way, the last page is yours, the streets are drying, and somewhere
        a bell is ringing above water for the first time in a hundred years.</p>
      ${statsHTML()}
      <div class="title-actions">
        <button class="btn" data-action="start">⛵ Chart it again</button>
        <button class="btn ghost" data-action="title">Title</button>
      </div>
      <p class="title-note">Best score ${best} · seed ${S.seed}</p>
    </div>`;
}
function renderLose() {
  S.screen = 'lose';
  renderHUD();
  sfx.lose();
  const best = Math.max(score(), Number(localStorage.getItem('embertide-best') || 0));
  localStorage.setItem('embertide-best', String(best));
  $screen.innerHTML = `
    <div class="choice-wrap">
      <h2>🌊 The Tide Keeps the Map</h2>
      <p class="sub">Your lantern sinks, still lit, past the rooftops you charted.
        The city is patient. It can wait for the next cartographer — or for you,
        with a sharper deck and a better road.</p>
      ${statsHTML()}
      <div class="title-actions">
        <button class="btn" data-action="start">⛵ Try another run</button>
        <button class="btn ghost" data-action="title">Title</button>
      </div>
      <p class="title-note">Best score ${best} · seed ${S.seed} · tip: Block is cheaper than healing</p>
    </div>`;
}

// ---------- modals: deck, piles, help, card picking ----------
function openModal(html) { $modal.innerHTML = `<div class="modalbox panel">${html}</div>`; $modal.hidden = false; }
function closeModal() { $modal.hidden = true; $modal.innerHTML = ''; }

function deckModal(title, cards, action = null) {
  const sorted = [...cards].sort((a, b) =>
    CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  openModal(`<h2>${title} (${cards.length})</h2>
    <div class="deckgrid">${sorted.map((inst) =>
      cardHTML(inst, { mini: true, action: action || 'noop' })).join('') ||
      '<p>Empty.</p>'}</div>
    <p style="text-align:center;margin-top:16px">
      <button class="btn ghost" data-action="close-modal">Close (Esc)</button></p>`);
}
function helpModal() {
  openModal(`<h2>How to play Embertide Atlas</h2>
    <p style="line-height:1.65;font-size:16px">
    🗺️ <b>The run:</b> cross 8 drowned districts on the map. Battles grow your deck,
    elites drop relics, rooftops let you rest or upgrade, and the Drowned Queen
    waits in district 8. Death is permanent; the map is not.<br>
    ⚔️ <b>Combat:</b> you have <b>3 Energy</b> a turn and draw <b>5 cards</b>.
    Click a card, then click its target (or press <kbd>1</kbd>–<kbd>9</kbd>,
    aim with <kbd>←</kbd><kbd>→</kbd>, confirm with <kbd>Enter</kbd>).
    <kbd>Space</kbd> ends the turn. Block absorbs damage, then fades.<br>
    👁️ <b>Intents:</b> the badge above each enemy is exactly what it will do next.
    ⚔️ attack · 🛡️ block · ⬆️ buff · ☠️ venom · 🌀 debuff. Plan around it.<br>
    🌊 <b>Rising Tide:</b> the water climbs 1 step every turn. At <b>3/3</b> it
    <b>surges</b> — 5 damage to every foe and you draw 1 — then falls back.
    Tidecaller, Undertow and Floodgate hurry the flood; stall behind Block
    and let the sea do your killing, or surge early to finish a wounded elite.<br>
    🂠 <b>Deckbuilding:</b> after each victory add 1 of 3 cards (or skip — a lean
    deck draws its best cards more often). Poison ticks every enemy turn,
    Vulnerable makes foes take 50% more, Weak makes them hit 25% softer.<br>
    <kbd>D</kbd> view deck · <kbd>M</kbd> mute · <kbd>Esc</kbd> close / deselect.</p>
    <p style="text-align:center;margin-top:16px">
      <button class="btn" data-action="close-modal">Back to the tide</button></p>`);
}

// ---------- ember particles over the water ----------
const fxCanvas = document.getElementById('fx');
const fxCtx = fxCanvas.getContext('2d');
const particles = [];
for (let i = 0; i < 46; i++) {
  particles.push({
    x: Math.random() * 1280, y: Math.random() * 720,
    r: 1 + Math.random() * 2.6, vy: -0.14 - Math.random() * 0.4,
    vx: (Math.random() - 0.5) * 0.24, hue: Math.random(),
  });
}
function burst(nx, ny, color) {
  for (let i = 0; i < 26; i++) {
    particles.push({
      x: nx * 1280, y: ny * 720, r: 1.6 + Math.random() * 3,
      vx: (Math.random() - 0.5) * 5.4, vy: (Math.random() - 0.72) * 5.4,
      life: 46 + Math.random() * 30, color,
    });
  }
}
function tickFx() {
  fxCtx.clearRect(0, 0, 1280, 720);
  for (const p of particles) {
    p.x += p.vx; p.y += p.vy;
    if (p.life !== undefined) { p.life -= 1; p.vy += 0.07; }
    if (p.y < -8) { p.y = 728; p.x = Math.random() * 1280; }
    if (p.x < -8) p.x = 1288;
    if (p.x > 1288) p.x = -8;
    fxCtx.beginPath();
    fxCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    fxCtx.fillStyle = p.color
      ? p.color + Math.max(0, Math.min(255, p.life * 5)).toString(16).padStart(2, '0')
      : `rgba(255,${170 + Math.floor(p.hue * 60)},90,${0.25 + p.hue * 0.4})`;
    fxCtx.fill();
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    if (particles[i].life !== undefined && particles[i].life <= 0) particles.splice(i, 1);
  }
  requestAnimationFrame(tickFx);
}
requestAnimationFrame(tickFx);

// ---------- input ----------
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  if (action === 'noop') return;
  startAmbience();
  if (action === 'start') {
    newRun(Math.floor(Math.random() * 900000) + 1000);
    sfx.power();
    renderMap();
    toast('District 1: choose your first room');
  } else if (action === 'title') { closeModal(); renderTitle(); }
  else if (action === 'help') { sfx.click(); helpModal(); }
  else if (action === 'close-modal') { sfx.click(); closeModal(); }
  else if (action === 'mute') { setMuted(!isMuted()); renderHUD(); }
  else if (action === 'deck') { sfx.click(); deckModal('Your atlas — the whole deck', S.deck); }
  else if (action === 'node') enterNode(nodeById(el.dataset.id));
  else if (action === 'card') playCard(Number(el.dataset.index));
  else if (action === 'enemy') {
    const c = S.combat;
    if (c && c.selected >= 0) playCard(c.selected, Number(el.dataset.index));
  } else if (action === 'endturn') endTurn();
  else if (action === 'pile') {
    const c = S.combat;
    deckModal(el.dataset.which === 'draw' ? 'Draw pile' : 'Discard pile',
      el.dataset.which === 'draw' ? c.drawPile : c.discard);
  } else if (action === 'reward-card') {
    S.deck.push(newCard(el.dataset.id));
    sfx.power();
    toast(`${CARDS[el.dataset.id].name} added to your deck`);
    S.reward = null;
    renderMap();
  } else if (action === 'reward-skip') { S.reward = null; renderMap(); }
  else if (action === 'rest-heal') {
    S.hp = Math.min(S.maxHp, S.hp + Math.round(S.maxHp * 0.3));
    sfx.heal();
    toast('You sleep above the waterline. (+30% HP)');
    renderMap();
  } else if (action === 'rest-upgrade') {
    const upgradable = S.deck.filter((c) => !c.up);
    if (!upgradable.length) { toast('Every card is already annotated'); return; }
    deckModal('Annotate which card? (+3 damage / Block / healing)', upgradable, 'upgrade-card');
  } else if (action === 'upgrade-card') {
    const inst = S.deck.find((c) => c.uid === Number(el.dataset.uid));
    if (inst) { inst.up = true; toast(`${CARDS[inst.id].name}+ — the margin notes sing`); }
    sfx.power();
    closeModal();
    renderMap();
  } else if (action === 'shop-card') {
    const item = S.shop.cards[Number(el.dataset.index)];
    if (S.gold < item.price || item.sold) return;
    S.gold -= item.price;
    item.sold = true;
    S.deck.push(newCard(item.id));
    sfx.coin();
    toast(`${CARDS[item.id].name} bought`);
    renderShop();
  } else if (action === 'shop-heal') {
    if (S.gold < 40 || S.shop.healed) return;
    S.gold -= 40; S.shop.healed = true;
    S.hp = Math.min(S.maxHp, S.hp + 14);
    sfx.heal();
    renderShop();
  } else if (action === 'shop-remove') {
    deckModal('Remove which card from your deck? (🪙60)', S.deck, 'remove-card');
  } else if (action === 'remove-card') {
    if (S.gold < 60) { toast('Not enough gold'); return; }
    const idx = S.deck.findIndex((c) => c.uid === Number(el.dataset.uid));
    if (idx >= 0) {
      toast(`${CARDS[S.deck[idx].id].name} fed to the tide`);
      S.deck.splice(idx, 1);
      S.gold -= 60;
      S.shop.removed = true;
    }
    sfx.coin();
    closeModal();
    renderShop();
  } else if (action === 'event-choice') {
    const ch = S.event.choices[Number(el.dataset.index)];
    const extra = applyEventFx(ch.fx);
    sfx.power();
    if (S.hp <= 0) { renderLose(); return; }
    renderEvent(ch.result + extra);
  } else if (action === 'leave') { sfx.click(); renderMap(); }
});
$modal.addEventListener('click', (ev) => { if (ev.target === $modal) closeModal(); });

document.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'escape') {
    if (!$modal.hidden) closeModal();
    else if (S.combat && S.combat.selected >= 0) { S.combat.selected = -1; renderCombat(); }
    return;
  }
  if (key === 'm') { setMuted(!isMuted()); renderHUD(); return; }
  if (key === 'd' && S.screen !== 'title') { deckModal('Your atlas — the whole deck', S.deck); return; }
  if (S.screen === 'title' && (key === 'enter' || key === ' ')) {
    ev.preventDefault();
    newRun(Math.floor(Math.random() * 900000) + 1000);
    renderMap();
    return;
  }
  if (S.screen !== 'combat' || !S.combat || S.combat.busy) return;
  const c = S.combat;
  if (key === ' ' || key === 'e') { ev.preventDefault(); endTurn(); return; }
  if (/^[1-9]$/.test(key)) {
    const idx = Number(key) - 1;
    if (idx < c.hand.length) playCard(idx);
    return;
  }
  if (key === 'arrowleft' || key === 'arrowright') {
    ev.preventDefault();
    const alive = c.enemies.map((e, i) => (e.hp > 0 ? i : -1)).filter((i) => i >= 0);
    if (!alive.length) return;
    const pos = alive.indexOf(c.target);
    const next = alive[(pos + (key === 'arrowright' ? 1 : -1) + alive.length) % alive.length];
    c.target = next;
    toast(`Target: ${c.enemies[next].name} — Enter to strike`);
    return;
  }
  if (key === 'enter' && c.selected >= 0) {
    const target = c.enemies[c.target] && c.enemies[c.target].hp > 0
      ? c.target : c.enemies.findIndex((e) => e.hp > 0);
    playCard(c.selected, target);
  }
});

// ---------- screenshot staging: real states, reached the honest way ----------
// ?shot=title|map|combat|boss|reward&seed=N renders that moment of a seeded
// run so screenshots show the game's own code mid-play, never a mock-up.
function stageShot(shot, seed) {
  newRun(seed);
  if (shot === 'title') { renderTitle(); return; }
  // Walk two districts so the map shows a road already travelled.
  const first = S.map[0][0];
  S.visited.add(first.id);
  S.floor = 0; S.node = first.id;
  S.deck.push(newCard('emberHook'), newCard('saltWard'), newCard('twinHarpoons'));
  S.deck[3].up = true;
  S.gold = 118; S.hp = 64;
  grantRelic();
  const second = nodeById(first.next[0]);
  S.visited.add(second.id);
  S.floor = 1; S.node = second.id;
  S.stats.floors = 2; S.stats.kills = 3;
  if (shot === 'map') { renderMap(); return; }
  if (shot === 'reward') {
    S.reward = {
      gold: 34, relic: null,
      choices: ['leviathanPage', 'drownedBell', 'netMend'],
    };
    renderReward();
    return;
  }
  if (shot === 'boss') {
    // the Drowned Queen in her second tide, one surge from the end
    const node = { id: 'shot', floor: 7, type: 'boss' };
    S.floor = 7;
    S.deck.push(newCard('floodgate'), newCard('undertow'));
    startCombat(node);
    const c = S.combat;
    const queen = c.enemies[0];
    queen.hp = 41; queen.phase2 = true; queen.intents = queen.intents2;
    queen.intentIdx = 0; queen.strength = 2; queen.poison = 3;
    c.hand = ['floodgate', 'twinHarpoons', 'tidecaller', 'atlasHeart', 'undertow']
      .map(newCard);
    c.hand[1].up = true;
    c.energy = 3; c.block = 6; c.strength = 2; c.turn = 6; c.tide = 2;
    S.hp = 34;
    S.log = '👑 Second tide: ⚔️ 11 ×2 incoming. 🌊 Tide 2/3 — Floodgate ends this, or the water does.';
    renderCombat();
    return;
  }
  // combat: a mid-fight against the Reef Knight and a Glass Eel
  const node = { id: 'shot', floor: 4, type: 'elite' };
  S.floor = 4;
  startCombat(node);
  const c = S.combat;
  c.enemies = [makeEnemy('reefKnight', 4), makeEnemy('glassEel', 4)];
  c.enemies[0].hp = 38; c.enemies[0].vuln = 2; c.enemies[0].intentIdx = 0;
  c.enemies[1].hp = 19; c.enemies[1].poison = 4; c.enemies[1].intentIdx = 0;
  c.hand = ['twinHarpoons', 'tidecaller', 'barnacleBite', 'chartTheDeep', 'emberHook']
    .map(newCard);
  c.hand[4].up = true;
  c.energy = 3; c.block = 8; c.strength = 2; c.turn = 3; c.tide = 2;
  S.hp = 57;
  S.log = 'Turn 3. ⚔️ 11 incoming, 🌊 Tide 2/3 — Tidecaller surges the flood. Block, or drown them?';
  renderCombat();
}

// ---------- boot ----------
const seedParam = Number(params.get('seed')) || 20261212;
newRun(seedParam);
if (params.get('shot')) stageShot(params.get('shot'), seedParam);
else renderTitle();
window.Embertide = { S, newRun, enterNode, playCard, endTurn, renderMap };
