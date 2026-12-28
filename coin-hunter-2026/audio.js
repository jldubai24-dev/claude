/* Coin Hunter 2026 — sound: bgm.mp3 loop + WebAudio synthesized SFX */
(function () {
  'use strict';
  const CH = (window.CH = window.CH || {});

  const A = {
    ctx: null, out: null, fx: null, bgmEl: null,
    bgmOn: true, sfxOn: true,

    _bgm: function () {
      if (!this.bgmEl) this.bgmEl = document.getElementById('bgm');
      return this.bgmEl;
    },

    bgmSync: function () {
      const el = this._bgm();
      if (!el) return;
      el.loop = true;
      el.volume = 0.36;
      if (this.bgmOn && !document.hidden) {
        try { const p = el.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
      } else {
        try { el.pause(); } catch (e) {}
      }
    },

    unlock: function () {
      this.bgmSync();
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          const c = this.ctx = new AC();
          this.out = c.createGain();
          this.out.gain.value = 1;
          this.out.connect(c.destination);
          this.fx = c.createGain();
          this.fx.gain.value = this.sfxOn ? 0.5 : 0;
          this.fx.connect(this.out);
        }
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(function () {});
      } catch (e) {}
    },

    setSfx: function (v) {
      this.sfxOn = !!v;
      if (this.fx) this.fx.gain.value = this.sfxOn ? 0.5 : 0;
    },

    setBgm: function (v) {
      this.bgmOn = !!v;
      this.bgmSync();
    },

    tone: function (freq, dur, vol, type, slideTo, delay) {
      const c = this.ctx;
      if (!c || !this.sfxOn) return;
      try {
        const t0 = c.currentTime + (delay || 0);
        const o = c.createOscillator(), g = c.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, t0);
        if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g);
        g.connect(this.fx);
        o.start(t0);
        o.stop(t0 + dur + 0.03);
      } catch (e) {}
    },

    play: function (name, extra) {
      if (!this.sfxOn) return;
      if (!this.ctx) this.unlock();
      try {
        const x = typeof extra === 'number' ? extra : 0;
        if (name === 'coin') {
          const base = 880 * Math.pow(1.03, Math.min(x, 16));
          this.tone(base, 0.09, 0.26, 'triangle');
          this.tone(base * 1.5, 0.16, 0.2, 'triangle', null, 0.055);
        } else if (name === 'rare') {
          const seq = [784, 988, 1175, 1480, 1976];
          for (let i = 0; i < seq.length; i++) this.tone(seq[i], 0.2, 0.22, 'triangle', null, i * 0.07);
        } else if (name === 'capsule') {
          const seq = [523, 659, 784, 1047, 1319];
          for (let i = 0; i < seq.length; i++) this.tone(seq[i], 0.26, 0.22, 'square', null, i * 0.07);
          this.tone(1568, 0.5, 0.18, 'triangle', null, 0.36);
        } else if (name === 'ping') {
          this.tone(1320, 0.5, 0.14, 'sine', 520);
        } else if (name === 'combo') {
          this.tone(660 + x * 60, 0.11, 0.13, 'square', 990);
        } else if (name === 'upgrade') {
          const seq = [523, 784, 1047];
          for (let i = 0; i < seq.length; i++) this.tone(seq[i], 0.3, 0.22, 'triangle', null, i * 0.08);
        } else if (name === 'deny') {
          this.tone(180, 0.18, 0.2, 'sawtooth', 120);
        } else if (name === 'tap') {
          this.tone(1046, 0.05, 0.1, 'sine');
        } else if (name === 'stage') {
          this.tone(392, 0.22, 0.18, 'triangle', 784);
        } else if (name === 'step') {
          this.tone(520, 0.07, 0.14, 'triangle', 660);
          this.tone(390, 0.06, 0.1, 'triangle', 460, 0.07);
        }
      } catch (e) {}
    }
  };

  CH.Audio = A;
})();
