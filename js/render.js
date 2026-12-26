(() => {
  'use strict';
  const { SIZE, DIR, art, Effects } = window.Snake;
  const U = 40, SIDE = SIZE * U;
  const HUES = { apple: '#ff4469', gold: '#ffbe4a', double: '#ffdc5b', freeze: '#70eaff', shield: '#ac81ff' };
  const center = n => (n + .5) * U;

  function rect(ctx, x, y, w, h, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  }

  function glow(ctx, x, y, radius, color, opacity) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, color + '00');
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  function sparkle(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x - 1.7, y - r, 3.4, 2*r);
    ctx.fillRect(x - r, y - 1.7, 2*r, 3.4);
  }

  function makeGrid() {
    const bg = document.createElement('canvas');
    bg.width = bg.height = SIDE;
    const ctx = bg.getContext('2d');
    const gradient = ctx.createRadialGradient(SIDE / 2, SIDE * .4, 40, SIDE / 2, SIDE / 2, SIDE * .7);
    gradient.addColorStop(0, '#141733');
    gradient.addColorStop(1, '#0b0d22');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, SIDE, SIDE);
    ctx.fillStyle = '#8a8bff1b';
    for (let i = 0; i <= SIZE; i++) {
      ctx.fillRect(0, i * U, SIDE, 1.25);
      ctx.fillRect(i * U, 0, 1.25, SIDE);
    }
    ctx.fillStyle = '#ac9cff27';
    for (let i = 2; i < SIZE; i += 2) {
      for (let j = 2; j < SIZE; j += 2) ctx.fillRect(i * U - 1, j * U - 1, 3, 3);
    }
    return bg;
  }

  function drawItem(ctx, item, time, remaining) {
    const x = center(item.x), y = center(item.y);
    const type = item.type || 'apple';
    const pulse = Math.sin(time * .0048);
    const color = HUES[type];
    glow(ctx, x, y, U * (1.65 + pulse * .13), color, .33);
    art.sprite(ctx, type, x, y - 2, U * (1.12 + .035 * pulse));
    sparkle(ctx, x + 23, y - 20, 4 + 2 * pulse, '#ffe5cb');
    sparkle(ctx, x - 24, y + 10, 3 - 1.7 * pulse, color);
    if (remaining != null) {
      rect(ctx, x - 16, y + 17, 32, 3, 1, '#292647');
      rect(ctx, x - 16, y + 17, 32 * remaining / 8000, 3, 1, color);
    }
  }

  function drawBlock(ctx, p) {
    const x = center(p.x), y = center(p.y);
    rect(ctx, x - 19, y - 19, 38, 38, 6, '#514776');
    rect(ctx, x - 19, y - 19, 38, 34, 6, '#a38fc9');
    rect(ctx, x - 16, y - 15, 32, 29, 4, '#78669e');
    ctx.fillStyle = '#564d80';
    for (let i = -1; i <= 1; i++) {
      ctx.fillRect(x + i * 6 - 2, y + i * 6 - 3, 5, 5);
      ctx.fillRect(x - i * 6 - 2, y + i * 6 - 3, 5, 5);
    }
  }

  function face(ctx, dir, time, shield) {
    ctx.save();
    ctx.rotate(Math.atan2(DIR[dir][1], DIR[dir][0]));
    if (shield) {
      ctx.strokeStyle = '#bc9aff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 31, 0, Math.PI * 2);
      ctx.stroke();
    }
    const reach = 30 + 4 * Math.sin(time / 145);
    rect(ctx, 16, -2.2, reach - 15, 4.4, 1, '#ff628a');
    ctx.fillStyle = '#ff628a';
    ctx.fillRect(reach - 1, -5, 6, 4);
    ctx.fillRect(reach - 1, 1, 6, 4);
    rect(ctx, -20, -21, 42, 42, 11, '#1ac99b');
    rect(ctx, -20, -21, 42, 39, 11, '#65ffb1');
    rect(ctx, -14, -19, 24, 3, 2, '#a0ffd1');
    for (const dy of [-10, 10]) {
      rect(ctx, 2, dy - 6, 10, 12, 4, '#0a2232');
      rect(ctx, 6, dy - 4, 3.5, 3.5, 1, 'white');
      rect(ctx, 15, dy * .43 - 1.4, 2.8, 2.8, 1, '#15b681');
    }
    ctx.restore();
  }

  function snake(ctx, game, time, fade, animate) {
    const { body, previous, direction } = game;
    const travel = animate && previous ? Math.min(1, game.accumulator / (game.interval * .68)) : 1;
    const movement = 1 - (1 - travel) ** 2;
    for (let i = body.length - 1; i >= 0; i--) {
      const cell = body[i];
      const before = previous?.[i];
      let x = center(cell.x), y = center(cell.y);
      if (before && movement < 1) {
        // 穿墙不在棋盘中央插值，避免出现横跨屏幕的残影。
        if (Math.abs(before.x - cell.x) <= 1) x += (before.x - cell.x) * (1 - movement) * U;
        if (Math.abs(before.y - cell.y) <= 1) y += (before.y - cell.y) * (1 - movement) * U;
      }
      const ratio = i / (body.length - 1);
      const hue = Math.round(153 + ratio * 30);
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, fade * 1.6 - ratio * .65));
      glow(ctx, 0, 0, 48, i < 4 ? '#2affad' : '#1cebe1', .24);
      if (i === 0) {
        face(ctx, direction, time, game.shield);
      } else {
        const s = 37 - ratio * 3;
        const left = -s / 2;
        rect(ctx, left, left, s, s, 8, 'hsl(' + hue + ' 80% 38%)');
        rect(ctx, left, left, s, s - 3.5, 8, 'hsl(' + hue + ' 91% ' + (64 - ratio * 14) + '%)');
        rect(ctx, left + 5, left + 3, s - 10, 2.8, 2, '#e3fff966');
        rect(ctx, left + 5, left + 8, 4, 4, 1, '#d6fff836');
      }
      ctx.restore();
    }
  }

  class Renderer {
    constructor(board) {
      this.ctx = board.getContext('2d');
      this.grid = makeGrid();
      this.effects = new Effects();
      board.width = board.height = SIDE;
    }

    event(event, enabled) { this.effects.emit(event, U, enabled); }

    draw(game, time, dt, endMs, animate) {
      const ctx = this.ctx;
      ctx.drawImage(this.grid, 0, 0);
      if (!animate) time = 0;
      if (game.status === 'ready') {
        for (const [x, y, r] of [[3,5,5],[11,3,4],[13,10,6],[2,13,3],[15,14,4]]) {
          sparkle(ctx, center(x), center(y), r, '#7462bfaa');
        }
      }
      for (const block of game.obstacles) drawBlock(ctx, block);
      if (game.food) drawItem(ctx, game.food, time);
      if (game.bonus) drawItem(ctx, game.bonus, time, game.bonus.until - game.elapsed);
      const fade = animate && game.status === 'over' ? endMs / 530 : 0;
      snake(ctx, game, time, fade, animate);
      this.effects.paint(ctx, SIDE, dt);
    }
  }
  window.Snake.Renderer = Renderer;
})();
