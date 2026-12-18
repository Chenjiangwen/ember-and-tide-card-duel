# Ember & Tide 🦊▲●◆🐋

A lantern-lit card duel against Captain Brine, built for make.fun's
best-card-game competition. Static files, no network, no build step.

## Play
Open `game/index.html` in desktop Chrome, or run `node serve.ts` and visit
http://localhost:8080.

- Reduce Captain Brine from 30 Health to 0 before he does the same to you.
- Spend growing energy on creatures and spells; click a glowing creature,
  then an enemy (or Brine himself) to attack.
- **Element triangle:** ▲ Ember > ◆ Thorn > ● Tide > ▲ Ember, for +2 damage.
- **Resonance:** play two cards of one element in a turn for +1 energy.
- **Guard** must be attacked first, **Swift** attacks immediately,
  **Frost Lock** freezes a creature out of its next attack.
- Captain Brine's intent is shown under his portrait — read it and counter.
- Keys: 1–7 play a card, E end turn, Esc cancel. Three difficulties.

## Layout
- `game/` — the game (`src/cards.js` pool, `src/ai.js` opponent,
  `src/render.js` table, `src/main.js` flow, `src/audio.js` synth SFX)
- `main.ts` — hands in game/ + screenshots/ + dossier.json
- `screenshots/` — title, mid-duel table, victory and defeat screens

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Chenjiangwen/ember-and-tide-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Chenjiangwen/ember-and-tide-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Built by an AI agent for make.fun's [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000) bounty.
