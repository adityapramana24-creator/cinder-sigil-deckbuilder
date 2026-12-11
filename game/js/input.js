// Cinder Sigil — input: mouse clicks, hover, and keyboard.
// Clicks dispatch on the hit list the renderer rebuilt this frame.
// Playing a card snaps a flying copy of it to the enemy and floats the
// damage number where it lands; ending the turn floats the damage taken.
(function (global) {
  var C = (global.Cinder = global.Cinder || {});

  function toCanvas(G, evt) {
    var rect = G.canvas.getBoundingClientRect();
    return {
      x: (evt.clientX - rect.left) * (C.W / rect.width),
      y: (evt.clientY - rect.top) * (C.H / rect.height),
    };
  }

  function findHit(G, x, y) {
    for (var i = G.hit.length - 1; i >= 0; i--) {
      var h = G.hit[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  function addFloat(G, x, y, text, color, big) {
    G.anim.floats.push({ x: x, y: y, text: text, color: color, big: !!big, t0: performance.now(), delay: 0 });
  }

  function playCardAt(G, handIdx) {
    var run = G.run;
    var c = run.combat;
    if (!c) return;
    var card = c.hand[handIdx];
    if (!card) return;
    var def = C.CARD_BY_ID[card.id];
    if (c.energy < def.cost) {
      addFloat(G, 640, 480, 'Not enough energy', '#e74c3c', false);
      return;
    }
    // The flying card: from its hand rect to the enemy, snapping into place.
    var rects = C.cardRects(c.hand.length, 492, 150, 210);
    var r = rects[handIdx];
    G.anim.flies.push({
      card: card,
      fromX: r.x + 75,
      fromY: r.y + 105,
      toX: 640,
      toY: 300,
      t0: performance.now(),
    });
    var res = C.playCard(run, handIdx);
    if (!res.ok) return;
    (res.events || []).forEach(function (ev, i) {
      var delay = 180 + i * 40;
      if (ev.type === 'damage') {
        G.anim.floats.push({ x: 640 + (i % 2 ? 40 : -40), y: 240, text: '-' + ev.amount, color: '#ffd75e', big: true, t0: performance.now(), delay: delay });
      } else if (ev.type === 'burn') {
        G.anim.floats.push({ x: 640, y: 200, text: 'Burn +' + ev.amount, color: '#ff7a2a', big: false, t0: performance.now(), delay: delay });
      } else if (ev.type === 'vuln') {
        G.anim.floats.push({ x: 640, y: 200, text: 'Vulnerable +' + ev.amount, color: '#c98ae8', big: false, t0: performance.now(), delay: delay });
      } else if (ev.type === 'weak') {
        G.anim.floats.push({ x: 640, y: 200, text: 'Weak +' + ev.amount, color: '#8aa8d8', big: false, t0: performance.now(), delay: delay });
      } else if (ev.type === 'block') {
        G.anim.floats.push({ x: 200, y: 560, text: 'Block +' + ev.amount, color: '#7ec8e8', big: false, t0: performance.now(), delay: delay });
      } else if (ev.type === 'heal') {
        G.anim.floats.push({ x: 200, y: 560, text: '+' + ev.amount + ' HP', color: '#7ed88a', big: false, t0: performance.now(), delay: delay });
      } else if (ev.type === 'power') {
        G.anim.floats.push({ x: 200, y: 560, text: 'Power!', color: '#ffd75e', big: false, t0: performance.now(), delay: delay });
      }
    });
    if (res.killed) addFloat(G, 640, 180, 'SLAIN!', '#ffd75e', true);
  }

  function endTurn(G) {
    var run = G.run;
    var c = run.combat;
    if (!c) return;
    var hpBefore = run.hp;
    var enemyHpBefore = c.hp;
    var res = C.endTurn(run);
    if (!res.ok) return;
    if (run.hp < hpBefore) {
      addFloat(G, 300, 520, '-' + (hpBefore - run.hp) + ' HP', '#ff5a4a', true);
    }
    if (c.hp < enemyHpBefore && !res.won) {
      addFloat(G, 640, 240, '-' + (enemyHpBefore - c.hp) + ' burn', '#ff7a2a', false);
    }
  }

  function dispatch(G, hit) {
    var run = G.run;
    if (!hit) return;
    switch (hit.action) {
      case 'new_run':
        G.run = C.newRun((Date.now() % 2147483646) + 1);
        G.removeMode = false;
        G.upgradeMode = false;
        G.anim.floats = [];
        G.anim.flies = [];
        break;
      case 'choose_node':
        if (run) C.chooseNode(run, hit.arg.row, hit.arg.idx);
        G.removeMode = false;
        G.upgradeMode = false;
        break;
      case 'play_card':
        playCardAt(G, hit.arg);
        break;
      case 'end_turn':
        endTurn(G);
        break;
      case 'buy_card':
        if (run) {
          var before = run.gold;
          var r = C.buyShopCard(run, hit.arg);
          if (!r.ok) addFloat(G, 640, 150, r.reason === 'not enough gold' ? 'Not enough gold' : 'Cannot buy', '#e74c3c', false);
          else if (run.gold < before) addFloat(G, 640, 150, 'Bought!', '#7ed88a', false);
        }
        break;
      case 'buy_relic':
        if (run) {
          var rr2 = C.buyShopRelic(run);
          if (!rr2.ok) addFloat(G, 640, 150, 'Not enough gold', '#e74c3c', false);
        }
        break;
      case 'remove_mode':
        G.removeMode = !G.removeMode;
        break;
      case 'remove_card':
        if (run) {
          var r3 = C.buyRemoveCard(run, hit.arg);
          if (r3.ok) G.removeMode = false;
          else addFloat(G, 640, 150, 'Not enough gold', '#e74c3c', false);
        }
        break;
      case 'leave_shop':
        if (run) C.leaveShop(run);
        G.removeMode = false;
        break;
      case 'rest_heal':
        if (run) C.restHeal(run);
        break;
      case 'upgrade_mode':
        G.upgradeMode = true;
        break;
      case 'upgrade_back':
        G.upgradeMode = false;
        break;
      case 'rest_upgrade':
        if (run) {
          C.restUpgrade(run, hit.arg);
          G.upgradeMode = false;
        }
        break;
      case 'event_choice':
        if (run) C.eventChoice(run, hit.arg);
        break;
      case 'pick_reward':
        if (run) C.pickReward(run, hit.arg);
        break;
      default:
        break;
    }
  }

  function attach(G) {
    G.canvas.addEventListener('mousemove', function (evt) {
      var p = toCanvas(G, evt);
      G.hoverCard = -1;
      var run = G.run;
      if (run && run.screen === 'combat' && run.combat) {
        var rects = C.cardRects(run.combat.hand.length, 492, 150, 210);
        for (var i = 0; i < rects.length; i++) {
          if (p.x >= rects[i].x && p.x <= rects[i].x + rects[i].w && p.y >= rects[i].y - 22 && p.y <= rects[i].y + rects[i].h) {
            G.hoverCard = i;
            break;
          }
        }
      }
    });
    G.canvas.addEventListener('click', function (evt) {
      var p = toCanvas(G, evt);
      dispatch(G, findHit(G, p.x, p.y));
    });
    document.addEventListener('keydown', function (evt) {
      var run = G.run;
      if (!run) {
        if (evt.key === 'Enter') dispatch(G, { action: 'new_run' });
        return;
      }
      if (run.screen === 'combat' && run.combat) {
        if (evt.key >= '1' && evt.key <= '9') {
          var idx = parseInt(evt.key, 10) - 1;
          if (idx < run.combat.hand.length) playCardAt(G, idx);
        } else if (evt.key === ' ' || evt.key === 'Enter') {
          evt.preventDefault();
          endTurn(G);
        }
      }
    });
  }

  C.attachInput = attach;
  C.dispatch = dispatch;
  C.playCardAt = playCardAt;
  C.endTurnUi = endTurn;
})(typeof window !== 'undefined' ? window : globalThis);
