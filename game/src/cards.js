// Card pool for Ember & Tide: three elements in a triangle.
// Ember burns Thorn, Thorn drinks Tide, Tide quenches Ember (+2 damage).
export const ELEMENTS = {
  ember: { name: "Ember", glyph: "▲", beats: "thorn", color: "#ff7a3c" },
  tide:  { name: "Tide",  glyph: "●", beats: "ember", color: "#38b6ff" },
  thorn: { name: "Thorn", glyph: "◆", beats: "tide",  color: "#57d977" },
};
export function elementBonus(attackerEl, defenderEl) {
  return ELEMENTS[attackerEl]?.beats === defenderEl ? 2 : 0;
}
// kind: creature | spell. fx names are resolved in main.js applySpell().
export const CARD_POOL = [
  { id:"cinder-fox",    name:"Cinder Fox",    el:"ember", cost:1, kind:"creature", atk:2, hp:1, art:"🦊", text:"Swift — attacks at once.", kw:["swift"] },
  { id:"ember-sprite",  name:"Ember Sprite",  el:"ember", cost:2, kind:"creature", atk:3, hp:2, art:"🔥", text:"A spark with opinions.", kw:[] },
  { id:"magma-golem",   name:"Magma Golem",   el:"ember", cost:5, kind:"creature", atk:5, hp:6, art:"🌋", text:"Guard — enemies must attack it first.", kw:["guard"] },
  { id:"phoenix",       name:"Ash Phoenix",   el:"ember", cost:7, kind:"creature", atk:7, hp:6, art:"🦅", text:"Swift. The sky catches fire politely.", kw:["swift"] },
  { id:"flame-jab",     name:"Flame Jab",     el:"ember", cost:1, kind:"spell", art:"✨", text:"Deal 3 damage to any target.", fx:"damage", amount:3, target:"any" },
  { id:"meteor",        name:"Falling Star",  el:"ember", cost:6, kind:"spell", art:"☄️", text:"Deal 4 damage to ALL enemy creatures.", fx:"aoe", amount:4, target:"none" },
  { id:"tide-crab",     name:"Tide Crab",     el:"tide", cost:1, kind:"creature", atk:1, hp:3, art:"🦀", text:"Guard — enemies must attack it first.", kw:["guard"] },
  { id:"mist-serpent",  name:"Mist Serpent",  el:"tide", cost:3, kind:"creature", atk:3, hp:4, art:"🐍", text:"It is mostly weather.", kw:[] },
  { id:"deep-leviathan",name:"Deep Leviathan",el:"tide", cost:8, kind:"creature", atk:8, hp:9, art:"🐋", text:"Guard. The harbour holds its breath.", kw:["guard"] },
  { id:"healing-rain",  name:"Healing Rain",  el:"tide", cost:2, kind:"spell", art:"🌧️", text:"Restore 6 Health and draw a card.", fx:"heal-draw", amount:6, target:"none" },
  { id:"frost-lock",    name:"Frost Lock",    el:"tide", cost:2, kind:"spell", art:"❄️", text:"Freeze an enemy creature: it skips its next attack.", fx:"freeze", target:"enemy-creature" },
  { id:"thorn-sprite",  name:"Thorn Sprite",  el:"thorn", cost:1, kind:"creature", atk:2, hp:2, art:"🌿", text:"Small, green, unbothered.", kw:[] },
  { id:"bramble-bear",  name:"Bramble Bear",  el:"thorn", cost:4, kind:"creature", atk:4, hp:5, art:"🐻", text:"Guard — enemies must attack it first.", kw:["guard"] },
  { id:"elder-treant",  name:"Elder Treant",  el:"thorn", cost:6, kind:"creature", atk:6, hp:8, art:"🌳", text:"Older than the argument.", kw:[] },
  { id:"wild-growth",   name:"Wild Growth",   el:"thorn", cost:2, kind:"spell", art:"🍃", text:"Give a friendly creature +3/+3.", fx:"buff", amount:3, target:"friendly-creature" },
  { id:"seed-volley",   name:"Seed Volley",   el:"thorn", cost:3, kind:"spell", art:"🌰", text:"Deal 2 damage to two random enemies.", fx:"volley", amount:2, target:"none" },
  { id:"lantern-wisp",  name:"Lantern Wisp",  el:"tide", cost:2, kind:"creature", atk:2, hp:3, art:"🏮", text:"Swift — attacks at once.", kw:["swift"] },
  { id:"storm-drake",   name:"Storm Drake",   el:"ember", cost:4, kind:"creature", atk:5, hp:4, art:"🐉", text:"Thunder, but make it fashion.", kw:[] },
];
let uid = 0;
export function makeCard(defId) {
  const def = CARD_POOL.find(c => c.id === defId);
  return { ...def, kw: [...(def.kw || [])], uid: ++uid, curHp: def.hp, ready: false, frozen: false, justPlayed: false };
}
export function buildDeck(rng, difficulty) {
  const ids = [];
  for (const c of CARD_POOL) { ids.push(c.id, c.id); }
  if (difficulty === "inferno") ids.push("phoenix", "deep-leviathan", "meteor");
  if (difficulty === "story") ids.push("flame-jab", "healing-rain");
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids.map(makeCard);
}
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
