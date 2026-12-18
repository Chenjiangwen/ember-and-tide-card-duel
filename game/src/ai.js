// The opponent, Captain Brine: readable priorities the player can counter.
// 1) lethal face damage  2) remove a Guard  3) favourable trades (incl.
// elemental +2)  4) otherwise hit the hero. Spells answer the biggest threat.
import { elementBonus } from "./cards.js";

export function aiChooseAttack(state, attacker) {
  const foes = state.player.board;
  const guards = foes.filter(c => c.kw.includes("guard"));
  const pool = guards.length ? guards : foes;
  const dmgTo = c => attacker.atk + elementBonus(attacker.el, c.el);
  if (!guards.length && attacker.atk >= state.player.hp) return { type: "hero" };
  const killable = pool.filter(c => dmgTo(c) >= c.curHp && c.atk < attacker.curHp)
    .sort((a, b) => b.atk - a.atk)[0];
  if (killable) return { type: "creature", target: killable };
  if (guards.length) return { type: "creature", target: guards.sort((a, b) => a.curHp - b.curHp)[0] };
  const bigThreat = pool.filter(c => c.atk >= 5).sort((a, b) => b.atk - a.atk)[0];
  if (bigThreat && dmgTo(bigThreat) >= bigThreat.curHp) return { type: "creature", target: bigThreat };
  return { type: "hero" };
}

export function aiPlanPlays(state) {
  // Returns hand cards to play this turn, best value first, within energy.
  const ai = state.ai;
  let energy = ai.energy;
  const playable = ai.hand.filter(c => c.cost <= energy && (c.kind !== "creature" || ai.board.length < 4));
  const score = c => c.kind === "creature"
    ? c.atk * 2 + c.hp + (c.kw.includes("guard") ? 3 : 0) + (c.kw.includes("swift") ? 2 : 0)
    : (c.fx === "aoe" && state.player.board.length >= 2 ? 14 : c.fx === "damage" ? 7 : 5);
  const plan = [];
  for (const card of [...playable].sort((a, b) => score(b) - score(a))) {
    if (card.cost <= energy && (card.kind !== "creature" || ai.board.length + plan.filter(p => p.kind === "creature").length < 4)) {
      plan.push(card); energy -= card.cost;
    }
  }
  return plan;
}

export function aiSpellTarget(state, card) {
  const foes = [...state.player.board].sort((a, b) => b.atk - a.atk);
  if (card.fx === "damage") {
    const kill = foes.find(c => card.amount + elementBonus(card.el, c.el) >= c.curHp);
    if (kill) return { type: "creature", target: kill };
    if (card.amount >= state.player.hp) return { type: "hero" };
    return foes[0] ? { type: "creature", target: foes[0] } : { type: "hero" };
  }
  if (card.fx === "freeze") return foes[0] ? { type: "creature", target: foes[0] } : null;
  if (card.fx === "buff") {
    const mine = [...state.ai.board].sort((a, b) => b.atk - a.atk)[0];
    return mine ? { type: "creature", target: mine } : null;
  }
  return null;
}
export function aiIntentText(state) {
  const ready = state.ai.board.filter(c => c.ready && !c.frozen);
  const face = ready.reduce((s, c) => s + c.atk, 0);
  if (!ready.length) return "Captain Brine is plotting…";
  if (face >= state.player.hp) return `⚠ Brine threatens ${face} damage — lethal next turn!`;
  return `Brine has ${ready.length} ready attacker${ready.length > 1 ? "s" : ""} (${face} damage showing). Guard up or trade!`;
}
