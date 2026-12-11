// Cinder Sigil — game logic. No DOM, no canvas, no network: pure state
// transitions over a run object, so the same code can be driven by the
// browser UI and by the automated playtest in Node.
(function (global) {
  var C = (global.Cinder = global.Cinder || {});
  var CARDS = C.CARDS;
  var CARD_BY_ID = C.CARD_BY_ID;
  var ENEMY_BY_ID = C.ENEMY_BY_ID;
  var ELITES = C.ELITES;
  var RELICS = C.RELICS;
  var RELIC_BY_ID = C.RELIC_BY_ID;
  var EVENTS = C.EVENTS;

  // ---- small helpers ----

  // Effective value of a numeric card field, with the upgrade delta applied.
  function cardVal(inst, key) {
    var def = CARD_BY_ID[inst.id];
    var base = def[key] || 0;
    if (inst.up && def.up && def.up[key]) base += def.up[key];
    return base;
  }

  function hasRelic(run, id) {
    return run.relics.indexOf(id) >= 0;
  }

  function randomCardId(rng) {
    return CARDS[rng.int(CARDS.length)].id;
  }

  function unownedRelic(rng, owned) {
    var pool = RELICS.filter(function (r) {
      return owned.indexOf(r.id) < 0;
    });
    if (pool.length === 0) return null;
    return rng.pick(pool).id;
  }

  // ---- map ----

  function buildMap(rng) {
    // Rows run bottom (row 0, the start) to top (row 5, the boss).
    // 15 nodes total; the run ends at the boss.
    var rows = [
      [{ type: 'combat' }, { type: 'combat' }, { type: 'combat' }],
      [{ type: 'combat' }, { type: 'event' }, { type: 'combat' }],
      [{ type: 'combat' }, { type: 'shop' }, { type: 'rest' }],
      [{ type: 'elite' }, { type: 'combat' }, { type: 'elite' }],
      [{ type: 'rest' }, { type: 'shop' }],
      [{ type: 'boss' }],
    ];
    var ys = [600, 510, 420, 330, 240, 130];
    var xs3 = [340, 640, 940];
    var xs2 = [440, 840];
    rows.forEach(function (row, r) {
      row.forEach(function (node, i) {
        node.row = r;
        node.idx = i;
        node.y = ys[r];
        node.x = row.length === 3 ? xs3[i] : row.length === 2 ? xs2[i] : 640;
      });
    });
    return { rows: rows };
  }

  // ---- run ----

  function newRun(seed) {
    var rng = C.makeRng(seed);
    var deck = C.STARTER_DECK.map(function (id) {
      return { id: id, up: false };
    });
    return {
      seed: seed,
      rng: rng,
      hp: 70,
      maxHp: 70,
      gold: 0,
      deck: deck,
      relics: [],
      map: buildMap(rng),
      row: -1,
      nodeIdx: -1,
      floor: 0,
      screen: 'map',
      combat: null,
      shop: null,
      event: null,
      reward: null,
      log: [],
      stats: { turns: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, kills: 0, combatsWon: 0 },
    };
  }

  function note(run, text) {
    run.log.push(text);
    if (run.log.length > 6) run.log.shift();
  }

  // ---- combat ----

  function pickCombatEnemy(run) {
    // Early rows use the three weakest enemies; later rows use the full pool.
    var pool = run.row <= 0 ? ['ash_rat', 'cinder_imp', 'smoke_wisp'] : ['ash_rat', 'cinder_imp', 'smoke_wisp', 'coal_golem', 'ember_hound', 'rust_knight', 'plague_moth', 'flame_acolyte'];
    return run.rng.pick(pool);
  }

  function chooseIntent(combat, rng) {
    var list = combat.intents;
    if (list.length === 1) return list[0];
    var options = list.filter(function (it) {
      return it !== combat.intent;
    });
    return rng.pick(options);
  }

  function startCombat(run, enemyId, elite) {
    var eliteDef = elite ? ELITES[enemyId] : null;
    var def = ENEMY_BY_ID[eliteDef ? eliteDef.base : enemyId];
    var hp = eliteDef ? eliteDef.hp : def.hp;
    var combat = {
      enemyId: enemyId,
      enemyName: eliteDef ? eliteDef.name : def.name,
      hp: hp,
      maxHp: hp,
      block: 0,
      str: 0,
      burn: 0,
      vuln: 0,
      weak: 0,
      elite: !!elite,
      boss: !!def.boss,
      dmgBonus: eliteDef ? eliteDef.dmgBonus : 0,
      color: def.color,
      art: def.art,
      intents: def.intents,
      intent: null,
      turn: 1,
      energy: 3,
      maxEnergy: 3,
      blockPlayer: 0,
      strength: 0,
      thorns: 0,
      burnOnPlayer: 0,
      vulnOnPlayer: 0,
      weakOnPlayer: 0,
      powers: { strPerTurn: 0, burnPerTurn: 0, healPerTurn: 0, energyPerTurn: 0, drawPerTurn: 0 },
      powersActive: [],
      hand: [],
      drawPile: [],
      discardPile: [],
      firstAttackDone: false,
      over: false,
      won: false,
    };
    combat.intent = chooseIntent(combat, run.rng);
    run.combat = combat;
    run.screen = 'combat';
    combat.drawPile = run.rng.shuffle(run.deck);
    var drawN = 5 + (hasRelic(run, 'swift_boots') ? 1 : 0);
    drawCards(run, drawN);
    if (hasRelic(run, 'ember_shard')) {
      combat.burn += 3;
      note(run, 'Ember Shard burns the enemy for 3.');
    }
    if (hasRelic(run, 'iron_plate')) {
      combat.blockPlayer += 6;
      note(run, 'Iron Plate grants 6 Block.');
    }
    return combat;
  }

  function drawCards(run, n) {
    var c = run.combat;
    for (var i = 0; i < n; i++) {
      if (c.drawPile.length === 0) {
        if (c.discardPile.length === 0) break;
        c.drawPile = run.rng.shuffle(c.discardPile);
        c.discardPile = [];
      }
      c.hand.push(c.drawPile.pop());
    }
  }

  // Damage to the enemy: block absorbs first, the rest hits HP.
  // Returns the HP damage actually dealt (for stats).
  function damageEnemy(run, amount) {
    var c = run.combat;
    var blocked = Math.min(c.block, amount);
    c.block -= blocked;
    var hpDmg = amount - blocked;
    c.hp -= hpDmg;
    run.stats.damageDealt += hpDmg;
    return hpDmg;
  }

  // Damage to the player: block absorbs first (vulnerable raises it first).
  function damagePlayer(run, amount) {
    var c = run.combat;
    if (c && c.vulnOnPlayer > 0) amount = Math.floor(amount * 1.5);
    var blocked = c ? Math.min(c.blockPlayer, amount) : 0;
    if (c) c.blockPlayer -= blocked;
    run.hp -= amount - blocked;
    return amount - blocked;
  }

  // Direct HP loss that ignores block (burn ticks, card costs).
  function loseHp(run, amount) {
    run.hp -= amount;
    return amount;
  }

  function playCard(run, handIdx) {
    var c = run.combat;
    if (!c || c.over || run.screen !== 'combat') return { ok: false, reason: 'no combat' };
    var card = c.hand[handIdx];
    if (!card) return { ok: false, reason: 'no card' };
    var def = CARD_BY_ID[card.id];
    if (c.energy < def.cost) return { ok: false, reason: 'not enough energy' };
    c.energy -= def.cost;
    c.hand.splice(handIdx, 1);
    run.stats.cardsPlayed++;
    var events = applyCard(run, card, def);
    if (def.type === 'power') {
      c.powersActive.push(card.id);
    } else {
      c.discardPile.push(card);
    }
    if (c.hp <= 0) {
      winCombat(run);
      return { ok: true, events: events, killed: true };
    }
    return { ok: true, events: events };
  }

  function attackDamage(run, def, card) {
    var c = run.combat;
    var dmg = 0;
    if (def.special === 'wildfire') {
      var per = 2 + (card.up && def.up && def.up.specialBonus ? def.up.specialBonus : 0);
      dmg = cardVal(card, 'dmg') + per * c.burn;
    } else if (def.special === 'ashen') {
      var bonus = c.burn > 0 ? 4 + (card.up && def.up && def.up.specialBonus ? def.up.specialBonus : 0) : 0;
      dmg = cardVal(card, 'dmg') + bonus;
    } else if (def.special === 'searing') {
      dmg = c.vuln > 0 ? 7 + (card.up && def.up && def.up.specialBonus ? def.up.specialBonus : 0) : cardVal(card, 'dmg');
    } else if (def.special === 'burnout') {
      dmg = c.burn + (card.up && def.up && def.up.specialBonus ? def.up.specialBonus : 0);
      c.burn = 0;
    } else if (def.special === 'detonate') {
      dmg = c.burn * 2 + (card.up && def.up && def.up.specialBonus ? def.up.specialBonus : 0);
      c.burn = 0;
    } else {
      dmg = cardVal(card, 'dmg');
    }
    dmg += c.strength;
    if (hasRelic(run, 'whetstone') && !c.firstAttackDone) dmg += 3;
    if (c.vuln > 0) dmg = Math.floor(dmg * 1.5);
    return Math.max(0, dmg);
  }

  function applyCard(run, card, def) {
    var c = run.combat;
    var events = [];
    if (def.type === 'attack') {
      var hits = def.hits || 1;
      var dmg = attackDamage(run, def, card);
      c.firstAttackDone = true;
      // A zero-damage attack (Ignite, or Burn Out with no Burn) lands no
      // hit and floats no number; its burn/debuff below still applies.
      if (dmg > 0) {
        for (var h = 0; h < hits; h++) {
          var dealt = damageEnemy(run, dmg);
          events.push({ type: 'damage', amount: dmg, blocked: dmg - dealt, target: 'enemy' });
          if (c.hp <= 0) break;
        }
      }
    }
    if (cardVal(card, 'burn') > 0) {
      c.burn += cardVal(card, 'burn');
      events.push({ type: 'burn', amount: cardVal(card, 'burn'), target: 'enemy' });
    }
    if (cardVal(card, 'vuln') > 0) {
      c.vuln += cardVal(card, 'vuln');
      events.push({ type: 'vuln', amount: cardVal(card, 'vuln'), target: 'enemy' });
    }
    if (cardVal(card, 'weak') > 0) {
      c.weak += cardVal(card, 'weak');
      events.push({ type: 'weak', amount: cardVal(card, 'weak'), target: 'enemy' });
    }
    if (cardVal(card, 'block') > 0) {
      c.blockPlayer += cardVal(card, 'block');
      events.push({ type: 'block', amount: cardVal(card, 'block'), target: 'player' });
    }
    if (cardVal(card, 'str') > 0) {
      c.strength += cardVal(card, 'str');
      events.push({ type: 'strength', amount: cardVal(card, 'str'), target: 'player' });
    }
    if (cardVal(card, 'draw') > 0) drawCards(run, cardVal(card, 'draw'));
    if (cardVal(card, 'energy') > 0) c.energy += cardVal(card, 'energy');
    if (cardVal(card, 'heal') > 0) {
      var healed = Math.min(run.maxHp - run.hp, cardVal(card, 'heal'));
      run.hp += healed;
      events.push({ type: 'heal', amount: healed, target: 'player' });
    }
    if (cardVal(card, 'selfDmg') > 0) {
      loseHp(run, cardVal(card, 'selfDmg'));
      events.push({ type: 'self', amount: cardVal(card, 'selfDmg'), target: 'player' });
    }
    if (def.type === 'power') {
      var amt = cardVal(card, 'powerAmt');
      if (def.power === 'thorns') {
        c.thorns += amt;
      } else {
        c.powers[def.power] = (c.powers[def.power] || 0) + amt;
      }
      if (def.id === 'adrenaline' && card.up) c.powers.drawPerTurn += 1;
      events.push({ type: 'power', amount: amt, target: 'player', power: def.power });
    }
    return events;
  }

  function enemyAttack(run, intent) {
    var c = run.combat;
    var hits = intent.hits || 1;
    var dmg = (intent.dmg || 0) + (c.dmgBonus || 0) + c.str;
    if (c.weak > 0) dmg = Math.floor(dmg * 0.75);
    var total = 0;
    for (var i = 0; i < hits; i++) {
      total += damagePlayer(run, Math.max(0, dmg));
      if (run.hp <= 0) break;
    }
    // Thorns bite back whenever the enemy attacks.
    if (c.thorns > 0 && total > 0) {
      var dealt = damageEnemy(run, c.thorns);
      void dealt;
    }
    return total;
  }

  function resolveIntent(run) {
    var c = run.combat;
    var it = c.intent;
    if (!it) return;
    if (it.kind === 'attack' || it.kind === 'multi') {
      enemyAttack(run, it);
    } else if (it.kind === 'block') {
      c.block += it.block || 0;
      if (it.dmg) enemyAttack(run, it);
    } else if (it.kind === 'debuff') {
      if (it.dmg) damagePlayer(run, it.dmg);
      if (it.burn) c.burnOnPlayer += it.burn;
      if (it.vuln) c.vulnOnPlayer += it.vuln;
      if (it.weak) c.weakOnPlayer += it.weak;
    } else if (it.kind === 'buff') {
      c.str += it.str || 0;
    }
  }

  function burnTickEnemy(run) {
    var c = run.combat;
    if (c.burn > 0) {
      var dmg = c.burn;
      c.hp -= dmg;
      run.stats.damageDealt += dmg;
      c.burn = Math.max(0, c.burn - 1);
      return dmg;
    }
    return 0;
  }

  function endTurn(run) {
    var c = run.combat;
    if (!c || c.over || run.screen !== 'combat') return { ok: false, reason: 'no combat' };
    run.stats.turns++;
    // The enemy's turn: burn ticks, then it acts on its intent.
    burnTickEnemy(run);
    if (c.hp <= 0) {
      winCombat(run);
      return { ok: true, won: true };
    }
    resolveIntent(run);
    if (run.hp <= 0) {
      loseCombat(run);
      return { ok: true, lost: true };
    }
    if (c.hp <= 0) {
      winCombat(run);
      return { ok: true, won: true };
    }
    // Debuffs wear off by one at the end of the round.
    c.vuln = Math.max(0, c.vuln - 1);
    c.weak = Math.max(0, c.weak - 1);
    c.vulnOnPlayer = Math.max(0, c.vulnOnPlayer - 1);
    c.weakOnPlayer = Math.max(0, c.weakOnPlayer - 1);
    // The player's new turn.
    c.turn++;
    c.blockPlayer = 0;
    c.firstAttackDone = false;
    c.energy = c.maxEnergy + (c.powers.energyPerTurn || 0);
    c.strength += c.powers.strPerTurn || 0;
    if (c.powers.burnPerTurn) c.burn += c.powers.burnPerTurn;
    if (c.powers.healPerTurn) run.hp = Math.min(run.maxHp, run.hp + c.powers.healPerTurn);
    if (hasRelic(run, 'blood_vial') && run.hp < run.maxHp / 2) run.hp = Math.min(run.maxHp, run.hp + 2);
    // The player's own burn ticks at the start of the turn.
    if (c.burnOnPlayer > 0) {
      loseHp(run, c.burnOnPlayer);
      c.burnOnPlayer = Math.max(0, c.burnOnPlayer - 1);
      if (run.hp <= 0) {
        loseCombat(run);
        return { ok: true, lost: true };
      }
    }
    // Discard the old hand, draw a fresh one.
    c.discardPile = c.discardPile.concat(c.hand);
    c.hand = [];
    drawCards(run, 5 + (c.powers.drawPerTurn || 0));
    c.intent = chooseIntent(c, run.rng);
    return { ok: true };
  }

  function winCombat(run) {
    var c = run.combat;
    c.over = true;
    c.won = true;
    run.stats.kills++;
    run.stats.combatsWon++;
    var gold = c.boss ? 0 : c.elite ? 45 + run.rng.int(15) : 18 + run.rng.int(12);
    if (hasRelic(run, 'gold_coin')) gold += 12;
    run.gold += gold;
    run.stats.goldEarned += gold;
    if (hasRelic(run, 'cinder_charm')) run.hp = Math.min(run.maxHp, run.hp + 2);
    if (c.boss) {
      run.screen = 'victory';
      run.combat = null;
      return;
    }
    var relicNote = null;
    if (c.elite) {
      var relic = unownedRelic(run.rng, run.relics);
      if (relic) {
        run.relics.push(relic);
        applyRelicOnGain(run, relic);
        relicNote = relic;
      }
    }
    var picks = [];
    var seen = {};
    while (picks.length < 3) {
      var id = randomCardId(run.rng);
      if (seen[id]) continue;
      seen[id] = true;
      picks.push(id);
    }
    run.reward = { cards: picks, gold: gold, relic: relicNote };
    run.combat = null;
    run.screen = 'reward';
  }

  function loseCombat(run) {
    var c = run.combat;
    if (c) {
      c.over = true;
      c.won = false;
    }
    run.combat = null;
    run.screen = 'gameover';
  }

  function applyRelicOnGain(run, relicId) {
    if (relicId === 'stone_heart') {
      run.maxHp += 8;
      run.hp = Math.min(run.maxHp, run.hp + 8);
    }
  }

  // ---- map travel ----

  function chooseNode(run, rowIdx, nodeIdx) {
    if (run.screen !== 'map') return { ok: false, reason: 'not on map' };
    if (rowIdx !== run.row + 1) return { ok: false, reason: 'not the next row' };
    var row = run.map.rows[rowIdx];
    if (!row || !row[nodeIdx]) return { ok: false, reason: 'no node' };
    var node = row[nodeIdx];
    run.row = rowIdx;
    run.nodeIdx = nodeIdx;
    run.floor++;
    if (node.type === 'combat') {
      startCombat(run, pickCombatEnemy(run), false);
    } else if (node.type === 'elite') {
      startCombat(run, run.rng.pick(['elite_golem', 'elite_knight']), true);
    } else if (node.type === 'boss') {
      startCombat(run, 'cinder_king', false);
    } else if (node.type === 'shop') {
      buildShop(run);
      run.screen = 'shop';
    } else if (node.type === 'rest') {
      run.screen = 'rest';
    } else if (node.type === 'event') {
      run.event = run.rng.pick(EVENTS);
      run.screen = 'event';
    }
    return { ok: true, node: node };
  }

  // ---- shop ----

  function buildShop(run) {
    var cards = [];
    var seen = {};
    while (cards.length < 4) {
      var id = randomCardId(run.rng);
      if (seen[id]) continue;
      seen[id] = true;
      var def = CARD_BY_ID[id];
      cards.push({ id: id, price: 40 + def.cost * 10 + run.rng.int(16), sold: false });
    }
    var relic = unownedRelic(run.rng, run.relics);
    run.shop = { cards: cards, relic: relic, relicPrice: 150, removePrice: 75 };
  }

  function buyShopCard(run, i) {
    var s = run.shop;
    if (!s || !s.cards[i] || s.cards[i].sold) return { ok: false, reason: 'not for sale' };
    if (run.gold < s.cards[i].price) return { ok: false, reason: 'not enough gold' };
    run.gold -= s.cards[i].price;
    run.deck.push({ id: s.cards[i].id, up: false });
    s.cards[i].sold = true;
    return { ok: true };
  }

  function buyShopRelic(run) {
    var s = run.shop;
    if (!s || !s.relic) return { ok: false, reason: 'no relic' };
    if (run.gold < s.relicPrice) return { ok: false, reason: 'not enough gold' };
    run.gold -= s.relicPrice;
    run.relics.push(s.relic);
    applyRelicOnGain(run, s.relic);
    s.relic = null;
    return { ok: true };
  }

  function buyRemoveCard(run, deckIdx) {
    var s = run.shop;
    if (!s) return { ok: false, reason: 'no shop' };
    if (run.gold < s.removePrice) return { ok: false, reason: 'not enough gold' };
    if (!run.deck[deckIdx]) return { ok: false, reason: 'no card' };
    run.gold -= s.removePrice;
    run.deck.splice(deckIdx, 1);
    return { ok: true };
  }

  function leaveShop(run) {
    run.shop = null;
    run.screen = 'map';
  }

  // ---- rest ----

  function restHeal(run) {
    if (run.screen !== 'rest') return { ok: false, reason: 'not resting' };
    run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
    run.screen = 'map';
    return { ok: true };
  }

  function restUpgrade(run, deckIdx) {
    if (run.screen !== 'rest') return { ok: false, reason: 'not resting' };
    var card = run.deck[deckIdx];
    if (!card || card.up) return { ok: false, reason: 'no card' };
    card.up = true;
    run.screen = 'map';
    return { ok: true };
  }

  // ---- events ----

  function eventChoice(run, choiceIdx) {
    var ev = run.event;
    if (!ev || run.screen !== 'event') return { ok: false, reason: 'no event' };
    var choice = ev.choices[choiceIdx];
    if (!choice) return { ok: false, reason: 'no choice' };
    var apply = choice.apply;
    if (apply === 'leave') {
      // Nothing happens.
    } else if (apply === 'buy_relic') {
      if (run.gold < (choice.cost || 0)) return { ok: false, reason: 'not enough gold' };
      run.gold -= choice.cost;
      var relic = unownedRelic(run.rng, run.relics);
      if (relic) {
        run.relics.push(relic);
        applyRelicOnGain(run, relic);
      }
    } else if (apply === 'blood_gold') {
      run.maxHp = Math.max(1, run.maxHp - (choice.loseMaxHp || 0));
      run.hp = Math.min(run.hp, run.maxHp);
      run.gold += choice.gold || 0;
    } else if (apply === 'heal') {
      run.hp = Math.min(run.maxHp, run.hp + (choice.heal || 0));
    } else if (apply === 'gain_card') {
      run.deck.push({ id: randomCardId(run.rng), up: false });
    } else if (apply === 'gold') {
      run.gold += choice.gold || 0;
    } else if (apply === 'hurt_card') {
      loseHp(run, choice.selfDmg || 0);
      run.deck.push({ id: randomCardId(run.rng), up: false });
      if (run.hp <= 0) {
        run.event = null;
        run.screen = 'gameover';
        return { ok: true };
      }
    } else if (apply === 'fight_duelist') {
      run.event = null;
      startCombat(run, run.rng.pick(['elite_golem', 'elite_knight']), true);
      return { ok: true, fought: true };
    }
    run.event = null;
    run.screen = 'map';
    return { ok: true };
  }

  // ---- rewards ----

  function pickReward(run, cardId) {
    if (run.screen !== 'reward' || !run.reward) return { ok: false, reason: 'no reward' };
    if (cardId) run.deck.push({ id: cardId, up: false });
    run.reward = null;
    run.screen = 'map';
    return { ok: true };
  }

  // ---- text helpers for the UI ----

  function intentLabel(intent) {
    if (!intent) return { kind: '—', num: '' };
    if (intent.kind === 'attack') return { kind: 'ATTACK', num: String(intent.dmg) };
    if (intent.kind === 'multi') return { kind: 'ATTACK ×' + (intent.hits || 2), num: String(intent.dmg) };
    if (intent.kind === 'block') return { kind: intent.dmg ? 'BLOCK + ATTACK' : 'BLOCK', num: intent.dmg ? String(intent.dmg) : String(intent.block) };
    if (intent.kind === 'debuff') return { kind: intent.dmg ? 'ATTACK + CURSE' : 'CURSE', num: intent.dmg ? String(intent.dmg) : '!' };
    if (intent.kind === 'buff') return { kind: 'POWER UP', num: '+' + String(intent.str || 0) };
    return { kind: intent.kind.toUpperCase(), num: '' };
  }

  function cardText(inst) {
    var def = CARD_BY_ID[inst.id];
    var text = def.text;
    if (!inst.up) return text;
    // Upgraded text: recompute the numbers from the upgraded values.
    var up = def.up || {};
    var num = function (key, base) {
      return String(base + (up[key] || 0));
    };
    switch (def.id) {
      case 'strike': return 'Deal ' + num('dmg', 6) + ' damage.';
      case 'ember_slash': return 'Deal ' + num('dmg', 4) + ' damage. Apply ' + num('burn', 2) + ' Burn.';
      case 'flare': return 'Deal ' + num('dmg', 10) + ' damage.';
      case 'ignite': return 'Apply ' + num('burn', 5) + ' Burn.';
      case 'wildfire': return 'Deal ' + num('dmg', 8) + ' damage. +' + (2 + (up.specialBonus || 0)) + ' damage for each Burn on the enemy.';
      case 'ashen_edge': return 'Deal ' + num('dmg', 5) + ' damage. +' + (4 + (up.specialBonus || 0)) + ' damage if the enemy is Burning.';
      case 'spark': return 'Deal ' + num('dmg', 3) + ' damage.';
      case 'immolate': return 'Deal ' + num('dmg', 14) + ' damage. Take ' + (3 + (up.selfDmg || 0)) + ' damage.';
      case 'double_tap': return 'Deal ' + num('dmg', 3) + ' damage twice.';
      case 'searing': return 'Deal ' + num('dmg', 4) + ' damage. Deal ' + (7 + (up.specialBonus || 0)) + ' instead if the enemy is Vulnerable.';
      case 'burn_out': return 'Deal damage equal to the enemy Burn' + (up.specialBonus ? ' + ' + up.specialBonus : '') + '. Remove all Burn.';
      case 'detonate': return 'Deal damage equal to twice the enemy Burn' + (up.specialBonus ? ' + ' + up.specialBonus : '') + '. Remove all Burn.';
      case 'cinder_fang': return 'Deal ' + num('dmg', 5) + ' damage. Apply ' + num('vuln', 1) + ' Vulnerable.';
      case 'guard': return 'Gain ' + num('block', 6) + ' Block.';
      case 'wall': return 'Gain ' + num('block', 12) + ' Block.';
      case 'smoke': return 'Gain ' + num('block', 5) + ' Block. Apply ' + num('weak', 1) + ' Weak.';
      case 'focus': return 'Gain ' + num('str', 2) + ' Strength.';
      case 'meditate': return 'Draw ' + num('draw', 2) + ' cards.';
      case 'kindling': return 'Gain 1 Energy. Draw ' + num('draw', 1) + ' card' + (num('draw', 1) === '2' ? 's' : '') + '.';
      case 'cauterize': return 'Heal ' + num('heal', 5) + ' HP.';
      case 'taunt': return 'Apply ' + num('vuln', 2) + ' Vulnerable.';
      case 'soothe': return 'Apply ' + num('weak', 2) + ' Weak.';
      case 'recycle': return 'Draw ' + num('draw', 1) + ' card' + (num('draw', 1) === '2' ? 's' : '') + '. Gain ' + num('block', 2) + ' Block.';
      case 'harden': return 'Gain ' + num('block', 4) + ' Block. Draw ' + num('draw', 1) + ' card' + (num('draw', 1) === '2' ? 's' : '') + '.';
      case 'sigil_ward': return 'Gain ' + num('block', 10) + ' Block. Apply ' + num('burn', 3) + ' Burn.';
      case 'ember_heart': return 'At the start of your turn, gain ' + num('powerAmt', 1) + ' Strength.';
      case 'thorns': return 'Gain ' + num('powerAmt', 3) + ' Thorns.';
      case 'flame_aura': return 'At the start of your turn, apply ' + num('powerAmt', 2) + ' Burn.';
      case 'second_wind': return 'At the start of your turn, heal ' + num('powerAmt', 3) + ' HP.';
      case 'adrenaline': return 'At the start of your turn, gain 1 Energy.' + (up.drawPerTurn ? ' Draw 1 card.' : '');
      case 'keen_eye': return 'Draw ' + num('powerAmt', 1) + ' extra card each turn.';
      default: return text;
    }
  }

  C.cardVal = cardVal;
  C.hasRelic = hasRelic;
  C.newRun = newRun;
  C.buildMap = buildMap;
  C.startCombat = startCombat;
  C.drawCards = drawCards;
  C.playCard = playCard;
  C.endTurn = endTurn;
  C.chooseNode = chooseNode;
  C.pickCombatEnemy = pickCombatEnemy;
  C.buyShopCard = buyShopCard;
  C.buyShopRelic = buyShopRelic;
  C.buyRemoveCard = buyRemoveCard;
  C.leaveShop = leaveShop;
  C.restHeal = restHeal;
  C.restUpgrade = restUpgrade;
  C.eventChoice = eventChoice;
  C.pickReward = pickReward;
  C.intentLabel = intentLabel;
  C.cardText = cardText;
  C.unownedRelic = unownedRelic;
  C.randomCardId = randomCardId;
  C.applyRelicOnGain = applyRelicOnGain;
  C.note = note;
})(typeof window !== 'undefined' ? window : globalThis);
