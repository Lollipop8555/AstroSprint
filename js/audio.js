/* ==========================================================================
   星际狂飙 · 星域航行音效

   全部音效与氛围合成器均在运行时生成，不依赖外部音频资源。
   ========================================================================== */

(function (global) {
  'use strict';

  var MUTE_KEY = 'astro-sprint-muted-v1';

  // A minor / F major / C major / G major — one chord per bar.
  var CHORDS = [
    { bass: 110.0, tones: [440.0, 523.25, 659.25, 880.0] },
    { bass: 87.31, tones: [349.23, 440.0, 523.25, 698.46] },
    { bass: 130.81, tones: [392.0, 523.25, 659.25, 783.99] },
    { bass: 98.0, tones: [392.0, 493.88, 587.33, 783.99] }
  ];
  var ARP = [0, 1, 2, 1, 3, 2, 1, 2, 0, 1, 2, 1, 3, 2, 1, 2];
  var COLLECT_SEMITONES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function SoundEngine() {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.noiseBuf = null;

    this.muted = this.loadMuted();

    this.musicOn = false;
    this.musicTimer = null;
    this.step = 0;
    this.nextStepTime = 0;
    this.bpm = 108;
    this.stepDur = 60 / this.bpm / 4;
  }

  SoundEngine.prototype.loadMuted = function () {
    try {
      return global.localStorage.getItem(MUTE_KEY) === '1';
    } catch (err) {
      return false;
    }
  };

  SoundEngine.prototype.saveMuted = function () {
    try {
      global.localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch (err) {
      /* storage may be unavailable on file:// or private mode — ignore */
    }
  };

  SoundEngine.prototype.init = function () {
    if (this.ctx) return true;

    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return false;

    try {
      this.ctx = new AC();
    } catch (err) {
      this.ctx = null;
      return false;
    }

    var ctx = this.ctx;

    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0.0001 : 0.9;
    this.master.connect(ctx.destination);

    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.92;
    this.sfxBus.connect(this.master);

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.0001;
    this.musicBus.connect(this.master);

    // One second of white noise, reused by every noise-based effect.
    var length = Math.floor(ctx.sampleRate * 1);
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = buffer;

    return true;
  };

  SoundEngine.prototype.resume = function () {
    if (!this.init()) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(function () {});
    }
  };

  SoundEngine.prototype.setMuted = function (muted) {
    this.muted = !!muted;
    this.saveMuted();
    if (this.ctx && this.master) {
      var t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(this.muted ? 0.0001 : 0.9, t, 0.018);
    }
  };

  SoundEngine.prototype.toggleMute = function () {
    this.setMuted(!this.muted);
    return this.muted;
  };

  /* ------------------------------------------------------------------------
     Low-level synthesis helpers
     ------------------------------------------------------------------------ */

  SoundEngine.prototype._toneAt = function (freq, when, opts) {
    if (!this.ctx) return;
    opts = opts || {};

    var ctx = this.ctx;
    var dur = opts.dur || 0.15;
    var vol = opts.vol === undefined ? 0.1 : opts.vol;
    var attack = opts.attack === undefined ? 0.006 : opts.attack;
    var bus = opts.dest || this.sfxBus;

    var osc = ctx.createOscillator();
    var gain = ctx.createGain();

    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(18, freq), when);
    if (opts.to) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(18, opts.to), when + dur);
    }

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), when + Math.min(attack, dur * 0.5));
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(when);
    osc.stop(when + dur + 0.04);
  };

  SoundEngine.prototype._noiseAt = function (when, opts) {
    if (!this.ctx || !this.noiseBuf) return;
    opts = opts || {};

    var ctx = this.ctx;
    var dur = clamp(opts.dur || 0.15, 0.02, 0.95);
    var vol = opts.vol === undefined ? 0.1 : opts.vol;
    var bus = opts.dest || this.sfxBus;

    var src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;

    var filter = ctx.createBiquadFilter();
    filter.type = opts.type || 'lowpass';
    filter.Q.value = opts.q === undefined ? 0.7 : opts.q;
    filter.frequency.setValueAtTime(Math.max(30, opts.from || 1400), when);
    if (opts.to) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(30, opts.to), when + dur);
    }

    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), when + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(when, Math.random() * 0.12, dur + 0.02);
  };

  SoundEngine.prototype._tone = function (freq, opts) {
    if (!this.ctx) return;
    opts = opts || {};
    this._toneAt(freq, this.ctx.currentTime + (opts.delay || 0), opts);
  };

  SoundEngine.prototype._noise = function (opts) {
    if (!this.ctx) return;
    opts = opts || {};
    this._noiseAt(this.ctx.currentTime + (opts.delay || 0), opts);
  };

  /* ------------------------------------------------------------------------
     Gameplay SFX
     ------------------------------------------------------------------------ */

  SoundEngine.prototype.collect = function (streak) {
    if (!this.ctx) return;
    var i = clamp(streak || 0, 0, COLLECT_SEMITONES.length - 1);
    var freq = 523.25 * Math.pow(2, COLLECT_SEMITONES[i] / 12);
    var now = this.ctx.currentTime;
    this._toneAt(freq, now, { type: 'sine', dur: 0.13, vol: 0.07 });
    this._toneAt(freq * 2, now + 0.012, { type: 'triangle', dur: 0.085, vol: 0.022 });
    this._noiseAt(now, { dur: 0.05, type: 'highpass', from: 5200, vol: 0.016 });
  };

  SoundEngine.prototype.powerup = function (type) {
    if (!this.ctx) return;
    var now = this.ctx.currentTime;
    var seq = type === 'boost'
      ? [329.63, 440, 554.37, 659.25, 880, 1108.73]
      : type === 'magnet'
        ? [440, 554.37, 659.25, 880, 987.77]
        : [392, 523.25, 659.25, 783.99, 1046.5];
    var step = type === 'boost' ? 0.06 : 0.075;
    for (var i = 0; i < seq.length; i++) {
      this._toneAt(seq[i], now + i * step, { type: 'triangle', dur: 0.22, vol: 0.075 });
      this._toneAt(seq[i] / 2, now + i * step, { type: 'sine', dur: 0.2, vol: 0.055 });
    }
    this._noiseAt(now, { dur: 0.3, type: 'bandpass', from: 700, to: 3200, vol: 0.04 });
  };

  SoundEngine.prototype.cannon = function () {
    if (!this.ctx) return;
    var now = this.ctx.currentTime;
    this._toneAt(980, now, { to: 170, type: 'sawtooth', dur: 0.16, vol: 0.085 });
    this._toneAt(1400, now, { to: 320, type: 'square', dur: 0.09, vol: 0.035 });
    this._noiseAt(now, { dur: 0.14, type: 'highpass', from: 2400, to: 800, vol: 0.05 });
  };

  SoundEngine.prototype.meteorBreak = function () {
    if (!this.ctx) return;
    var now = this.ctx.currentTime;
    this._noiseAt(now, { dur: 0.34, type: 'lowpass', from: 1800, to: 140, vol: 0.16 });
    this._toneAt(170, now, { to: 55, type: 'square', dur: 0.22, vol: 0.055 });
    this._toneAt(560, now + 0.02, { to: 900, type: 'triangle', dur: 0.12, vol: 0.035 });
  };

  SoundEngine.prototype.armorPing = function () {
    if (!this.ctx) return;
    var now = this.ctx.currentTime;
    this._toneAt(1480, now, { to: 980, type: 'triangle', dur: 0.1, vol: 0.055 });
    this._toneAt(2220, now + 0.012, { type: 'sine', dur: 0.09, vol: 0.032 });
    this._noiseAt(now, { dur: 0.07, type: 'highpass', from: 3800, vol: 0.035 });
  };

  SoundEngine.prototype.warp = function () {
    if (!this.ctx) return;
    var now = this.ctx.currentTime;
    this._noiseAt(now, {
      dur: 0.56,
      type: 'bandpass',
      from: 280,
      to: 3200,
      vol: 0.075,
      q: 0.85
    });
    this._toneAt(220, now, { to: 660, type: 'sine', dur: 0.42, vol: 0.07 });
    this._toneAt(440, now + 0.08, { to: 880, type: 'triangle', dur: 0.32, vol: 0.036 });
  };

  SoundEngine.prototype.shieldHit = function () {
    if (!this.ctx) return;
    var now = this.ctx.currentTime;
    this._toneAt(880, now, { to: 1480, type: 'sine', dur: 0.18, vol: 0.085 });
    this._toneAt(1318.5, now + 0.025, { type: 'triangle', dur: 0.14, vol: 0.045 });
    this._noiseAt(now, { dur: 0.14, type: 'highpass', from: 2600, vol: 0.05 });
  };

  SoundEngine.prototype.boostCrash = function () {
    if (!this.ctx) return;
    var now = this.ctx.currentTime;
    this._noiseAt(now, { dur: 0.26, type: 'bandpass', from: 2400, to: 380, vol: 0.14, q: 0.8 });
    this._toneAt(180, now, { to: 60, type: 'triangle', dur: 0.22, vol: 0.1 });
  };

  SoundEngine.prototype.crash = function () {
    if (!this.ctx) return;
    var now = this.ctx.currentTime;
    this._noiseAt(now, { dur: 0.9, type: 'lowpass', from: 2400, to: 70, vol: 0.27 });
    this._toneAt(230, now, { to: 40, type: 'sawtooth', dur: 0.62, vol: 0.11 });
    this._toneAt(86, now + 0.03, { to: 34, type: 'sine', dur: 0.8, vol: 0.15 });
  };

  SoundEngine.prototype.tierUp = function () {
    if (!this.ctx) return;
    var now = this.ctx.currentTime;
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      this._toneAt(notes[i], now + i * 0.065, { type: 'triangle', dur: 0.22, vol: 0.065 });
    }
    this._noiseAt(now, { dur: 0.45, type: 'bandpass', from: 900, to: 3600, vol: 0.03 });
  };

  SoundEngine.prototype.start = function () {
    if (!this.ctx) return;
    var now = this.ctx.currentTime;
    var notes = [261.63, 329.63, 392, 523.25, 659.25, 783.99];
    for (var i = 0; i < notes.length; i++) {
      this._toneAt(notes[i], now + i * 0.055, { type: 'triangle', dur: 0.26, vol: 0.07 });
    }
    this._toneAt(65.41, now, { to: 130.81, type: 'sawtooth', dur: 0.4, vol: 0.045 });
    this._noiseAt(now, { dur: 0.45, type: 'bandpass', from: 380, to: 3000, vol: 0.045 });
  };

  SoundEngine.prototype.gameOver = function () {
    if (!this.ctx) return;
    var now = this.ctx.currentTime;
    var notes = [440, 349.23, 293.66, 220, 164.81];
    for (var i = 0; i < notes.length; i++) {
      this._toneAt(notes[i], now + 0.08 + i * 0.145, { type: 'triangle', dur: 0.32, vol: 0.07 });
    }
    this._toneAt(65, now + 0.08, { to: 38, type: 'sine', dur: 0.95, vol: 0.12 });
  };

  SoundEngine.prototype.uiClick = function () {
    this._tone(620, { to: 880, type: 'sine', dur: 0.06, vol: 0.055 });
  };

  SoundEngine.prototype.uiBack = function () {
    this._tone(520, { to: 310, type: 'sine', dur: 0.08, vol: 0.045 });
  };

  /* ------------------------------------------------------------------------
     Ambient synth loop
     ------------------------------------------------------------------------ */

  SoundEngine.prototype.startMusic = function () {
    if (!this.ctx || this.musicOn || this.muted) return;

    var ctx = this.ctx;
    this.musicOn = true;
    this.step = 0;
    this.nextStepTime = ctx.currentTime + 0.08;

    var t = ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(t);
    this.musicBus.gain.setValueAtTime(0.0001, t);
    this.musicBus.gain.linearRampToValueAtTime(0.78, t + 0.35);

    var self = this;
    this.musicTimer = global.setInterval(function () {
      self._scheduleMusic();
    }, 55);
    this._scheduleMusic();
  };

  SoundEngine.prototype.stopMusic = function () {
    if (this.musicTimer) {
      global.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.musicOn = false;

    if (this.ctx && this.musicBus) {
      var t = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(t);
      this.musicBus.gain.setTargetAtTime(0.0001, t, 0.09);
    }
  };

  SoundEngine.prototype._scheduleMusic = function () {
    if (!this.musicOn || !this.ctx) return;

    var horizon = this.ctx.currentTime + 0.18;
    var guard = 0;

    while (this.nextStepTime < horizon && guard < 16) {
      this._scheduleStep(this.step, this.nextStepTime);
      this.nextStepTime += this.stepDur;
      this.step = (this.step + 1) % 64;
      guard++;
    }
  };

  SoundEngine.prototype._scheduleStep = function (step, t) {
    var bar = Math.floor(step / 16) % 4;
    var s = step % 16;
    var chord = CHORDS[bar];
    var bus = this.musicBus;
    var stepDur = this.stepDur;

    // Bass pulse
    if (s % 4 === 0) {
      this._toneAt(chord.bass, t, { type: 'triangle', dur: stepDur * 3.1, vol: 0.105, attack: 0.02, dest: bus });
    }
    if (s === 14) {
      this._toneAt(chord.bass * 2, t, { type: 'triangle', dur: 0.16, vol: 0.04, dest: bus });
    }

    // Kick / snare / hats
    if (s % 8 === 0) {
      this._toneAt(145, t, { to: 44, type: 'sine', dur: 0.2, vol: 0.19, dest: bus });
    }
    if (s % 8 === 4) {
      this._noiseAt(t, { dur: 0.12, type: 'bandpass', from: 1600, to: 1050, vol: 0.05, q: 0.8, dest: bus });
    }
    if (s % 2 === 1) {
      this._noiseAt(t, { dur: 0.032, type: 'highpass', from: 6400, vol: 0.02, dest: bus });
    }

    // Arpeggio
    var tone = chord.tones[ARP[s]];
    this._toneAt(tone, t, { type: 'triangle', dur: stepDur * 1.65, vol: 0.03, attack: 0.008, dest: bus });
    if (s % 8 === 0) {
      this._toneAt(tone / 2, t, { type: 'sine', dur: stepDur * 3, vol: 0.036, attack: 0.015, dest: bus });
    }
  };

  global.AstroAudio = { SoundEngine: SoundEngine };
})(window);
