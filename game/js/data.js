// Cinder Sigil — all game data: cards, enemies, relics, events.
// Every card, enemy and relic here is original, written for this game.
// Numbers are the base values; `up` holds the upgraded deltas.
(function (global) {
  var C = (global.Cinder = global.Cinder || {});

  // Card fields:
  //   dmg, hits   attack damage per hit and number of hits
  //   block       block gained   burn  burn stacks applied to the enemy
  //   vuln, weak  debuff stacks   str  strength gained (this combat)
  //   draw, energy, heal, thorns
  //   selfDmg     damage the player takes for playing it
  //   special     id of a rule that needs its own code in logic.js
  //   power       name of the combat-long power it grants
  //   up          deltas applied when the card is upgraded (+)
  var CARDS = [
    // ---- Attacks ----
    { id: 'strike', name: 'Cinder Strike', cost: 1, type: 'attack', icon: 'blade', dmg: 6, text: 'Deal 6 damage.', up: { dmg: 3 } },
    { id: 'ember_slash', name: 'Ember Slash', cost: 1, type: 'attack', icon: 'flame', dmg: 4, burn: 2, text: 'Deal 4 damage. Apply 2 Burn.', up: { dmg: 2, burn: 1 } },
    { id: 'flare', name: 'Flare Burst', cost: 2, type: 'attack', icon: 'flame', dmg: 10, text: 'Deal 10 damage.', up: { dmg: 4 } },
    { id: 'ignite', name: 'Ignite', cost: 1, type: 'attack', icon: 'flame', burn: 5, text: 'Apply 5 Burn.', up: { burn: 2 } },
    { id: 'wildfire', name: 'Wildfire', cost: 2, type: 'attack', icon: 'flame', dmg: 8, special: 'wildfire', text: 'Deal 8 damage. +2 damage for each Burn on the enemy.', up: { dmg: 3, specialBonus: 1 } },
    { id: 'ashen_edge', name: 'Ashen Edge', cost: 1, type: 'attack', icon: 'blade', dmg: 5, special: 'ashen', text: 'Deal 5 damage. +4 damage if the enemy is Burning.', up: { dmg: 3, specialBonus: 2 } },
    { id: 'spark', name: 'Spark Jab', cost: 0, type: 'attack', icon: 'bolt', dmg: 3, text: 'Deal 3 damage.', up: { dmg: 1 } },
    { id: 'immolate', name: 'Immolate', cost: 2, type: 'attack', icon: 'flame', dmg: 14, selfDmg: 3, text: 'Deal 14 damage. Take 3 damage.', up: { dmg: 4, selfDmg: -1 } },
    { id: 'double_tap', name: 'Double Tap', cost: 1, type: 'attack', icon: 'blade', dmg: 3, hits: 2, text: 'Deal 3 damage twice.', up: { dmg: 1 } },
    { id: 'searing', name: 'Searing Lash', cost: 1, type: 'attack', icon: 'blade', dmg: 4, special: 'searing', text: 'Deal 4 damage. Deal 7 instead if the enemy is Vulnerable.', up: { dmg: 2, specialBonus: 3 } },
    { id: 'burn_out', name: 'Burn Out', cost: 1, type: 'attack', icon: 'flame', special: 'burnout', text: 'Deal damage equal to the enemy Burn. Remove all Burn.', up: { specialBonus: 5 } },
    { id: 'detonate', name: 'Detonate', cost: 2, type: 'attack', icon: 'bolt', special: 'detonate', text: 'Deal damage equal to twice the enemy Burn. Remove all Burn.', up: { specialBonus: 6 } },
    { id: 'cinder_fang', name: 'Cinder Fang', cost: 1, type: 'attack', icon: 'blade', dmg: 5, vuln: 1, text: 'Deal 5 damage. Apply 1 Vulnerable.', up: { dmg: 2, vuln: 1 } },
    // ---- Skills ----
    { id: 'guard', name: 'Guard', cost: 1, type: 'skill', icon: 'shield', block: 6, text: 'Gain 6 Block.', up: { block: 3 } },
    { id: 'wall', name: 'Stone Wall', cost: 2, type: 'skill', icon: 'shield', block: 12, text: 'Gain 12 Block.', up: { block: 4 } },
    { id: 'smoke', name: 'Smoke Veil', cost: 1, type: 'skill', icon: 'shield', block: 5, weak: 1, text: 'Gain 5 Block. Apply 1 Weak.', up: { block: 3, weak: 1 } },
    { id: 'focus', name: 'Focus', cost: 1, type: 'skill', icon: 'star', str: 2, text: 'Gain 2 Strength.', up: { str: 1 } },
    { id: 'meditate', name: 'Meditate', cost: 0, type: 'skill', icon: 'eye', draw: 2, text: 'Draw 2 cards.', up: { draw: 1 } },
    { id: 'kindling', name: 'Kindling', cost: 0, type: 'skill', icon: 'flame', energy: 1, draw: 1, text: 'Gain 1 Energy. Draw 1 card.', up: { draw: 1 } },
    { id: 'cauterize', name: 'Cauterize', cost: 1, type: 'skill', icon: 'heart', heal: 5, text: 'Heal 5 HP.', up: { heal: 3 } },
    { id: 'taunt', name: 'Taunt', cost: 1, type: 'skill', icon: 'skull', vuln: 2, text: 'Apply 2 Vulnerable.', up: { vuln: 1 } },
    { id: 'soothe', name: 'Soothe', cost: 1, type: 'skill', icon: 'eye', weak: 2, text: 'Apply 2 Weak.', up: { weak: 1 } },
    { id: 'recycle', name: 'Recycle', cost: 0, type: 'skill', icon: 'star', draw: 1, block: 2, text: 'Draw 1 card. Gain 2 Block.', up: { draw: 1, block: 2 } },
    { id: 'harden', name: 'Harden', cost: 1, type: 'skill', icon: 'shield', block: 4, draw: 1, text: 'Gain 4 Block. Draw 1 card.', up: { block: 2, draw: 1 } },
    { id: 'sigil_ward', name: 'Sigil Ward', cost: 2, type: 'skill', icon: 'shield', block: 10, burn: 3, text: 'Gain 10 Block. Apply 3 Burn.', up: { block: 4, burn: 1 } },
    // ---- Powers (stay for the whole combat) ----
    { id: 'ember_heart', name: 'Ember Heart', cost: 2, type: 'power', icon: 'heart', power: 'strPerTurn', powerAmt: 1, text: 'At the start of your turn, gain 1 Strength.', up: { powerAmt: 1 } },
    { id: 'thorns', name: 'Thorn Sigil', cost: 1, type: 'power', icon: 'shield', power: 'thorns', powerAmt: 3, text: 'Gain 3 Thorns.', up: { powerAmt: 2 } },
    { id: 'flame_aura', name: 'Flame Aura', cost: 2, type: 'power', icon: 'flame', power: 'burnPerTurn', powerAmt: 2, text: 'At the start of your turn, apply 2 Burn.', up: { powerAmt: 1 } },
    { id: 'second_wind', name: 'Second Wind', cost: 1, type: 'power', icon: 'heart', power: 'healPerTurn', powerAmt: 3, text: 'At the start of your turn, heal 3 HP.', up: { powerAmt: 2 } },
    { id: 'adrenaline', name: 'Adrenaline Rush', cost: 1, type: 'power', icon: 'bolt', power: 'energyPerTurn', powerAmt: 1, text: 'At the start of your turn, gain 1 Energy.', up: { drawPerTurn: 1 } },
    { id: 'keen_eye', name: 'Keen Eye', cost: 1, type: 'power', icon: 'eye', power: 'drawPerTurn', powerAmt: 1, text: 'Draw 1 extra card each turn.', up: { powerAmt: 1 } },
  ];

  var CARD_BY_ID = {};
  CARDS.forEach(function (c) {
    CARD_BY_ID[c.id] = c;
  });

  // The starter deck: 10 cards.
  var STARTER_DECK = ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'ember_slash', 'ignite', 'meditate'];

  // ---- Enemies ----
  // intent: { kind, dmg, hits, block, burn, vuln, weak, str }
  //   attack        one hit of dmg
  //   multi         hits hits of dmg each
  //   block         gain block, then attack for dmg (dmg 0 = pure block)
  //   debuff        apply burn / vuln / weak, no damage
  //   buff          gain str
  var ENEMIES = [
    { id: 'ash_rat', name: 'Ash Rat', hp: 26, color: '#8a7a5c', art: 'rat',
      intents: [{ kind: 'attack', dmg: 5 }, { kind: 'attack', dmg: 7 }, { kind: 'block', block: 6, dmg: 3 }] },
    { id: 'cinder_imp', name: 'Cinder Imp', hp: 30, color: '#c94f2e', art: 'imp',
      intents: [{ kind: 'attack', dmg: 6 }, { kind: 'debuff', dmg: 3, burn: 2 }, { kind: 'attack', dmg: 8 }] },
    { id: 'smoke_wisp', name: 'Smoke Wisp', hp: 24, color: '#9aa3ad', art: 'wisp',
      intents: [{ kind: 'multi', dmg: 3, hits: 2 }, { kind: 'block', block: 8, dmg: 0 }, { kind: 'attack', dmg: 5 }] },
    { id: 'coal_golem', name: 'Coal Golem', hp: 44, color: '#4c4c55', art: 'golem',
      intents: [{ kind: 'attack', dmg: 9 }, { kind: 'block', block: 12, dmg: 0 }, { kind: 'attack', dmg: 13 }] },
    { id: 'ember_hound', name: 'Ember Hound', hp: 34, color: '#d97b2b', art: 'hound',
      intents: [{ kind: 'attack', dmg: 6 }, { kind: 'multi', dmg: 4, hits: 2 }, { kind: 'attack', dmg: 9 }] },
    { id: 'rust_knight', name: 'Rust Knight', hp: 40, color: '#a05a2c', art: 'knight',
      intents: [{ kind: 'attack', dmg: 8 }, { kind: 'debuff', vuln: 2 }, { kind: 'block', block: 12, dmg: 4 }] },
    { id: 'plague_moth', name: 'Plague Moth', hp: 28, color: '#7a5a9e', art: 'moth',
      intents: [{ kind: 'debuff', dmg: 5, burn: 3 }, { kind: 'debuff', weak: 2 }, { kind: 'attack', dmg: 7 }] },
    { id: 'flame_acolyte', name: 'Flame Acolyte', hp: 36, color: '#b03a5b', art: 'acolyte',
      intents: [{ kind: 'attack', dmg: 7 }, { kind: 'buff', str: 2 }, { kind: 'attack', dmg: 11 }] },
    { id: 'cinder_king', name: 'The Cinder King', hp: 90, color: '#d8a020', art: 'king', boss: true,
      intents: [{ kind: 'attack', dmg: 12 }, { kind: 'block', block: 15, dmg: 0 }, { kind: 'multi', dmg: 8, hits: 2 }, { kind: 'debuff', dmg: 6, burn: 4 }, { kind: 'buff', str: 3 }, { kind: 'attack', dmg: 16 }] },
  ];

  var ENEMY_BY_ID = {};
  ENEMIES.forEach(function (e) {
    ENEMY_BY_ID[e.id] = e;
  });

  // Elites are tougher versions of two ordinary enemies.
  var ELITES = {
    elite_golem: { base: 'coal_golem', name: 'Elite Coal Golem', hp: 58, dmgBonus: 2 },
    elite_knight: { base: 'rust_knight', name: 'Elite Rust Knight', hp: 52, dmgBonus: 2 },
  };

  // ---- Relics ----
  var RELICS = [
    { id: 'ember_shard', name: 'Ember Shard', price: 150, text: 'At the start of combat, apply 3 Burn to the enemy.' },
    { id: 'stone_heart', name: 'Stone Heart', price: 150, text: 'Gain 8 Max HP. Heal 8 HP.' },
    { id: 'gold_coin', name: 'Gilded Coin', price: 150, text: 'Gain 12 extra gold after each combat.' },
    { id: 'swift_boots', name: 'Swift Boots', price: 150, text: 'Draw 1 extra card on the first turn of combat.' },
    { id: 'iron_plate', name: 'Iron Plate', price: 150, text: 'Start each combat with 6 Block.' },
    { id: 'cinder_charm', name: 'Cinder Charm', price: 150, text: 'Heal 2 HP after each combat.' },
    { id: 'whetstone', name: 'Whetstone', price: 150, text: 'Your first attack each turn deals +3 damage.' },
    { id: 'blood_vial', name: 'Blood Vial', price: 150, text: 'Heal 2 HP at the start of your turn while below half HP.' },
  ];

  var RELIC_BY_ID = {};
  RELICS.forEach(function (r) {
    RELIC_BY_ID[r.id] = r;
  });

  // ---- Events ----
  // choice.apply is a key handled by logic.js; choice.cost is gold, choice.loseMaxHp is max-HP loss.
  var EVENTS = [
    { id: 'merchant', title: 'Wandering Merchant', text: 'A hooded merchant opens a case of glowing relics. "One only. Thirty gold. No refunds."',
      choices: [
        { label: 'Buy a relic — 30 gold', sub: 'Gain a random relic.', apply: 'buy_relic', cost: 30 },
        { label: 'Walk away', sub: 'Nothing happens.', apply: 'leave' },
      ] },
    { id: 'shrine', title: 'Cursed Shrine', text: 'A black sigil pulses on the stone. It offers gold for a piece of your life.',
      choices: [
        { label: 'Offer blood', sub: 'Lose 6 Max HP. Gain 120 gold.', apply: 'blood_gold', loseMaxHp: 6, gold: 120 },
        { label: 'Leave it alone', sub: 'Nothing happens.', apply: 'leave' },
      ] },
    { id: 'fountain', title: 'Ember Fountain', text: 'Warm water glows orange in a cracked basin. It smells of ash and honey.',
      choices: [
        { label: 'Drink deeply', sub: 'Heal 12 HP.', apply: 'heal', heal: 12 },
        { label: 'Bottle the water', sub: 'Gain a random card.', apply: 'gain_card' },
        { label: 'Walk away', sub: 'Nothing happens.', apply: 'leave' },
      ] },
    { id: 'duelist', title: 'Old Duelist', text: 'A scarred duelist blocks the path. "Beat me and the sigil is yours. Lose and you limp away."',
      choices: [
        { label: 'Fight the duelist', sub: 'Elite combat. Win: gain a relic.', apply: 'fight_duelist' },
        { label: 'Step aside', sub: 'Nothing happens.', apply: 'leave' },
      ] },
    { id: 'puzzle', title: 'Sigil Puzzle', text: 'Nine ember tiles slide on a stone slab. One arrangement opens a hidden cache.',
      choices: [
        { label: 'Solve the puzzle', sub: 'Gain 40 gold.', apply: 'gold', gold: 40 },
        { label: 'Force it open', sub: 'Take 8 damage. Gain a random card.', apply: 'hurt_card', selfDmg: 8 },
        { label: 'Walk away', sub: 'Nothing happens.', apply: 'leave' },
      ] },
  ];

  C.CARDS = CARDS;
  C.CARD_BY_ID = CARD_BY_ID;
  C.STARTER_DECK = STARTER_DECK;
  C.ENEMIES = ENEMIES;
  C.ENEMY_BY_ID = ENEMY_BY_ID;
  C.ELITES = ELITES;
  C.RELICS = RELICS;
  C.RELIC_BY_ID = RELIC_BY_ID;
  C.EVENTS = EVENTS;
})(typeof window !== 'undefined' ? window : globalThis);
