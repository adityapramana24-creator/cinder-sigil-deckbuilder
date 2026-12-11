// Cinder Sigil — canvas rendering. Every screen is drawn here from the
// run state, and every render rebuilds the clickable hit list (G.hit)
// that input.js dispatches on. No network, no images: all art is drawn
// with canvas paths.
(function (global) {
  var C = (global.Cinder = global.Cinder || {});
  var W = 1280;
  var H = 720;

  // ---- canvas helpers ----

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(ctx, s, x, y, font, color, align) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }

  function wrap(ctx, s, maxW) {
    var words = String(s).split(' ');
    var lines = [];
    var line = '';
    words.forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

  function button(ctx, G, x, y, w, h, label, action, arg, enabled, sub) {
    var ok = enabled !== false;
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = ok ? '#7a3b12' : '#3a3a3a';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ok ? '#ffb347' : '#666';
    ctx.stroke();
    text(ctx, label, x + w / 2, y + h / 2 - (sub ? 8 : 0), 'bold 17px Georgia, serif', ok ? '#ffe8c0' : '#999', 'center');
    if (sub) text(ctx, sub, x + w / 2, y + h / 2 + 14, '12px Verdana, sans-serif', '#d8c8a8', 'center');
    if (ok) G.hit.push({ x: x, y: y, w: w, h: h, action: action, arg: arg });
  }

  // ---- icons (drawn paths, no emoji) ----

  function icon(ctx, kind, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, s * 0.12);
    if (kind === 'blade') {
      ctx.rotate(-0.7);
      ctx.fillRect(-s * 0.08, -s * 0.5, s * 0.16, s * 0.7);
      ctx.beginPath();
      ctx.moveTo(-s * 0.12, -s * 0.5);
      ctx.lineTo(0, -s * 0.75);
      ctx.lineTo(s * 0.12, -s * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-s * 0.25, s * 0.2, s * 0.5, s * 0.1);
      ctx.fillRect(-s * 0.06, s * 0.3, s * 0.12, s * 0.3);
    } else if (kind === 'flame') {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.6);
      ctx.bezierCurveTo(s * 0.45, -s * 0.1, s * 0.4, s * 0.35, 0, s * 0.5);
      ctx.bezierCurveTo(-s * 0.4, s * 0.35, -s * 0.45, -s * 0.1, 0, -s * 0.6);
      ctx.fill();
    } else if (kind === 'shield') {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.55);
      ctx.lineTo(s * 0.45, -s * 0.3);
      ctx.lineTo(s * 0.45, s * 0.05);
      ctx.quadraticCurveTo(s * 0.45, s * 0.45, 0, s * 0.6);
      ctx.quadraticCurveTo(-s * 0.45, s * 0.45, -s * 0.45, s * 0.05);
      ctx.lineTo(-s * 0.45, -s * 0.3);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'star') {
      ctx.beginPath();
      for (var i = 0; i < 5; i++) {
        var a = -Math.PI / 2 + (i * 4 * Math.PI) / 5;
        var px = Math.cos(a) * s * 0.55;
        var py = Math.sin(a) * s * 0.55;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'bolt') {
      ctx.beginPath();
      ctx.moveTo(s * 0.1, -s * 0.6);
      ctx.lineTo(-s * 0.35, s * 0.1);
      ctx.lineTo(-s * 0.02, s * 0.1);
      ctx.lineTo(-s * 0.1, s * 0.6);
      ctx.lineTo(s * 0.35, -s * 0.1);
      ctx.lineTo(s * 0.02, -s * 0.1);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'heart') {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.5);
      ctx.bezierCurveTo(-s * 0.6, 0, -s * 0.45, -s * 0.55, 0, -s * 0.2);
      ctx.bezierCurveTo(s * 0.45, -s * 0.55, s * 0.6, 0, 0, s * 0.5);
      ctx.fill();
    } else if (kind === 'eye') {
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.55, s * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1a0f0a';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'skull') {
      ctx.beginPath();
      ctx.arc(0, -s * 0.05, s * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-s * 0.25, s * 0.25, s * 0.5, s * 0.25);
      ctx.fillStyle = '#1a0f0a';
      ctx.beginPath();
      ctx.arc(-s * 0.15, -s * 0.08, s * 0.09, 0, Math.PI * 2);
      ctx.arc(s * 0.15, -s * 0.08, s * 0.09, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'coin') {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a5a10';
      text(ctx, 'G', 0, 1, 'bold ' + Math.round(s * 0.5) + 'px Georgia, serif', '#7a5a10', 'center');
    } else if (kind === 'crown') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, s * 0.4);
      ctx.lineTo(-s * 0.5, -s * 0.1);
      ctx.lineTo(-s * 0.25, s * 0.15);
      ctx.lineTo(0, -s * 0.4);
      ctx.lineTo(s * 0.25, s * 0.15);
      ctx.lineTo(s * 0.5, -s * 0.1);
      ctx.lineTo(s * 0.5, s * 0.4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- enemy art ----

  function drawEnemy(ctx, art, color, cx, cy, s, t) {
    ctx.save();
    ctx.translate(cx, cy);
    var bob = Math.sin(t / 500 + cx) * 4;
    ctx.translate(0, bob);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#1a0f0a';
    ctx.lineWidth = 3;
    if (art === 'rat') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, -s * 0.35);
      ctx.lineTo(-s * 0.45, -s * 0.7);
      ctx.lineTo(-s * 0.1, -s * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.3, -s * 0.35);
      ctx.lineTo(s * 0.45, -s * 0.7);
      ctx.lineTo(s * 0.1, -s * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.55, s * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.5, s * 0.2);
      ctx.quadraticCurveTo(s * 0.9, s * 0.4, s * 0.8, s * 0.7);
      ctx.stroke();
    } else if (art === 'imp') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, -s * 0.3);
      ctx.lineTo(-s * 0.6, -s * 0.8);
      ctx.lineTo(-s * 0.2, -s * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(s * 0.4, -s * 0.3);
      ctx.lineTo(s * 0.6, -s * 0.8);
      ctx.lineTo(s * 0.2, -s * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, s * 0.45);
      ctx.lineTo(-s * 0.5, s * 0.8);
      ctx.moveTo(s * 0.3, s * 0.45);
      ctx.lineTo(s * 0.5, s * 0.8);
      ctx.stroke();
    } else if (art === 'wisp') {
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(0, -s * 0.1, s * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, 0);
      ctx.quadraticCurveTo(-s * 0.3, s * 0.6, -s * 0.15, s * 0.3);
      ctx.quadraticCurveTo(0, s * 0.7, s * 0.15, s * 0.3);
      ctx.quadraticCurveTo(s * 0.3, s * 0.6, s * 0.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (art === 'golem') {
      ctx.fillRect(-s * 0.5, -s * 0.5, s, s * 0.9);
      ctx.strokeRect(-s * 0.5, -s * 0.5, s, s * 0.9);
      ctx.fillRect(-s * 0.7, -s * 0.3, s * 0.2, s * 0.6);
      ctx.fillRect(s * 0.5, -s * 0.3, s * 0.2, s * 0.6);
      ctx.strokeStyle = '#ff7a2a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.2, -s * 0.5);
      ctx.lineTo(-s * 0.1, -s * 0.2);
      ctx.lineTo(-s * 0.25, 0);
      ctx.lineTo(-s * 0.05, s * 0.3);
      ctx.stroke();
    } else if (art === 'hound') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.35, -s * 0.3);
      ctx.lineTo(-s * 0.5, -s * 0.65);
      ctx.lineTo(-s * 0.15, -s * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(s * 0.35, -s * 0.3);
      ctx.lineTo(s * 0.5, -s * 0.65);
      ctx.lineTo(s * 0.15, -s * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.5, s * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, s * 0.25, s * 0.25, s * 0.18, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#3a2415';
      ctx.fill();
    } else if (art === 'knight') {
      ctx.beginPath();
      ctx.arc(0, -s * 0.15, s * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-s * 0.45, s * 0.15, s * 0.9, s * 0.55);
      ctx.strokeRect(-s * 0.45, s * 0.15, s * 0.9, s * 0.55);
      ctx.strokeStyle = '#ff3b30';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.55);
      ctx.lineTo(0, -s * 0.85);
      ctx.stroke();
      ctx.fillStyle = '#ff3b30';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.85);
      ctx.lineTo(s * 0.3, -s * 0.7);
      ctx.lineTo(0, -s * 0.55);
      ctx.closePath();
      ctx.fill();
    } else if (art === 'moth') {
      ctx.beginPath();
      ctx.ellipse(-s * 0.45, -s * 0.1, s * 0.45, s * 0.3, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(s * 0.45, -s * 0.1, s * 0.45, s * 0.3, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.18, s * 0.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#3a2a4e';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.08, -s * 0.45);
      ctx.quadraticCurveTo(-s * 0.3, -s * 0.8, -s * 0.45, -s * 0.7);
      ctx.moveTo(s * 0.08, -s * 0.45);
      ctx.quadraticCurveTo(s * 0.3, -s * 0.8, s * 0.45, -s * 0.7);
      ctx.stroke();
    } else if (art === 'acolyte') {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.7);
      ctx.lineTo(s * 0.55, s * 0.6);
      ctx.lineTo(-s * 0.55, s * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -s * 0.35, s * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = '#2a0f1e';
      ctx.fill();
      ctx.strokeStyle = '#ff7a2a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s * 0.6, -s * 0.6);
      ctx.lineTo(s * 0.6, s * 0.5);
      ctx.stroke();
      ctx.fillStyle = '#ff7a2a';
      ctx.beginPath();
      ctx.arc(s * 0.6, -s * 0.65, s * 0.12, 0, Math.PI * 2);
      ctx.fill();
    } else if (art === 'king') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, -s * 0.1);
      ctx.lineTo(-s * 0.5, -s * 0.5);
      ctx.lineTo(-s * 0.25, -s * 0.25);
      ctx.lineTo(0, -s * 0.65);
      ctx.lineTo(s * 0.25, -s * 0.25);
      ctx.lineTo(s * 0.5, -s * 0.5);
      ctx.lineTo(s * 0.5, -s * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, s * 0.15, s * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.55, s * 0.5);
      ctx.lineTo(-s * 0.7, s * 0.85);
      ctx.moveTo(s * 0.55, s * 0.5);
      ctx.lineTo(s * 0.7, s * 0.85);
      ctx.stroke();
    }
    // Eyes (all enemies).
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(-s * 0.18, -s * 0.12, s * 0.07, 0, Math.PI * 2);
    ctx.arc(s * 0.18, -s * 0.12, s * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a0f0a';
    ctx.beginPath();
    ctx.arc(-s * 0.18, -s * 0.12, s * 0.035, 0, Math.PI * 2);
    ctx.arc(s * 0.18, -s * 0.12, s * 0.035, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ---- cards ----

  var TYPE_COLOR = { attack: '#8a2a1a', skill: '#2a4a6a', power: '#7a5a10' };
  var TYPE_LABEL = { attack: 'ATTACK', skill: 'SKILL', power: 'POWER' };

  function cardRects(n, y, w, h) {
    var gap = 14;
    var total = n * w + (n - 1) * gap;
    var x0 = (W - total) / 2;
    var out = [];
    for (var i = 0; i < n; i++) out.push({ x: x0 + i * (w + gap), y: y, w: w, h: h });
    return out;
  }

  function drawCard(ctx, G, inst, r, opts) {
    opts = opts || {};
    var def = C.CARD_BY_ID[inst.id];
    var hover = opts.hover;
    var lift = hover ? 22 : 0;
    var x = r.x;
    var y = r.y - lift;
    var w = r.w;
    var h = r.h;
    var playable = opts.playable !== false;
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = hover ? '#3d2a18' : '#2a1c10';
    ctx.fill();
    ctx.lineWidth = inst.up ? 3 : 2;
    ctx.strokeStyle = inst.up ? '#ffd75e' : playable ? '#c98a3a' : '#5a4a3a';
    ctx.stroke();
    // Type band.
    rr(ctx, x + 2, y + 2, w - 4, 26, 8);
    ctx.fillStyle = TYPE_COLOR[def.type];
    ctx.fill();
    text(ctx, TYPE_LABEL[def.type], x + w / 2, y + 16, 'bold 11px Verdana, sans-serif', '#ffe8c0', 'center');
    // Cost orb.
    ctx.beginPath();
    ctx.arc(x + 20, y + 40, 15, 0, Math.PI * 2);
    ctx.fillStyle = playable ? '#2a7a9e' : '#4a4a4a';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffe8c0';
    ctx.stroke();
    text(ctx, String(def.cost), x + 20, y + 41, 'bold 17px Georgia, serif', '#fff', 'center');
    // Name.
    ctx.font = 'bold 14px Georgia, serif';
    var name = def.name + (inst.up ? '+' : '');
    var nameLines = wrap(ctx, name, w - 16);
    text(ctx, nameLines[0], x + w / 2, y + 66, 'bold 14px Georgia, serif', '#ffe8c0', 'center');
    if (nameLines[1]) text(ctx, nameLines[1], x + w / 2, y + 84, 'bold 14px Georgia, serif', '#ffe8c0', 'center');
    // Icon.
    icon(ctx, def.icon, x + w / 2, y + 118, 26, '#ffb347');
    // Rules text.
    ctx.font = '12px Verdana, sans-serif';
    var lines = wrap(ctx, C.cardText(inst), w - 20);
    for (var i = 0; i < lines.length && i < 4; i++) {
      text(ctx, lines[i], x + w / 2, y + 152 + i * 15, '12px Verdana, sans-serif', '#e8dcc0', 'center');
    }
    if (opts.price !== undefined) {
      text(ctx, opts.price + ' gold', x + w / 2, y + h + 22, 'bold 14px Georgia, serif', '#ffd75e', 'center');
    }
    if (opts.sold) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      rr(ctx, x, y, w, h, 10);
      ctx.fill();
      text(ctx, 'SOLD', x + w / 2, y + h / 2, 'bold 20px Georgia, serif', '#ffd75e', 'center');
    }
    return { x: x, y: y, w: w, h: h };
  }

  // ---- shared chrome ----

  function drawBackground(ctx, G, t) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#241207');
    g.addColorStop(0.6, '#1a0d05');
    g.addColorStop(1, '#120a04');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Drifting embers.
    ctx.fillStyle = '#ff8a2a';
    for (var i = 0; i < 36; i++) {
      var sx = (i * 137.5 + 60) % W;
      var speed = 12 + (i % 5) * 5;
      var sy = (H - ((t / 1000) * speed + i * 53) % (H + 40)) % (H + 40);
      ctx.globalAlpha = 0.25 + ((i * 7) % 10) / 30;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(ctx, G, run) {
    rr(ctx, 0, 0, W, 56, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fill();
    // HP bar.
    ctx.fillStyle = '#3a1512';
    rr(ctx, 16, 14, 220, 24, 6);
    ctx.fill();
    var hpFrac = Math.max(0, run.hp / run.maxHp);
    ctx.fillStyle = hpFrac > 0.35 ? '#c0392b' : '#e74c3c';
    if (hpFrac > 0) {
      rr(ctx, 16, 14, 220 * hpFrac, 24, 6);
      ctx.fill();
    }
    text(ctx, 'HP ' + Math.max(0, run.hp) + ' / ' + run.maxHp, 126, 27, 'bold 14px Georgia, serif', '#fff', 'center');
    // Gold.
    icon(ctx, 'coin', 268, 26, 26, '#ffd75e');
    text(ctx, String(run.gold), 288, 27, 'bold 16px Georgia, serif', '#ffd75e');
    // Deck count.
    text(ctx, 'Deck: ' + run.deck.length, 380, 27, 'bold 15px Georgia, serif', '#e8dcc0');
    // Relics.
    text(ctx, 'Relics:', 490, 27, 'bold 14px Georgia, serif', '#c8b898');
    var rx = 545;
    run.relics.forEach(function (id) {
      ctx.beginPath();
      ctx.arc(rx, 26, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#5a3a10';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffd75e';
      ctx.stroke();
      text(ctx, C.RELIC_BY_ID[id].name.charAt(0), rx, 27, 'bold 13px Georgia, serif', '#ffd75e', 'center');
      rx += 32;
    });
    // Floor.
    text(ctx, 'Floor ' + run.floor, W - 24, 27, 'bold 15px Georgia, serif', '#e8dcc0', 'right');
  }

  function drawFloats(ctx, G, t) {
    G.anim.floats = G.anim.floats.filter(function (f) {
      return t < f.t0 + f.delay + 950;
    });
    G.anim.floats.forEach(function (f) {
      var age = t - (f.t0 + f.delay);
      if (age < 0) return;
      var a = 1 - age / 950;
      ctx.globalAlpha = a;
      text(ctx, f.text, f.x, f.y - age * 0.05, 'bold ' + (f.big ? 30 : 20) + 'px Georgia, serif', f.color, 'center');
      ctx.globalAlpha = 1;
    });
  }

  function drawFlies(ctx, G, t) {
    G.anim.flies = G.anim.flies.filter(function (f) {
      return t < f.t0 + 320;
    });
    G.anim.flies.forEach(function (f) {
      var k = Math.min(1, (t - f.t0) / 320);
      var ease = 1 - (1 - k) * (1 - k);
      var x = f.fromX + (f.toX - f.fromX) * ease;
      var y = f.fromY + (f.toY - f.fromY) * ease - Math.sin(k * Math.PI) * 40;
      drawCard(ctx, G, f.card, { x: x - 55, y: y - 75, w: 110, h: 150 }, { playable: true });
    });
  }

  function statusChips(ctx, x, y, items) {
    var cx = x;
    items.forEach(function (it) {
      if (!it.n) return;
      var label = it.label + ' ' + it.n;
      ctx.font = 'bold 13px Verdana, sans-serif';
      var w = ctx.measureText(label).width + 18;
      rr(ctx, cx, y, w, 22, 8);
      ctx.fillStyle = it.color;
      ctx.fill();
      text(ctx, label, cx + w / 2, y + 12, 'bold 13px Verdana, sans-serif', '#fff', 'center');
      cx += w + 8;
    });
  }

  // ---- screens ----

  function drawTitle(ctx, G, t) {
    text(ctx, 'CINDER SIGIL', W / 2, 200, 'bold 72px Georgia, serif', '#ffb347', 'center');
    text(ctx, 'A roguelike deckbuilder', W / 2, 258, 'italic 24px Georgia, serif', '#e8dcc0', 'center');
    text(ctx, 'Forge a deck of ember and ash. Read the enemy intent, spend your energy,', W / 2, 320, '16px Verdana, sans-serif', '#c8b898', 'center');
    text(ctx, 'climb the map through combat, shops, rest sites and strange events —', W / 2, 346, '16px Verdana, sans-serif', '#c8b898', 'center');
    text(ctx, 'and dethrone the Cinder King.', W / 2, 372, '16px Verdana, sans-serif', '#c8b898', 'center');
    text(ctx, '31 original cards  •  9 enemies  •  8 relics  •  15 rooms', W / 2, 420, 'bold 15px Georgia, serif', '#ffd75e', 'center');
    button(ctx, G, W / 2 - 140, 470, 280, 60, 'Begin the Run', 'new_run', null, true);
    text(ctx, 'Click a card to play it  •  1-9 keys play cards  •  Space ends your turn', W / 2, 580, '13px Verdana, sans-serif', '#8a7a68', 'center');
  }

  function drawCombat(ctx, G, t) {
    var run = G.run;
    var c = run.combat;
    if (!c) return;
    drawHud(ctx, G, run);
    // Intent box above the enemy: icon + label + number, big and readable.
    var il = C.intentLabel(c.intent);
    var intentColor = il.kind.indexOf('ATTACK') === 0 ? '#c0392b' : il.kind === 'BLOCK' || il.kind === 'BLOCK + ATTACK' ? '#2a6a9e' : il.kind === 'POWER UP' ? '#7a5a10' : '#6a3a8a';
    rr(ctx, W / 2 - 150, 66, 300, 46, 10);
    ctx.fillStyle = intentColor;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffe8c0';
    ctx.stroke();
    icon(ctx, il.kind.indexOf('ATTACK') === 0 ? 'blade' : il.kind.indexOf('BLOCK') === 0 ? 'shield' : il.kind === 'POWER UP' ? 'star' : 'skull', W / 2 - 118, 89, 26, '#fff');
    text(ctx, il.kind, W / 2 - 30, 82, 'bold 15px Georgia, serif', '#fff', 'center');
    text(ctx, il.num, W / 2 + 105, 90, 'bold 26px Georgia, serif', '#fff', 'center');
    // Enemy name + HP bar.
    text(ctx, c.enemyName + (c.elite ? '  [ELITE]' : c.boss ? '  [BOSS]' : ''), W / 2, 132, 'bold 20px Georgia, serif', '#ffe8c0', 'center');
    ctx.fillStyle = '#3a1512';
    rr(ctx, W / 2 - 150, 148, 300, 18, 6);
    ctx.fill();
    var frac = Math.max(0, c.hp / c.maxHp);
    ctx.fillStyle = '#c0392b';
    if (frac > 0) {
      rr(ctx, W / 2 - 150, 148, 300 * frac, 18, 6);
      ctx.fill();
    }
    text(ctx, Math.max(0, c.hp) + ' / ' + c.maxHp + (c.block > 0 ? '   Block ' + c.block : ''), W / 2, 158, 'bold 13px Georgia, serif', '#fff', 'center');
    // Enemy art + aura.
    var aura = ctx.createRadialGradient(W / 2, 300, 10, W / 2, 300, 170);
    aura.addColorStop(0, c.color + '55');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(W / 2 - 180, 130, 360, 340);
    drawEnemy(ctx, c.art, c.color, W / 2, 300, 110, t);
    // Enemy status chips.
    statusChips(ctx, W / 2 - 130, 420, [
      { label: 'Burn', n: c.burn, color: '#c94f2e' },
      { label: 'Vuln', n: c.vuln, color: '#8a5a9e' },
      { label: 'Weak', n: c.weak, color: '#5a6a8a' },
      { label: 'Str', n: c.str, color: '#7a5a10' },
    ]);
    // Player status chips (left of the enemy, under the HUD).
    statusChips(ctx, 16, 66, [
      { label: 'Block', n: c.blockPlayer, color: '#2a6a9e' },
      { label: 'Str', n: c.strength, color: '#7a5a10' },
      { label: 'Thorns', n: c.thorns, color: '#3a7a3a' },
      { label: 'Burn', n: c.burnOnPlayer, color: '#c94f2e' },
    ]);
    if (c.powersActive.length > 0) {
      text(ctx, 'Powers: ' + c.powersActive.map(function (id) { return C.CARD_BY_ID[id].name; }).join(', '), 16, 100, '13px Verdana, sans-serif', '#ffd75e');
    }
    // Turn label.
    text(ctx, 'Turn ' + c.turn, W - 24, 90, 'bold 15px Georgia, serif', '#e8dcc0', 'right');
    // Last log line, above the hand.
    if (run.log.length > 0) {
      text(ctx, run.log[run.log.length - 1], W / 2, 462, '13px Verdana, sans-serif', '#c8b898', 'center');
    }
    // Energy orb (big, bottom-left of the hand).
    ctx.beginPath();
    ctx.arc(86, 606, 42, 0, Math.PI * 2);
    ctx.fillStyle = '#1a4a6a';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#7ec8e8';
    ctx.stroke();
    text(ctx, String(c.energy), 86, 600, 'bold 34px Georgia, serif', '#fff', 'center');
    text(ctx, '/' + c.maxEnergy, 86, 632, 'bold 13px Georgia, serif', '#bfe8ff', 'center');
    text(ctx, 'ENERGY', 86, 668, 'bold 11px Verdana, sans-serif', '#7ec8e8', 'center');
    // Draw pile (bottom-left) and discard pile (bottom-right).
    drawPileBox(ctx, 150, 600, c.drawPile.length, 'DRAW');
    drawPileBox(ctx, 1130, 600, c.discardPile.length, 'DISCARD');
    // End Turn button.
    button(ctx, G, 1080, 470, 170, 54, 'End Turn', 'end_turn', null, !c.over);
    // Hand.
    var rects = cardRects(c.hand.length, 492, 150, 210);
    G.handRects = rects;
    c.hand.forEach(function (card, i) {
      var playable = c.energy >= C.CARD_BY_ID[card.id].cost;
      var hover = G.hoverCard === i;
      drawCard(ctx, G, card, rects[i], { hover: hover, playable: playable });
      G.hit.push({ x: rects[i].x, y: rects[i].y - (hover ? 22 : 0), w: 150, h: 210, action: 'play_card', arg: i });
    });
    drawFlies(ctx, G, t);
    drawFloats(ctx, G, t);
  }

  function drawPileBox(ctx, x, y, n, label) {
    rr(ctx, x, y, 64, 84, 8);
    ctx.fillStyle = '#2a1c10';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#c98a3a';
    ctx.stroke();
    text(ctx, String(n), x + 32, y + 36, 'bold 22px Georgia, serif', '#ffe8c0', 'center');
    text(ctx, label, x + 32, y + 66, 'bold 10px Verdana, sans-serif', '#c8b898', 'center');
  }

  function drawMap(ctx, G, t) {
    var run = G.run;
    drawHud(ctx, G, run);
    text(ctx, 'Choose your path — the run ends at the Cinder King', W / 2, 88, 'bold 20px Georgia, serif', '#ffe8c0', 'center');
    var rows = run.map.rows;
    // Connection lines between adjacent rows.
    ctx.strokeStyle = 'rgba(201,138,58,0.35)';
    ctx.lineWidth = 2;
    for (var r = 0; r < rows.length - 1; r++) {
      rows[r].forEach(function (a) {
        rows[r + 1].forEach(function (b) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        });
      });
    }
    rows.forEach(function (row, r) {
      row.forEach(function (node) {
        var done = r <= run.row;
        var available = r === run.row + 1;
        var pulse = available ? 3 + Math.sin(t / 300) * 2 : 0;
        ctx.beginPath();
        ctx.arc(node.x, node.y, 26 + pulse, 0, Math.PI * 2);
        ctx.fillStyle = done ? '#3a2a18' : available ? '#7a3b12' : '#241a10';
        ctx.fill();
        ctx.lineWidth = available ? 3 : 2;
        ctx.strokeStyle = available ? '#ffb347' : done ? '#8a7a5c' : '#5a4a3a';
        ctx.stroke();
        var ic = { combat: 'blade', elite: 'skull', shop: 'coin', rest: 'heart', event: 'eye', boss: 'crown' }[node.type];
        icon(ctx, ic, node.x, node.y, 24, available ? '#ffd75e' : done ? '#8a7a5c' : '#c8b898');
        var label = { combat: 'Combat', elite: 'Elite', shop: 'Shop', rest: 'Rest', event: 'Event', boss: 'BOSS' }[node.type];
        text(ctx, label, node.x, node.y + 42, 'bold 13px Georgia, serif', available ? '#ffe8c0' : '#8a7a5c', 'center');
        if (r === run.row && run.nodeIdx === node.idx) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, 34, 0, Math.PI * 2);
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#ffd75e';
          ctx.setLineDash([6, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
          text(ctx, 'YOU', node.x, node.y - 44, 'bold 12px Verdana, sans-serif', '#ffd75e', 'center');
        }
        if (available) {
          G.hit.push({ x: node.x - 30, y: node.y - 30, w: 60, h: 60, action: 'choose_node', arg: { row: r, idx: node.idx } });
        }
      });
    });
    // Legend.
    text(ctx, 'Combat: fight  •  Elite: tougher fight, wins a relic  •  Shop: buy cards  •  Rest: heal or upgrade  •  Event: a choice', W / 2, 690, '13px Verdana, sans-serif', '#8a7a5c', 'center');
  }

  function drawShop(ctx, G, t) {
    var run = G.run;
    var s = run.shop;
    drawHud(ctx, G, run);
    text(ctx, 'Ember Market', W / 2, 88, 'bold 28px Georgia, serif', '#ffb347', 'center');
    text(ctx, 'Your gold: ' + run.gold, W / 2, 118, 'bold 16px Georgia, serif', '#ffd75e', 'center');
    var rects = cardRects(4, 170, 150, 210);
    s.cards.forEach(function (item, i) {
      var afford = run.gold >= item.price;
      drawCard(ctx, G, { id: item.id, up: false }, rects[i], { price: item.sold ? undefined : item.price, sold: item.sold, playable: afford });
      if (!item.sold) G.hit.push({ x: rects[i].x, y: rects[i].y, w: 150, h: 210, action: 'buy_card', arg: i });
    });
    // Relic for sale.
    rr(ctx, 420, 440, 440, 96, 12);
    ctx.fillStyle = '#2a1c10';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#c98a3a';
    ctx.stroke();
    if (s.relic) {
      var relic = C.RELIC_BY_ID[s.relic];
      icon(ctx, 'star', 460, 488, 30, '#ffd75e');
      text(ctx, relic.name + '  —  ' + s.relicPrice + ' gold', 490, 472, 'bold 17px Georgia, serif', '#ffe8c0');
      text(ctx, relic.text, 490, 500, '13px Verdana, sans-serif', '#c8b898');
      if (run.gold >= s.relicPrice) G.hit.push({ x: 420, y: 440, w: 440, h: 96, action: 'buy_relic', arg: null });
    } else {
      text(ctx, 'Relic sold out.', 640, 488, 'bold 16px Georgia, serif', '#8a7a5c', 'center');
    }
    // Card removal service.
    button(ctx, G, 420, 556, 210, 48, 'Remove a Card', 'remove_mode', null, run.gold >= s.removePrice, s.removePrice + ' gold');
    button(ctx, G, 650, 556, 210, 48, 'Leave the Shop', 'leave_shop', null, true);
    if (G.removeMode) {
      text(ctx, 'Click a card in your deck to remove it:', W / 2, 630, 'bold 15px Georgia, serif', '#ffd75e', 'center');
      var drects = cardRects(Math.min(run.deck.length, 8), 646, 110, 60);
      run.deck.slice(0, 8).forEach(function (card, i) {
        rr(ctx, drects[i].x, drects[i].y, 110, 60, 8);
        ctx.fillStyle = '#2a1c10';
        ctx.fill();
        ctx.strokeStyle = '#c98a3a';
        ctx.stroke();
        text(ctx, C.CARD_BY_ID[card.id].name + (card.up ? '+' : ''), drects[i].x + 55, drects[i].y + 30, '11px Verdana, sans-serif', '#ffe8c0', 'center');
        G.hit.push({ x: drects[i].x, y: drects[i].y, w: 110, h: 60, action: 'remove_card', arg: i });
      });
      if (run.deck.length > 8) text(ctx, '(showing first 8 of ' + run.deck.length + ')', W / 2, 716, '12px Verdana, sans-serif', '#8a7a5c', 'center');
    }
  }

  function drawRest(ctx, G, t) {
    var run = G.run;
    drawHud(ctx, G, run);
    text(ctx, 'Campfire Rest', W / 2, 88, 'bold 28px Georgia, serif', '#ffb347', 'center');
    text(ctx, 'The fire is warm. Choose one — you cannot do both.', W / 2, 120, '16px Verdana, sans-serif', '#c8b898', 'center');
    if (!G.upgradeMode) {
      button(ctx, G, 300, 220, 320, 120, 'Rest and Heal', 'rest_heal', null, true, 'Heal ' + Math.floor(run.maxHp * 0.3) + ' HP');
      button(ctx, G, 660, 220, 320, 120, 'Sharpen a Card', 'upgrade_mode', null, true, 'Upgrade one card in your deck');
      text(ctx, 'Your deck:', W / 2, 420, 'bold 16px Georgia, serif', '#ffe8c0', 'center');
      var drects = cardRects(Math.min(run.deck.length, 8), 450, 110, 150);
      run.deck.slice(0, 8).forEach(function (card, i) {
        drawCard(ctx, G, card, drects[i], { playable: true });
      });
      if (run.deck.length > 8) text(ctx, '(showing first 8 of ' + run.deck.length + ')', W / 2, 630, '12px Verdana, sans-serif', '#8a7a5c', 'center');
    } else {
      text(ctx, 'Click a card to upgrade it:', W / 2, 180, 'bold 16px Georgia, serif', '#ffd75e', 'center');
      var shown = run.deck.slice(0, 16);
      var rows = Math.ceil(shown.length / 8);
      for (var r = 0; r < rows; r++) {
        var slice = shown.slice(r * 8, r * 8 + 8);
        var urects = cardRects(slice.length, 220 + r * 220, 130, 190);
        slice.forEach(function (card, i) {
          var idx = r * 8 + i;
          drawCard(ctx, G, card, urects[i], { playable: !card.up });
          if (!card.up) G.hit.push({ x: urects[i].x, y: urects[i].y, w: 130, h: 190, action: 'rest_upgrade', arg: idx });
        });
      }
      button(ctx, G, W / 2 - 100, 660, 200, 44, 'Back', 'upgrade_back', null, true);
    }
  }

  function drawEvent(ctx, G, t) {
    var run = G.run;
    var ev = run.event;
    drawHud(ctx, G, run);
    rr(ctx, 240, 130, 800, 220, 14);
    ctx.fillStyle = '#2a1c10';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#c98a3a';
    ctx.stroke();
    icon(ctx, 'eye', 640, 180, 36, '#ffb347');
    text(ctx, ev.title, 640, 220, 'bold 26px Georgia, serif', '#ffe8c0', 'center');
    ctx.font = '16px Verdana, sans-serif';
    wrap(ctx, ev.text, 720).forEach(function (line, i) {
      text(ctx, line, 640, 262 + i * 24, '16px Verdana, sans-serif', '#e8dcc0', 'center');
    });
    ev.choices.forEach(function (choice, i) {
      var y = 390 + i * 78;
      var afford = choice.cost === undefined || run.gold >= choice.cost;
      button(ctx, G, 340, y, 600, 62, choice.label, 'event_choice', i, afford, choice.sub);
    });
  }

  function drawReward(ctx, G, t) {
    var run = G.run;
    var rw = run.reward;
    drawHud(ctx, G, run);
    text(ctx, 'Victory!', W / 2, 92, 'bold 34px Georgia, serif', '#ffd75e', 'center');
    text(ctx, 'You earned ' + rw.gold + ' gold' + (rw.relic ? ' and the relic ' + C.RELIC_BY_ID[rw.relic].name : '') + '. Choose a card to add to your deck:', W / 2, 128, '16px Verdana, sans-serif', '#e8dcc0', 'center');
    var rects = cardRects(3, 180, 150, 210);
    rw.cards.forEach(function (id, i) {
      drawCard(ctx, G, { id: id, up: false }, rects[i], { playable: true });
      G.hit.push({ x: rects[i].x, y: rects[i].y, w: 150, h: 210, action: 'pick_reward', arg: id });
    });
    button(ctx, G, W / 2 - 110, 470, 220, 52, 'Skip', 'pick_reward', null, true);
  }

  function drawEnd(ctx, G, t, won) {
    var run = G.run;
    text(ctx, won ? 'VICTORY' : 'GAME OVER', W / 2, 180, 'bold 64px Georgia, serif', won ? '#ffd75e' : '#c0392b', 'center');
    text(ctx, won ? 'The Cinder King falls. The sigil is yours.' : 'The embers fade. Your deck scatters to ash.', W / 2, 240, 'italic 20px Georgia, serif', '#e8dcc0', 'center');
    var s = run.stats;
    var lines = [
      'Floors climbed: ' + run.floor,
      'Combats won: ' + s.combatsWon,
      'Cards played: ' + s.cardsPlayed,
      'Damage dealt: ' + s.damageDealt,
      'Gold earned: ' + s.goldEarned,
      'Deck size: ' + run.deck.length + ' cards',
      'Relics: ' + (run.relics.length ? run.relics.map(function (id) { return C.RELIC_BY_ID[id].name; }).join(', ') : 'none'),
    ];
    lines.forEach(function (line, i) {
      text(ctx, line, W / 2, 300 + i * 28, '16px Verdana, sans-serif', '#c8b898', 'center');
    });
    button(ctx, G, W / 2 - 140, 540, 280, 60, 'Play Again', 'new_run', null, true);
  }

  // ---- main render ----

  function render(ctx, G, t) {
    G.hit = [];
    drawBackground(ctx, G, t);
    var screen = G.run ? G.run.screen : 'title';
    if (!G.run) {
      drawTitle(ctx, G, t);
    } else if (screen === 'map') {
      drawMap(ctx, G, t);
    } else if (screen === 'combat') {
      drawCombat(ctx, G, t);
    } else if (screen === 'shop') {
      drawShop(ctx, G, t);
    } else if (screen === 'rest') {
      drawRest(ctx, G, t);
    } else if (screen === 'event') {
      drawEvent(ctx, G, t);
    } else if (screen === 'reward') {
      drawReward(ctx, G, t);
    } else if (screen === 'victory') {
      drawEnd(ctx, G, t, true);
    } else if (screen === 'gameover') {
      drawEnd(ctx, G, t, false);
    }
  }

  C.render = render;
  C.drawCard = drawCard;
  C.cardRects = cardRects;
  C.W = W;
  C.H = H;
})(typeof window !== 'undefined' ? window : globalThis);
