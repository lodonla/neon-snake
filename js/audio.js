(() => {
  'use strict';
  // 短促的振荡器音效，第一次用户操作时才创建音频上下文。
  const sounds = {
    tap: [430, 620, .055], eat: [600, 1160, .105],
    bonus: [540, 1680, .19], level: [720, 1930, .28],
    protected: [340, 760, .18], over: [295, 54, .43], won: [480, 1680, .46]
  };

  class Audio {
    unlock() {
      if (!this.enabled) return;
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      try {
        this.ctx ??= new AudioContext();
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      } catch { this.ctx = null; }
    }

    play(type) {
      if (!this.enabled || !this.ctx) return;
      const [start, end, duration] = sounds[type] || sounds.bonus;
      const now = this.ctx.currentTime;
      const tone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      tone.type = type === 'over' ? 'triangle' : 'square';
      tone.frequency.setValueAtTime(start, now);
      tone.frequency.exponentialRampToValueAtTime(end, now + duration);
      gain.gain.setValueAtTime(.0001, now);
      gain.gain.exponentialRampToValueAtTime(type === 'over' ? .12 : .042, now + .007);
      gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
      tone.connect(gain).connect(this.ctx.destination);
      tone.start(now);
      tone.stop(now + duration);
    }
  }
  window.Snake.Audio = Audio;
})();
