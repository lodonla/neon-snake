(() => {
  'use strict';
  const SIZE = 18;
  const SPEED = { easy: 230, normal: 175, hard: 125 };
  const DIR = { right: [1, 0], down: [0, 1], left: [-1, 0], up: [0, -1] };
  const OPPOSITE = { right: 'left', left: 'right', up: 'down', down: 'up' };
  const ITEMS = ['gold', 'freeze', 'shield', 'double'];
  const cell = (x, y) => ({ x, y });
  const same = (a, b) => !!b && a.x === b.x && a.y === b.y;
  const key = p => p.y * SIZE + p.x;

  class Game {
    constructor(mode = 'classic', difficulty = 'normal', random = Math.random) {
      this.random = random;
      this.reset(mode, difficulty);
    }

    reset(mode = this.mode, difficulty = this.difficulty) {
      this.mode = mode;
      this.difficulty = difficulty;
      this.status = 'ready';
      this.reason = '';
      this.body = [
        cell(10, 6), cell(9, 6), cell(8, 6), cell(7, 6),
        cell(7, 7), cell(7, 8), cell(7, 9), cell(7, 10),
        cell(6, 10), cell(5, 10), cell(4, 10), cell(3, 10)
      ];
      this.previous = null;
      this.direction = 'right';
      this.queue = [];
      this.obstacles = mode === 'challenge' ? [
        cell(3, 3), cell(4, 3), cell(3, 4), cell(13, 2), cell(13, 3), cell(14, 3),
        cell(3, 14), cell(4, 14), cell(4, 15), cell(13, 14), cell(14, 14), cell(14, 13)
      ] : [];
      this.food = cell(14, 6);
      this.bonus = null;
      this.shield = false;
      this.doubleUntil = this.freezeUntil = 0;
      this.elapsed = this.accumulator = 0;
      this.score = this.eaten = this.chain = 0;
      this.lastFood = -Infinity;
      this.events = [];
    }

    get level() { return 1 + Math.floor(this.eaten / 5); }
    get interval() {
      const ms = Math.max(70, SPEED[this.difficulty] - (this.level - 1) * 10);
      return this.elapsed < this.freezeUntil ? ms * 1.5 : ms;
    }

    start() {
      if (this.status === 'ready' || this.status === 'paused') this.status = 'running';
    }

    pause() {
      if (this.status === 'running') this.status = 'paused';
    }

    turn(dir) {
      if (this.status !== 'running' || !DIR[dir] || this.queue.length >= 2) return false;
      // 用最后一个待执行方向判断掉头，允许在两次移动之间预输入拐弯。
      const from = this.queue.at(-1) || this.direction;
      if (dir === from || dir === OPPOSITE[from]) return false;
      this.queue.push(dir);
      return true;
    }

    advance(dt) {
      if (this.status !== 'running') return;
      while (dt > 0 && this.status === 'running') {
        const interval = this.interval;
        const timeLeft = interval - this.accumulator;
        const thaw = this.freezeUntil > this.elapsed ? this.freezeUntil - this.elapsed : Infinity;
        const delta = Math.min(dt, timeLeft, thaw);
        this.elapsed += delta;
        this.accumulator += delta;
        dt -= delta;
        if (this.bonus && this.elapsed >= this.bonus.until) this.bonus = null;
        if (delta < timeLeft) {
          // 跨越变速时刻时，按新速度换算已走过的格子比例。
          if (delta === thaw) this.accumulator *= this.interval / interval;
          continue;
        }
        this.accumulator = 0;
        this.move();
      }
    }

    next(dir) {
      const [dx, dy] = DIR[dir];
      const p = cell(this.body[0].x + dx, this.body[0].y + dy);
      if (this.mode === 'wrap') {
        p.x = (p.x + SIZE) % SIZE;
        p.y = (p.y + SIZE) % SIZE;
      }
      return p;
    }

    collision(p) {
      if (p.x < 0 || p.y < 0 || p.x >= SIZE || p.y >= SIZE) return 'wall';
      if (this.obstacles.some(b => same(p, b))) return 'block';
      // 未吃到食物时，蛇尾在同一帧腾出格子。
      const solid = this.body.length - (same(p, this.food) ? 0 : 1);
      if (this.body.some((b, i) => i < solid && same(p, b))) return 'self';
      return '';
    }

    move() {
      this.direction = this.queue.shift() || this.direction;
      const head = this.next(this.direction);
      const hit = this.collision(head);
      if (hit) {
        this.previous = null;
        if (this.shield) {
          this.shield = false;
          this.queue.length = 0;
          const safe = Object.keys(DIR).find(d => d !== OPPOSITE[this.direction] && !this.collision(this.next(d)));
          if (safe) {
            this.direction = safe;
          } else {
            // 三面被堵时把蛇尾变为新蛇头，留给玩家一次转向机会。
            this.body.reverse();
            const [a, b] = this.body;
            this.direction = Object.keys(DIR).find(d => DIR[d][0] === a.x - b.x && DIR[d][1] === a.y - b.y);
          }
          this.events.push({ type: 'protected', pos: this.body[0] });
          return;
        }
        this.reason = hit;
        this.status = 'over';
        this.events.push({ type: 'over', pos: this.body[0] });
        return;
      }

      this.previous = this.body;
      this.body = [head, ...this.body];
      if (same(head, this.food)) {
        this.eat(head);
      } else {
        this.body.pop();
        if (same(head, this.bonus)) this.collect(head);
      }
    }

    eat(pos) {
      this.chain = this.elapsed - this.lastFood <= 3000 ? Math.min(5, this.chain + 1) : 0;
      this.lastFood = this.elapsed;
      const points = (10 + 2 * this.chain) * (this.doubleUntil > this.elapsed ? 2 : 1);
      this.score += points;
      this.eaten++;
      this.events.push({ type: 'eat', pos, points, chain: this.chain });
      this.food = null;
      this.food = this.freeCell();
      // 空间不足时先撤掉限时道具，给普通果实留出位置。
      if (!this.food && this.bonus) {
        this.bonus = null;
        this.food = this.freeCell();
      }
      if (!this.food) {
        this.status = 'won';
        this.events.push({ type: 'won', pos });
        return;
      }
      if (this.eaten % 5 === 0) {
        this.events.push({ type: 'level', pos });
        if (this.mode === 'challenge' && this.obstacles.length < 24) {
          const block = this.freeCell(p => Math.abs(p.x - pos.x) + Math.abs(p.y - pos.y) >= 5
            && this.obstacles.every(b => Math.abs(p.x - b.x) + Math.abs(p.y - b.y) > 2));
          if (block) this.obstacles.push(block);
        }
      }
      if (this.mode === 'challenge' && this.eaten % 3 === 0 && !this.bonus) {
        const target = this.freeCell();
        if (target) {
          const type = ITEMS[Math.floor(this.random() * ITEMS.length)];
          this.bonus = { ...target, type, until: this.elapsed + 8000 };
        }
      }
    }

    freeCell(allow = () => true) {
      const occupied = new Set([...this.body, ...this.obstacles, this.food, this.bonus].filter(Boolean).map(key));
      const free = [];
      for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
          const p = cell(x, y);
          if (!occupied.has(key(p)) && allow(p)) free.push(p);
        }
      }
      return free.length ? free[Math.floor(this.random() * free.length)] : null;
    }

    collect(pos) {
      const { type } = this.bonus;
      this.bonus = null;
      const points = type === 'gold' ? (this.elapsed < this.doubleUntil ? 100 : 50) : 0;
      if (type === 'freeze') this.freezeUntil = this.elapsed + 6000;
      if (type === 'double') this.doubleUntil = this.elapsed + 10000;
      if (type === 'shield') this.shield = true;
      this.score += points;
      this.events.push({ type, points, pos });
    }
  }

  class Records {
    constructor(storage) {
      this.storage = storage;
      this.values = {};
    }

    get(mode) {
      if (mode in this.values) return this.values[mode];
      let value;
      try { value = Number(this.storage.getItem('neon-snake.best.' + mode)); } catch {}
      this.values[mode] = Number.isSafeInteger(value) && value > 0 ? value : 0;
      return this.values[mode];
    }

    save(mode, value) {
      if (value <= this.get(mode)) return;
      this.values[mode] = value;
      try { this.storage.setItem('neon-snake.best.' + mode, String(value)); } catch {}
    }
  }

  const core = { Game, Records, SIZE, DIR };
  if (typeof module !== 'undefined') module.exports = core;
  else window.Snake = core;
})();
