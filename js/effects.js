(() => {
  'use strict';
  const colors = { eat: '#76ffcf', over: '#ff6188', freeze: '#85ddff', shield: '#be9cff', protected: '#be9cff' };
  const names = { freeze: '减速 6s', double: '双倍 10s', shield: '护盾', protected: '护盾抵挡', level: '升级！' };
  class Effects {
    constructor() { this.clear(); }
    clear() { this.particles = []; this.labels = []; }

    emit(event, unit, enabled) {
      const { type, pos, chain, points } = event;
      const color = colors[type] || '#ffdb70';
      const x = (pos.x + .5) * unit;
      const y = (pos.y + .5) * unit;
      const text = points ? '+' + points + (chain ? '  连吃奖励' : '') : names[type];
      if (text) this.labels.push({ text, x, y, color, lift: type === 'level' ? 36 : 0, age: 0 });
      if (!enabled) return;
      const count = type === 'over' || type === 'won' ? 40 : 15;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 45 + Math.random() * 155;
        this.particles.push({
          x, y, color: i % 3 ? color : '#fff',
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          size: 3 + Math.random() * 5, age: 0, lifetime: .26 + Math.random() * .34
        });
      }
    }

    paint(ctx, size, dt) {
      ctx.save();
      const secs = dt / 1000;
      this.particles = this.particles.filter(p => {
        p.age += secs;
        p.x += p.vx * secs;
        p.y += p.vy * secs;
        p.vy += secs * 290;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, 1 - p.age / p.lifetime);
        ctx.fillRect(p.x, p.y, p.size, p.size);
        return p.age < p.lifetime;
      });
      ctx.font = 'bold 24px "Microsoft YaHei UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#10132c';
      this.labels = this.labels.filter(p => {
        p.age += secs;
        ctx.globalAlpha = Math.min(1, Math.max(0, (.92 - p.age) * 3));
        ctx.fillStyle = p.color;
        const x = Math.max(90, Math.min(size - 90, p.x));
        const y = Math.max(29 + p.lift, p.y - 28 - p.age * 60) - p.lift;
        ctx.strokeText(p.text, x, y);
        ctx.fillText(p.text, x, y);
        return p.age < .92;
      });
      ctx.restore();
    }
  }
  window.Snake.Effects = Effects;
})();
