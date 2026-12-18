// Rendering: DOM cards with big readable cost / attack / health badges,
// element colour + shape (never text alone), and a battle log.
import { ELEMENTS } from "./cards.js";
import { aiIntentText } from "./ai.js";

const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
export function cardFace(card, opts = {}) {
  const e = ELEMENTS[card.el];
  const n = el("div", `card el-${card.el} ${opts.cls || ""}`);
  n.dataset.uid = card.uid;
  n.innerHTML = `
    <div class="cost" title="Energy cost">${card.cost}</div>
    <div class="el-badge" style="color:${e.color}">${e.glyph} ${e.name}</div>
    <div class="art">${card.art}</div>
    <div class="cname">${card.name}</div>
    <div class="ctext">${card.text}</div>
    ${card.kind === "creature" ? `<div class="atk" title="Attack">⚔ ${card.atk}</div><div class="hp ${card.curHp < card.hp ? "hurt" : ""}" title="Health">♥ ${card.curHp}</div>` : `<div class="spell-tag">SPELL</div>`}
    ${card.frozen ? `<div class="frozen">❄ FROZEN</div>` : ""}
    ${card.kw?.includes("guard") ? `<div class="kw guard">🛡 GUARD</div>` : ""}
    ${card.kw?.includes("swift") ? `<div class="kw swift">⚡ SWIFT</div>` : ""}`;
  return n;
}
function heroPanel(who, side, state, handlers) {
  const p = el("div", `hero ${side} ${state.selectedAttacker && side === "ai" ? "targetable" : ""} ${state.selectedSpell?.target === "any" && side === "ai" ? "targetable" : ""}`);
  const face = side === "ai" ? "🧭" : "🌟";
  const name = side === "ai" ? "Captain Brine" : "You — the Lantern Keeper";
  p.innerHTML = `<div class="hero-face">${face}</div>
    <div class="hero-info"><div class="hero-name">${name}</div>
    <div class="hero-sub">${side === "ai" ? aiIntentText(state) : `Resonance chain: ${state.chainEl ? ELEMENTS[state.chainEl].glyph + " " + ELEMENTS[state.chainEl].name + " ×" + state.chainCount : "play 2 of one element for +1 energy"}`}</div></div>
    <div class="hero-stats"><span class="big-hp">♥ ${who.hp}</span><span class="energy" title="Energy">◆ ${who.energy}/${who.maxEnergy}</span><span class="deck" title="Cards left in deck">🂠 ${who.deck.length}</span></div>`;
  p.onclick = () => handlers.onHero(side);
  return p;
}
export function render(state, handlers) {
  const root = document.getElementById("app");
  root.innerHTML = "";
  if (state.screen === "title") return renderTitle(root, handlers);
  const table = el("div", "table");
  table.append(heroPanel(state.ai, "ai", state, handlers));
  const aiHand = el("div", "opp-hand");
  state.ai.hand.forEach(() => aiHand.append(el("div", "card-back", "▲●◆")));
  aiHand.append(el("span", "hand-count", `Brine's hand: ${state.ai.hand.length}`));
  table.append(aiHand);
  table.append(boardRow(state.ai.board, "ai", state, handlers));
  const mid = el("div", "midbar");
  mid.innerHTML = `<span class="turn-banner">${state.turn === "player" ? "✦ YOUR TURN " + state.round : "… BRINE'S TURN"}</span>
    <span class="triangle">▲ Ember &gt; ◆ Thorn &gt; ● Tide &gt; ▲ <b>(+2 damage)</b></span>
    <button id="end-turn" ${state.turn !== "player" || state.busy ? "disabled" : ""}>End Turn ⏎ (E)</button>`;
  mid.querySelector("#end-turn").onclick = handlers.onEndTurn;
  table.append(mid);
  table.append(boardRow(state.player.board, "player", state, handlers));
  table.append(heroPanel(state.player, "player", state, handlers));
  const hand = el("div", "hand");
  state.player.hand.forEach((card, i) => {
    const affordable = card.cost <= state.player.energy && state.turn === "player" && !state.busy;
    const node = cardFace(card, { cls: `${affordable ? "playable" : "dim"} ${state.selectedSpell?.uid === card.uid ? "selected" : ""}` });
    node.append(el("div", "hotkey", String(i + 1)));
    node.title = affordable ? "Click to play" : `Needs ${card.cost} energy`;
    node.onclick = () => handlers.onHandCard(card);
    hand.append(node);
  });
  table.append(hand);
  const log = el("div", "log");
  log.innerHTML = state.log.slice(-5).map(l => `<div>${l}</div>`).join("");
  table.append(log);
  root.append(table);
  if (state.screen === "win" || state.screen === "loss") root.append(endOverlay(state, handlers));
  if (state.banner) root.append(el("div", "banner", state.banner));
}
function boardRow(board, side, state, handlers) {
  const row = el("div", `board ${side}`);
  if (!board.length) row.append(el("div", "empty-board", side === "ai" ? "— Brine's creatures will land here —" : "— your creatures land here (max 4) —"));
  for (const c of board) {
    const ready = side === "player" && c.ready && !c.frozen && state.turn === "player" && !state.busy;
    const targetable = side === "ai" && (state.selectedAttacker || state.selectedSpell);
    const friendlyTarget = side === "player" && state.selectedSpell?.target === "friendly-creature";
    const node = cardFace(c, { cls: `on-board ${ready ? "ready" : ""} ${state.selectedAttacker?.uid === c.uid ? "selected" : ""} ${targetable || friendlyTarget ? "targetable" : ""} ${c.justPlayed ? "just-played" : ""}` });
    node.onclick = () => handlers.onBoardCard(c, side);
    row.append(node);
  }
  return row;
}
function renderTitle(root, handlers) {
  const t = el("div", "title-screen");
  t.innerHTML = `<div class="title-art">🦊 <span class="vs">▲●◆</span> 🐋</div>
    <h1>EMBER <span>&amp;</span> TIDE</h1>
    <p class="tagline">A lantern-lit card duel against Captain Brine.</p>
    <div class="rules-card">
      <p>♥ Reduce Brine from <b>30 Health</b> to 0 before he does the same to you.</p>
      <p>◆ Spend <b>energy</b> to summon creatures &amp; cast spells. Energy grows every turn.</p>
      <p>⚔ Click a glowing creature, then an enemy — or Brine himself. <b>🛡 Guard</b> must be attacked first; <b>⚡ Swift</b> attacks at once.</p>
      <p>▲ Ember beats ◆ Thorn beats ● Tide beats ▲ Ember: <b>+2 damage</b>. Play two cards of one element in a turn for <b>Resonance: +1 energy</b>.</p>
      <p class="keys">Keys: <b>1–7</b> play a card · <b>E</b> end turn · <b>Esc</b> cancel</p>
    </div>
    <div class="difficulty">
      <button data-d="story">🌱 Story<br><small>Brine 24 ♥</small></button>
      <button data-d="duel" class="primary">⚔ Duel<br><small>Brine 30 ♥</small></button>
      <button data-d="inferno">🌋 Inferno<br><small>Brine 36 ♥, meaner deck</small></button>
    </div>`;
  t.querySelectorAll("button[data-d]").forEach(b => b.onclick = () => handlers.onStart(b.dataset.d));
  root.append(t);
}
function endOverlay(state, handlers) {
  const win = state.screen === "win";
  const o = el("div", `end-overlay ${win ? "win" : "loss"}`);
  o.innerHTML = `<div class="end-art">${win ? "🏆✨🦊" : "🌊🧭💀"}</div>
    <h1>${win ? "VICTORY!" : "DEFEAT"}</h1>
    <p>${win ? "Captain Brine tips his hat and sails into the lantern-light. The harbour is yours." : "The tide takes your lantern… but every keeper relights it. Shuffle up and try again."}</p>
    <div class="end-stats"><span>Rounds: <b>${state.round}</b></span><span>Cards played: <b>${state.stats.played}</b></span><span>Damage dealt: <b>${state.stats.damage}</b></span><span>Your ♥ left: <b>${Math.max(0, state.player.hp)}</b></span></div>
    <button class="primary big" id="again">↻ Play Again</button> <button class="big" id="menu">Title Screen</button>`;
  o.querySelector("#again").onclick = () => handlers.onStart(state.difficulty);
  o.querySelector("#menu").onclick = handlers.onMenu;
  return o;
}
export function floatText(text, cls = "") {
  const n = el("div", `floater ${cls}`, text);
  n.style.left = (42 + Math.random() * 16) + "%"; n.style.top = "38%";
  document.getElementById("app").append(n);
  setTimeout(() => n.remove(), 1100);
}
