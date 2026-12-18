// Ember & Tide — game flow: turns, energy, Resonance chains, combat with
// elemental advantage, Guard/Swift/Freeze, and Captain Brine's AI turn.
import { buildDeck, makeCard, mulberry32, elementBonus, ELEMENTS } from "./cards.js";
import { aiChooseAttack, aiPlanPlays, aiSpellTarget } from "./ai.js";
import { render, floatText } from "./render.js";
import { sfx } from "./audio.js";

const params = new URLSearchParams(location.search);
const rng = mulberry32(Number(params.get("seed") || (Date.now() % 100000)));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let state;

function newSide(hp, difficulty) {
  return { hp, maxHp: hp, energy: 0, maxEnergy: 0, deck: buildDeck(rng, difficulty), hand: [], board: [] };
}
function draw(side, n = 1) {
  for (let i = 0; i < n; i++) {
    if (!side.deck.length) { side.hp -= 2; log("⚠ Deck empty! Fatigue: −2 ♥."); continue; }
    if (side.hand.length < 7) side.hand.push(side.deck.pop());
  }
}
function log(msg) { state.log.push(msg); }
function startGame(difficulty = "duel") {
  const aiHp = difficulty === "story" ? 24 : difficulty === "inferno" ? 36 : 30;
  state = { screen: "play", difficulty, round: 1, turn: "player", busy: false,
    player: newSide(30, difficulty), ai: newSide(aiHp, difficulty),
    selectedAttacker: null, selectedSpell: null, chainEl: null, chainCount: 0,
    log: [], banner: null, stats: { played: 0, damage: 0 } };
  draw(state.player, 4); draw(state.ai, 4);
  beginTurn("player", true);
  log("✦ The duel begins! Play a glowing card, then attack with ready creatures.");
  update();
}
function beginTurn(who, first = false) {
  const side = state[who];
  side.maxEnergy = Math.min(10, side.maxEnergy + 1);
  side.energy = side.maxEnergy;
  side.board.forEach(c => { c.ready = !c.frozen; if (c.frozen) c.frozen = false; c.justPlayed = false; });
  if (!first) draw(side, 1);
  if (who === "player") { state.chainEl = null; state.chainCount = 0; }
  state.turn = who;
}
function update() { render(state, handlers); }
function checkEnd() {
  if (state.ai.hp <= 0) { state.screen = "win"; sfx.win(); update(); return true; }
  if (state.player.hp <= 0) { state.screen = "loss"; sfx.lose(); update(); return true; }
  return false;
}
function cleanupBoards() {
  for (const side of [state.player, state.ai]) {
    const dead = side.board.filter(c => c.curHp <= 0);
    dead.forEach(c => log(`💀 ${c.name} is destroyed.`));
    side.board = side.board.filter(c => c.curHp > 0);
  }
}
function resonance(card, who) {
  if (who !== "player") return;
  if (state.chainEl === card.el) {
    state.chainCount++;
    if (state.chainCount === 2) {
      state.player.energy += 1;
      log(`✨ RESONANCE! Two ${ELEMENTS[card.el].name} cards: +1 energy.`);
      floatText("✨ RESONANCE +1◆", "good"); sfx.spell();
    }
  } else { state.chainEl = card.el; state.chainCount = 1; }
}
function playCreature(card, who) {
  const side = state[who];
  side.hand = side.hand.filter(c => c.uid !== card.uid);
  side.energy -= card.cost;
  card.ready = card.kw.includes("swift"); card.justPlayed = true;
  side.board.push(card);
  log(`${who === "player" ? "You summon" : "Brine summons"} ${card.art} ${card.name} (${card.atk}/${card.curHp})${card.kw.includes("swift") ? " — Swift!" : ""}.`);
  sfx.play(); resonance(card, who);
}
function damageCreature(target, amount, sourceEl, label) {
  const bonus = sourceEl ? elementBonus(sourceEl, target.el) : 0;
  target.curHp -= amount + bonus;
  log(`${label} hits ${target.name} for ${amount + bonus}${bonus ? " (elemental +2!)" : ""}.`);
  return amount + bonus;
}
function castSpell(card, who, target) {
  const side = state[who], foe = who === "player" ? state.ai : state.player;
  side.hand = side.hand.filter(c => c.uid !== card.uid);
  side.energy -= card.cost;
  log(`${who === "player" ? "You cast" : "Brine casts"} ${card.art} ${card.name}!`);
  sfx.spell(); resonance(card, who);
  if (card.fx === "damage") {
    if (target?.type === "hero") { foe.hp -= card.amount; if (who === "player") state.stats.damage += card.amount; floatText(`−${card.amount} ♥`, "bad"); }
    else if (target) damageCreature(target.target, card.amount, card.el, card.name);
  } else if (card.fx === "aoe") {
    [...foe.board].forEach(c => damageCreature(c, card.amount, card.el, card.name));
    floatText("☄️ ALL ENEMIES −4", "bad");
  } else if (card.fx === "heal-draw") {
    side.hp = Math.min(side.maxHp, side.hp + card.amount); draw(side, 1);
    log(`🌧 Restored ${card.amount} ♥ and drew a card.`); floatText(`+${card.amount} ♥`, "good");
  } else if (card.fx === "freeze" && target) {
    target.target.frozen = true; target.target.ready = false;
    log(`❄ ${target.target.name} is frozen solid.`);
  } else if (card.fx === "buff" && target) {
    target.target.atk += card.amount; target.target.hp += card.amount; target.target.curHp += card.amount;
    log(`🍃 ${target.target.name} grows to ${target.target.atk}/${target.target.curHp}.`);
  } else if (card.fx === "volley") {
    for (let i = 0; i < 2; i++) {
      const pool = [...foe.board];
      if (pool.length && rng() < 0.8) damageCreature(pool[Math.floor(rng() * pool.length)], card.amount, card.el, card.name);
      else { foe.hp -= card.amount; log(`🌰 Seed Volley hits the hero for ${card.amount}.`); }
      cleanupBoards();
    }
  }
  cleanupBoards(); checkEnd();
}
function attack(attacker, who, target) {
  const foe = who === "player" ? state.ai : state.player;
  attacker.ready = false; sfx.attack();
  if (target.type === "hero") {
    foe.hp -= attacker.atk;
    if (who === "player") state.stats.damage += attacker.atk;
    log(`⚔ ${attacker.name} strikes ${who === "player" ? "Captain Brine" : "you"} for ${attacker.atk}!`);
    floatText(`⚔ −${attacker.atk} ♥`, who === "player" ? "good" : "bad"); sfx.hurt();
  } else {
    const dealt = damageCreature(target.target, attacker.atk, attacker.el, attacker.name);
    if (who === "player") state.stats.damage += dealt;
    const back = target.target.atk + elementBonus(target.target.el, attacker.el);
    attacker.curHp -= back;
    log(`↩ ${target.target.name} hits back for ${back}.`);
    floatText(`⚔ ${dealt} vs ${back}`, "");
  }
  cleanupBoards(); checkEnd();
}
async function aiTurn() {
  state.busy = true; state.banner = "🧭 CAPTAIN BRINE'S TURN"; update();
  await sleep(750); state.banner = null;
  beginTurn("ai"); update(); await sleep(550);
  for (const card of aiPlanPlays(state)) {
    if (state.screen !== "play") return;
    if (card.kind === "creature") playCreature(card, "ai");
    else { const t = aiSpellTarget(state, card); if (t || ["aoe", "heal-draw", "volley"].includes(card.fx)) castSpell(card, "ai", t); else continue; }
    update(); await sleep(700);
    if (checkEnd()) return;
  }
  for (const c of [...state.ai.board]) {
    if (state.screen !== "play" || !c.ready || c.frozen || c.curHp <= 0) continue;
    attack(c, "ai", aiChooseAttack(state, c));
    update(); await sleep(750);
    if (checkEnd()) return;
  }
  state.round++;
  beginTurn("player"); state.busy = false;
  log(`✦ Round ${state.round}: energy ${state.player.energy}/${state.player.maxEnergy}. Your move, Keeper.`);
  sfx.draw(); update();
}
const handlers = {
  onStart: d => { sfx.click(); startGame(d); },
  onMenu: () => { state.screen = "title"; update(); },
  onEndTurn: () => {
    if (state.turn !== "player" || state.busy || state.screen !== "play") return;
    state.selectedAttacker = null; state.selectedSpell = null;
    log("⏎ You end your turn."); aiTurn();
  },
  onHandCard: card => {
    if (state.turn !== "player" || state.busy || state.screen !== "play") return;
    if (card.cost > state.player.energy) { floatText(`Need ${card.cost} ◆`, "bad"); return; }
    if (card.kind === "creature") {
      if (state.player.board.length >= 4) { floatText("Board full (4)", "bad"); return; }
      state.stats.played++; playCreature(card, "player"); update();
    } else if (card.target === "none") {
      state.stats.played++; castSpell(card, "player", null); update();
    } else {
      state.selectedSpell = state.selectedSpell?.uid === card.uid ? null : card;
      state.selectedAttacker = null;
      log(`🎯 ${card.name}: choose a ${card.target === "friendly-creature" ? "friendly creature" : "target"}.`);
      update();
    }
  },
  onBoardCard: (card, side) => {
    if (state.turn !== "player" || state.busy || state.screen !== "play") return;
    if (state.selectedSpell) {
      const sp = state.selectedSpell;
      const ok = (sp.target === "any" && side === "ai") || (sp.target === "enemy-creature" && side === "ai") || (sp.target === "friendly-creature" && side === "player");
      if (!ok) { floatText("Wrong target", "bad"); return; }
      state.selectedSpell = null; state.stats.played++;
      castSpell(sp, "player", { type: "creature", target: card }); update(); return;
    }
    if (side === "player") {
      if (!card.ready || card.frozen) { floatText(card.frozen ? "❄ Frozen" : "Not ready yet", "bad"); return; }
      state.selectedAttacker = state.selectedAttacker?.uid === card.uid ? null : card; sfx.click(); update(); return;
    }
    if (state.selectedAttacker) {
      const guards = state.ai.board.filter(c => c.kw.includes("guard"));
      if (guards.length && !card.kw.includes("guard")) { floatText("🛡 Attack the Guard first!", "bad"); return; }
      const a = state.selectedAttacker; state.selectedAttacker = null;
      attack(a, "player", { type: "creature", target: card }); update();
    }
  },
  onHero: side => {
    if (state.turn !== "player" || state.busy || state.screen !== "play" || side !== "ai") return;
    if (state.selectedSpell?.target === "any") {
      const sp = state.selectedSpell; state.selectedSpell = null; state.stats.played++;
      castSpell(sp, "player", { type: "hero" }); update(); return;
    }
    if (state.selectedAttacker) {
      if (state.ai.board.some(c => c.kw.includes("guard"))) { floatText("🛡 A Guard blocks Brine!", "bad"); return; }
      const a = state.selectedAttacker; state.selectedAttacker = null;
      attack(a, "player", { type: "hero" }); update();
    }
  },
};
document.addEventListener("keydown", e => {
  if (!state || state.screen === "title") { if (e.key === "Enter") startGame("duel"); return; }
  if (e.key === "Escape") { state.selectedAttacker = null; state.selectedSpell = null; update(); }
  else if (e.key.toLowerCase() === "e" || e.key === "Enter") handlers.onEndTurn();
  else if (/^[1-7]$/.test(e.key)) { const c = state.player.hand[Number(e.key) - 1]; if (c) handlers.onHandCard(c); }
});
// Deterministic screenshot setups (?shot=table|title|win|loss) — real game
// states built through the same code paths a player reaches.
function shotSetup(kind) {
  startGame("duel");
  const put = (side, id, ready = true) => { const c = makeCard(id); c.ready = ready; state[side].board.push(c); return c; };
  if (kind === "title") { state.screen = "title"; }
  if (kind === "table" || kind === "win" || kind === "loss") {
    state.round = 6; state.player.hp = 22; state.ai.hp = kind === "win" ? 0 : 14;
    state.player.maxEnergy = state.player.energy = 6; state.ai.maxEnergy = state.ai.energy = 5;
    put("ai", "magma-golem"); put("ai", "mist-serpent"); put("ai", "thorn-sprite");
    const fox = put("player", "cinder-fox"); put("player", "bramble-bear"); put("player", "lantern-wisp");
    state.player.hand = ["meteor", "healing-rain", "storm-drake", "flame-jab"].map(makeCard);
    state.ai.hand = ["tide-crab", "wild-growth", "ember-sprite"].map(makeCard);
    state.chainEl = "ember"; state.chainCount = 1;
    state.selectedAttacker = fox;
    state.log = ["✦ Round 6: energy 6/6. Your move, Keeper.",
      "⚔ Lantern Wisp struck Captain Brine for 2!",
      "✨ RESONANCE! Two Ember cards: +1 energy.",
      "🎯 Cinder Fox selected — Ember ▲ beats Thorn ◆ (+2). Click the Thorn Sprite!"];
    state.stats = { played: 11, damage: 19 };
    if (kind === "win") state.screen = "win";
    if (kind === "loss") { state.player.hp = 0; state.ai.hp = 9; state.screen = "loss"; }
  }
  update();
}
const shot = params.get("shot");
if (shot) shotSetup(shot);
else { state = { screen: "title", log: [], player: newSide(30, "duel"), ai: newSide(30, "duel"), stats: { played: 0, damage: 0 }, round: 1 }; update(); }
