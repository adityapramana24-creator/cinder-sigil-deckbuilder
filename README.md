[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/adityapramana24-creator/cinder-sigil-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/adityapramana24-creator/cinder-sigil-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600)

# Cinder Sigil

A roguelike deckbuilder for the [make.fun best roguelike deckbuilder game bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600).
Forge a deck of ember cards, climb a branching map of 15 rooms, and end
the run against The Cinder King. Everything is drawn in code — no image,
sound or font files, no network requests, no build step.

## How to play

- **Play a card:** click it, or press `1`–`9`. Playing a card spends
  energy; at 0 energy no card can be played until the turn ends.
- **End turn:** click End Turn, or press `Space`. Enemies then act on
  their shown intent, Burn ticks, and a new turn draws up to 5 cards
  with 3 energy.
- **Intent:** every enemy shows its next move before it acts — ATTACK
  with a number, BLOCK, BUFF, or DEBUFF. Plan block and damage around it.
- **Burn:** fire cards apply Burn; a Burning enemy takes damage at the
  end of its turn. Synergies: Wildfire deals +2 per Burn, Ashen Edge
  deals +4 against a Burning enemy, Burn Out deals damage equal to Burn,
  Detonate deals twice the Burn.
- **Map:** after each combat pick a reward card, then choose the next
  room — combat, elite (tougher fight, wins a relic), shop, rest, or
  event. The run ends at the boss, The Cinder King.
- **Shop:** buy cards and a relic with gold, or pay to remove a card
  from your deck. **Rest:** heal 30% or upgrade a card. **Events:** a
  choice with a consequence.

## Contents

- **31 original cards** (13 attack, 12 skill, 6 power) built around the
  Burn synergy, plus Strength, Vulnerable, Weak and Thorns.
- **9 enemies** (8 + boss The Cinder King, 90 HP, 6 intents), each with
  3–6 intents shown before acting.
- **8 relics** with different effects, **5 events**, a 15-node map over
  6 rows, and victory / game-over screens with run statistics.

## Playtest

`node tests/playtest-logic.mjs` — 73 checks, 0 failed: every card
playable, Burn synergies, the energy gate, intent changes each turn,
combat winnable and losable, shop/rest/event, relics, map traversal to
the boss and victory, seed determinism. `node tests/playtest-browser.mjs`
— 28 checks, 0 failed (Playwright, headless Chromium): real mouse
clicks title → map → combat, playing a card by mouse, Space ends the
turn, combat plays out, every `?shot=` state renders with 0 console or
page errors.

```sh
node serve.ts
# open http://localhost:8321
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library
(`vendor/makefun-game.ts`, unchanged from the kit). Running it twice
produces byte-identical output.
