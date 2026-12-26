(() => {
  'use strict';
  const { art } = window.Snake;
  const byId = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, '0');
  const timer = ms => pad(Math.floor(ms / 60000)) + ':' + pad(Math.floor(ms / 1000) % 60);
  const labels = {
    ready: ['play', '开始游戏'], running: ['pause', '暂停游戏'],
    paused: ['play', '继续游戏'], over: ['restart', '再来一局'], won: ['restart', '再来一局']
  };
  const reasons = { wall: '撞到了边界', self: '碰到了自己', block: '撞到了障碍物' };
  const directions = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down'
  };

  function text(node, value) {
    if (node.textContent !== value) node.textContent = value;
  }

  class Interface {
    constructor(game, storage, audio) {
      this.game = game;
      this.audio = audio;
      this.storage = storage;
      this.root = document.querySelector('.arcade');
      this.board = byId('board');
      this.modes = document.querySelectorAll('[data-mode]');
      this.difficulties = document.querySelectorAll('[data-difficulty]');
      this.options = {
        audio: true,
        effects: !matchMedia('(prefers-reduced-motion: reduce)').matches,
        pad: matchMedia('(pointer: coarse), (max-width: 920px)').matches
      };
      for (const key of Object.keys(this.options)) {
        let value;
        try { value = storage.getItem('neon-snake.' + key); } catch {}
        if (value === 'true' || value === 'false') this.options[key] = value === 'true';
      }
      art.decorate();
      art.skyline();
      window.addEventListener('resize', art.skyline);
      this.settings();
    }

    settings() {
      const { audio, pad } = this.options;
      this.audio.enabled = audio;
      for (const [key, value] of Object.entries(this.options)) byId(key + '-enabled').checked = value;
      const sound = byId('sound');
      sound.title = audio ? '关闭音效' : '打开音效';
      sound.setAttribute('aria-pressed', audio);
      sound.querySelector('use').setAttribute('href', audio ? '#sound-on' : '#sound-off');
      document.querySelector('.dpad').hidden = !pad || this.game.status === 'ready';
    }

    update(key, value) {
      this.options[key] = value;
      try { this.storage.setItem('neon-snake.' + key, String(value)); } catch {}
      this.settings();
    }

    panel() {
      const { mode, difficulty, status } = this.game;
      this.root.dataset.state = status;
      byId('prompt').hidden = status !== 'ready';
      for (const btn of [...this.modes, ...this.difficulties]) {
        btn.setAttribute('aria-pressed', btn.dataset.mode === mode || btn.dataset.difficulty === difficulty);
        btn.disabled = status !== 'ready';
      }
      const [symbol, label] = labels[status];
      byId('action').querySelector('use').setAttribute('href', '#' + symbol);
      text(byId('action').querySelector('span'), label);
      byId('retry').hidden = status !== 'paused' && status !== 'running';
      byId('overlay').hidden = true;
      this.settings();
    }

    score(best) {
      const g = this.game;
      art.digits(byId('score'), g.score, '#5afac2');
      art.digits(byId('best'), best, '#ffda75');
      text(byId('length'), pad(g.body.length));
      text(byId('level'), pad(g.level));
      text(byId('time'), timer(g.elapsed));
      const buffs = [];
      const seconds = t => Math.ceil((t - g.elapsed) / 1000) + 's';
      if (g.shield) buffs.push('护盾');
      if (g.elapsed < g.freezeUntil) buffs.push('减速 ' + seconds(g.freezeUntil));
      if (g.elapsed < g.doubleUntil) buffs.push('双倍 ' + seconds(g.doubleUntil));
      const line = buffs.join('|');
      if (line !== this.lastBuffs) {
        this.lastBuffs = line;
        byId('buffs').replaceChildren(...buffs.map(name => {
          const badge = document.createElement('span');
          badge.textContent = name;
          return badge;
        }));
      }
    }

    overlay(record) {
      const { status, reason, score, body, elapsed } = this.game;
      const paused = status === 'paused';
      const won = status === 'won';
      text(byId('eyebrow'), paused ? 'PAUSED' : won ? 'YOU WIN' : 'GAME OVER');
      text(byId('headline'), paused ? '游戏暂停' : won ? '完美通关' : '游戏结束');
      const detail = '得分 ' + score + '   ·   长度 ' + body.length + '   ·   ' + timer(elapsed);
      const badge = record && !paused ? '刷新最高纪录！' : '';
      text(byId('summary'), [reasons[reason], badge, detail].filter(Boolean).join('\n'));
      text(byId('again'), labels[status][1]);
      byId('overlay').hidden = false;
    }

    bind(actions) {
      const { start, pause, toggle, restart, reset, turn } = actions;
      const tap = () => {
        this.audio.unlock();
        this.audio.play('tap');
      };
      for (const key of Object.keys(this.options)) {
        byId(key + '-enabled').addEventListener('change', e => {
          this.update(key, e.target.checked);
          tap();
        });
      }
      byId('sound').onclick = () => { this.update('audio', !this.options.audio); tap(); };
      for (const btn of this.modes) btn.onclick = () => { tap(); reset(btn.dataset.mode); };
      for (const btn of this.difficulties) btn.onclick = () => { tap(); reset(undefined, btn.dataset.difficulty); };
      byId('action').onclick = byId('again').onclick = toggle;
      byId('menu').onclick = () => { tap(); reset(); };
      byId('retry').onclick = restart;
      for (const id of ['settings', 'help']) {
        const dialog = byId(id === 'settings' ? 'settings' : 'help-dialog');
        byId('open-' + id).onclick = () => { tap(); pause(); dialog.showModal(); };
        for (const btn of dialog.querySelectorAll('.close')) btn.onclick = () => { tap(); dialog.close(); };
      }

      window.addEventListener('blur', pause);
      document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
      document.addEventListener('keydown', e => {
        if (e.ctrlKey || e.altKey || e.metaKey || document.querySelector('dialog[open]')) return;
        const dir = directions[e.code];
        if (!dir && !['KeyR', 'Space', 'Escape'].includes(e.code)) return;
        e.preventDefault();
        if (e.repeat) return;
        if (dir) turn(dir);
        if (e.code === 'Space') toggle();
        if (e.code === 'Escape') pause();
        if (e.code === 'KeyR') restart();
      });

      for (const button of document.querySelectorAll('[data-dir]')) {
        button.onpointerdown = e => {
          if (e.button === 0) { e.preventDefault(); turn(button.dataset.dir); }
        };
        button.onclick = e => { if (e.detail === 0) turn(button.dataset.dir); };
      }

      // 持续拖动时每段有效位移都能转向，短按棋盘只用于开局。
      let pointer = null;
      this.board.onpointerdown = e => {
        if (!e.isPrimary || e.button !== 0) return;
        this.board.setPointerCapture(e.pointerId);
        pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
      };
      const swipe = e => {
        if (pointer?.id !== e.pointerId) return;
        const dx = e.clientX - pointer.x;
        const dy = e.clientY - pointer.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 15) return;
        turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
        pointer.x = e.clientX;
        pointer.y = e.clientY;
      };
      this.board.onpointermove = swipe;
      this.board.onpointercancel = () => { pointer = null; };
      this.board.onpointerup = e => {
        if (pointer?.id !== e.pointerId) return;
        swipe(e);
        if (this.game.status === 'ready') start();
        pointer = null;
      };
    }
  }

  window.Snake.Interface = Interface;
})();
