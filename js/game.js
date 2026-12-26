(() => {
  'use strict';
  const { Game, Records, Renderer, Audio, Interface } = window.Snake;
  let storage;
  try { storage = window.localStorage; } catch { /* 部分浏览器限制本地文件存储。 */ }
  const game = new Game();
  const records = new Records(storage);
  const audio = new Audio();
  const ui = new Interface(game, storage, audio);
  const view = new Renderer(ui.board);
  let previousTime = 0;
  let finishTime = 0;
  let lastBest;
  let resultVisible = false;

  function refresh() {
    ui.panel();
    ui.score(records.get(game.mode));
    view.draw(game, game.elapsed, 0, 0, ui.options.effects);
  }

  function reset(mode, difficulty) {
    game.reset(mode, difficulty);
    lastBest = records.get(game.mode);
    view.effects.clear();
    resultVisible = false;
    refresh();
  }

  function start() {
    audio.unlock();
    audio.play('tap');
    game.start();
    previousTime = performance.now();
    refresh();
  }

  function pause() {
    if (game.status !== 'running') return;
    game.pause();
    ui.panel();
    ui.overlay(false);
  }

  function restart() {
    reset();
    start();
  }

  function toggle() {
    if (game.status === 'running') {
      audio.play('tap');
      pause();
    } else if (game.status === 'over' || game.status === 'won') restart();
    else start();
  }

  function turn(direction) {
    if (game.status === 'ready') start();
    game.turn(direction);
  }

  function frame(time) {
    const dt = Math.max(0, Math.min(250, time - previousTime));
    previousTime = time;
    const animate = ui.options.effects;
    if (game.status === 'running') {
      game.advance(dt);
      for (const event of game.events) {
        view.event(event, animate);
        audio.play(event.type);
      }
      game.events.length = 0;
      records.save(game.mode, game.score);
      ui.score(records.get(game.mode));
      if (game.status !== 'running') {
        finishTime = time;
        ui.panel();
      }
      view.draw(game, game.elapsed, dt, 0, animate);
    } else if (game.status === 'ready') {
      if (animate) view.draw(game, time, 0, 0, true);
    } else if (game.status !== 'paused' && !resultVisible) {
      const endMs = time - finishTime;
      view.draw(game, game.elapsed, dt, endMs, animate);
      if (!animate || endMs > 550) {
        resultVisible = true;
        ui.overlay(game.score > lastBest);
      }
    }
    requestAnimationFrame(frame);
  }

  ui.bind({ start, pause, toggle, restart, reset, turn });
  reset();
  requestAnimationFrame(frame);
})();
