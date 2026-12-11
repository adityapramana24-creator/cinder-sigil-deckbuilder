// Cinder Sigil — bootstrap: canvas, game loop, and the screenshot mode.
// ?shot=combat|map|shop|rest|event|victory|gameover builds a real game
// state with a fixed seed through the same functions the player uses,
// so screenshots are true renders of the running game.
(function (global) {
  var C = (global.Cinder = global.Cinder || {});

  function setupShot(G, shot) {
    var seed = 1337;
    var run = C.newRun(seed);
    G.run = run;
    if (shot === 'map') {
      // Fresh run: the map is the first screen.
    } else if (shot === 'combat') {
      C.chooseNode(run, 0, 0);
      // Play a block skill first, then an attack, so the cover shows
      // Block gained, energy spent, and a damage number mid-flight.
      var c = run.combat;
      var guardIdx = -1;
      var attackIdx = -1;
      c.hand.forEach(function (card, i) {
        if (card.id === 'guard' && guardIdx < 0) guardIdx = i;
        if (C.CARD_BY_ID[card.id].type === 'attack' && attackIdx < 0) attackIdx = i;
      });
      if (guardIdx >= 0) C.playCardAt(G, guardIdx);
      c = run.combat;
      attackIdx = -1;
      c.hand.forEach(function (card, i) {
        var def = C.CARD_BY_ID[card.id];
        if (def.type === 'attack' && (def.dmg || 0) > 0 && attackIdx < 0) attackIdx = i;
      });
      if (attackIdx >= 0) C.playCardAt(G, attackIdx);
    } else if (shot === 'shop') {
      run.row = 1;
      C.chooseNode(run, 2, 1);
      run.gold = 220;
    } else if (shot === 'rest') {
      run.row = 1;
      C.chooseNode(run, 2, 2);
    } else if (shot === 'event') {
      run.row = 0;
      C.chooseNode(run, 1, 1);
    } else if (shot === 'victory') {
      run.stats.combatsWon = 6;
      run.stats.cardsPlayed = 47;
      run.stats.damageDealt = 312;
      run.stats.goldEarned = 148;
      run.floor = 6;
      run.gold = 96;
      run.relics = ['ember_shard', 'iron_plate'];
      run.screen = 'victory';
    } else if (shot === 'gameover') {
      run.stats.combatsWon = 2;
      run.stats.cardsPlayed = 19;
      run.stats.damageDealt = 88;
      run.stats.goldEarned = 41;
      run.floor = 3;
      run.screen = 'gameover';
    }
    // Signal the screenshot driver that the frame is ready.
    setTimeout(function () {
      global.__shotReady = true;
    }, 450);
  }

  function boot() {
    var canvas = document.getElementById('game');
    var ctx = canvas.getContext('2d');
    var G = {
      canvas: canvas,
      ctx: ctx,
      run: null,
      hit: [],
      hoverCard: -1,
      removeMode: false,
      upgradeMode: false,
      anim: { floats: [], flies: [] },
      handRects: [],
    };
    global.CinderGame = G;
    C.attachInput(G);
    var params = new URLSearchParams(global.location.search);
    var shot = params.get('shot');
    if (shot) {
      try {
        setupShot(G, shot);
      } catch (err) {
        global.__shotError = String(err && err.message ? err.message : err);
      }
    }
    var last = 0;
    function frame(t) {
      if (!last) last = t;
      C.render(ctx, G, t);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    // Debug hooks for the automated playtest (harmless in normal play).
    global.CinderDebug = {
      state: function () {
        var run = G.run;
        if (!run) return { screen: 'title' };
        var c = run.combat;
        return {
          screen: run.screen,
          hp: run.hp,
          maxHp: run.maxHp,
          gold: run.gold,
          deck: run.deck.length,
          relics: run.relics.slice(),
          floor: run.floor,
          row: run.row,
          combat: c ? { enemy: c.enemyName, enemyHp: c.hp, turn: c.turn, energy: c.energy, hand: c.hand.length, drawPile: c.drawPile.length, intent: C.intentLabel(c.intent) } : null,
          shop: run.shop ? { cards: run.shop.cards.length, relic: run.shop.relic } : null,
          event: run.event ? run.event.id : null,
          reward: run.reward ? run.reward.cards.slice() : null,
        };
      },
      hits: function () {
        return G.hit.map(function (h) {
          return { x: h.x, y: h.y, w: h.w, h: h.h, action: h.action, arg: h.arg === undefined ? null : h.arg };
        });
      },
      click: function (action, arg) {
        C.dispatch(G, { action: action, arg: arg });
        return global.CinderDebug.state();
      },
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
