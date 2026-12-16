/* ============================================================
   Limpia la Casa de Larguiro — sonido chiptune con Web Audio
   Sin archivos de audio: todo se sintetiza en el navegador.
   ============================================================ */
(function () {
  'use strict';

  let ctx = null;
  let master = null;
  let sfxBus = null;
  let musicBus = null;
  let noiseSrc = null;
  let scrubGain = null;
  let scrubFilter = null;
  let muted = false;
  let scrubbing = false;
  let musicTimer = null;
  let nextStep = 0;
  let step = 0;

  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  /* Melodía alegre en Do mayor (32 corcheas) y bajos por compás */
  const MELODY = [
    76, 79, 81, 79, 76, 74, 72, 74,
    76, 79, 84, 83, 81, 79, 76, 74,
    72, 76, 79, 76, 74, 72, 69, 72,
    74, 77, 81, 79, 79, 76, 74, 71
  ];
  const BASS = [48, 48, 45, 45, 41, 41, 43, 43, 48, 48, 45, 45, 50, 50, 43, 43];
  const SPARKLE = [88, 0, 0, 0, 84, 0, 0, 0, 91, 0, 0, 0, 88, 0, 0, 0, 86, 0, 0, 0, 84, 0, 0, 0, 86, 0, 0, 0, 83, 0, 0, 0];
  const STEP_TIME = 60 / 104 / 2;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.85;
      master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
      musicBus = ctx.createGain(); musicBus.gain.value = 0.85; musicBus.connect(master);
      startScrubNoise();
      nextStep = ctx.currentTime + 0.15;
      musicTimer = setInterval(scheduleMusic, 90);
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    } catch (err) {
      ctx = null;
      return false;
    }
  }

  function setMuted(v) {
    muted = !!v;
    if (master && ctx) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.02);
    }
  }

  function tone(freq, dur, type, vol, when, dest, slideTo) {
    if (!ctx) return;
    const t0 = when == null ? ctx.currentTime : when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, vol || 0.05), t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(dest || sfxBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function scheduleMusic() {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (nextStep < now - 0.5) nextStep = now + 0.08;
    while (nextStep < now + 0.25) {
      const s = step % 32;
      // melodía
      if (MELODY[s]) {
        tone(midi(MELODY[s]), STEP_TIME * 0.82, 'square', 0.022, nextStep, musicBus);
        tone(midi(MELODY[s] + 12), STEP_TIME * 0.5, 'triangle', 0.012, nextStep, musicBus);
      }
      // bajo cada 2 corcheas
      if (s % 2 === 0) {
        const b = BASS[(s / 2) % BASS.length];
        tone(midi(b), STEP_TIME * 1.7, 'triangle', 0.055, nextStep, musicBus);
        if (s % 4 === 2) tone(midi(b + 7), STEP_TIME * 0.9, 'triangle', 0.025, nextStep, musicBus);
      }
      // chispas
      if (SPARKLE[s]) tone(midi(SPARKLE[s]), 0.12, 'triangle', 0.014, nextStep, musicBus);
      nextStep += STEP_TIME;
      step++;
    }
  }

  function startScrubNoise() {
    const len = Math.floor(ctx.sampleRate * 1.5);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.06 * white) / 1.06;
      data[i] = last * 3.2;
    }
    noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buf;
    noiseSrc.loop = true;
    scrubFilter = ctx.createBiquadFilter();
    scrubFilter.type = 'bandpass';
    scrubFilter.frequency.value = 800;
    scrubFilter.Q.value = 0.7;
    scrubGain = ctx.createGain();
    scrubGain.gain.value = 0;
    noiseSrc.connect(scrubFilter);
    scrubFilter.connect(scrubGain);
    scrubGain.connect(sfxBus);
    noiseSrc.start();
  }

  function setScrub(on, intensity) {
    scrubbing = !!on;
    if (!ctx || !scrubGain) return;
    const now = ctx.currentTime;
    const k = Math.max(0, Math.min(1, intensity == null ? 0.6 : intensity));
    scrubGain.gain.setTargetAtTime(scrubbing ? 0.028 + k * 0.04 : 0, now, 0.04);
    scrubFilter.frequency.setTargetAtTime(520 + k * 760, now, 0.05);
  }

  /* ---------- efectos ---------- */
  function blip(freq, dur, type, vol) {
    if (!ensure()) return;
    tone(freq || 560, dur || 0.06, type || 'square', vol || 0.035);
  }
  function click() { blip(620, 0.05, 'square', 0.03); tone(930, 0.05, 'square', 0.02, (ctx ? ctx.currentTime : 0) + 0.035); }
  function back() { blip(420, 0.06, 'square', 0.03); if (ctx) tone(300, 0.07, 'square', 0.025, ctx.currentTime + 0.045); }
  function cleanTick() { if (ctx) tone(1500 + Math.random() * 500, 0.035, 'square', 0.013); }
  function pickup() {
    if (!ensure()) return;
    const t = ctx.currentTime;
    [880, 1175, 1568].forEach((f, i) => tone(f, 0.1, 'square', 0.045, t + i * 0.06));
    tone(2093, 0.16, 'triangle', 0.035, t + 0.18);
  }
  function buy() {
    if (!ensure()) return;
    const t = ctx.currentTime;
    [660, 880, 1100, 1320].forEach((f, i) => { tone(f, 0.11, 'square', 0.045, t + i * 0.055); tone(f * 2, 0.08, 'triangle', 0.02, t + i * 0.055); });
  }
  function deny() {
    if (!ensure()) return;
    const t = ctx.currentTime;
    tone(180, 0.12, 'square', 0.04, t, null, 130);
    tone(130, 0.14, 'square', 0.035, t + 0.12, null, 90);
  }
  function hint() {
    if (!ensure()) return;
    const t = ctx.currentTime;
    tone(1047, 0.35, 'triangle', 0.06, t);
    tone(1319, 0.4, 'triangle', 0.05, t + 0.09);
    tone(1568, 0.45, 'triangle', 0.04, t + 0.18);
  }
  function pause() { blip(330, 0.08, 'triangle', 0.05); }
  function resume() { blip(440, 0.08, 'triangle', 0.05); if (ctx) tone(660, 0.1, 'triangle', 0.045, ctx.currentTime + 0.07); }
  function star(i) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const base = 880 + i * 220;
    tone(base, 0.12, 'square', 0.04, t); tone(base * 1.5, 0.2, 'triangle', 0.035, t + 0.05);
  }
  function complete() {
    if (!ensure()) return;
    const t = ctx.currentTime + 0.03;
    const mel = [
      [523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.18],
      [988, 0.56, 0.12], [1047, 0.68, 0.14], [1319, 0.84, 0.26], [1568, 1.06, 0.4]
    ];
    mel.forEach((m) => {
      tone(m[0], m[2], 'square', 0.055, t + m[1]);
      tone(m[0] / 2, m[2], 'triangle', 0.04, t + m[1]);
    });
    [523, 659, 784, 1047].forEach((f) => tone(f, 0.55, 'triangle', 0.03, t + 1.06));
  }
  function levelStart() {
    if (!ensure()) return;
    const t = ctx.currentTime;
    [392, 523, 659].forEach((f, i) => tone(f, 0.11, 'square', 0.04, t + i * 0.08));
  }
  function bossHit() {
    if (!ctx) return;
    tone(150, 0.1, 'sawtooth', 0.03, ctx.currentTime, null, 90);
  }

  window.LarguiroSound = {
    ensure, setMuted, isMuted: () => muted, setScrub, blip, click, back,
    cleanTick, pickup, buy, deny, hint, pause, resume, star, complete, levelStart, bossHit
  };
})();
