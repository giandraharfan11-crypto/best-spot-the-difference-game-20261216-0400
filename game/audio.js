"use strict";
/* Procedural WebAudio: soft gamelan-flavoured plucks for music, bright blips for play.
   Everything is synthesised; the game ships no audio files and loads nothing. */
const SoundBox = {
  ctx: null, master: null, muted: false, musicTimer: null, step: 0,
  ensure() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    return true;
  },
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  },
  tone(freq, dur, type, vol, when, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + (when || 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  },
  click() { this.tone(660, 0.08, "triangle", 0.12); },
  found(combo) {
    const base = 523.25 * Math.pow(1.059, Math.min(combo, 8));
    this.tone(base, 0.22, "sine", 0.26);
    this.tone(base * 1.5, 0.3, "sine", 0.2, 0.07);
    this.tone(base * 2, 0.36, "triangle", 0.14, 0.14);
  },
  wrong() { this.tone(196, 0.28, "sawtooth", 0.1, 0, 130); },
  hint() { this.tone(1046, 0.18, "sine", 0.16); this.tone(1568, 0.26, "sine", 0.12, 0.1); },
  win() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, 0.5, "triangle", 0.22, i * 0.13));
    this.tone(2093, 0.8, "sine", 0.12, 0.7);
  },
  lose() { [392, 329.63, 261.63].forEach((f, i) => this.tone(f, 0.42, "triangle", 0.18, i * 0.18)); },
  tick() { this.tone(1174.66, 0.07, "square", 0.045); },
  star(i) { this.tone(880 * Math.pow(1.25, i), 0.4, "triangle", 0.16); },
  startMusic() {
    if (!this.ensure() || this.musicTimer) return;
    // Pelog-flavoured pentatonic loop: metallophone pluck + low gong every bar.
    const scale = [261.63, 311.13, 349.23, 392.0, 466.16, 523.25, 622.25, 698.46];
    const melody = [4, -1, 5, 4, 3, -1, 4, 2, 1, -1, 2, 3, 4, -1, -1, -1,
                    5, -1, 6, 5, 4, -1, 5, 3, 2, -1, 3, 4, 2, -1, -1, -1];
    const tick = () => {
      if (!this.muted) {
        const note = melody[this.step % melody.length];
        if (note >= 0) {
          this.tone(scale[note], 0.55, "sine", 0.075);
          this.tone(scale[note] * 2.76, 0.2, "sine", 0.02);
        }
        if (this.step % 16 === 0) this.tone(130.81, 1.6, "sine", 0.09);
        if (this.step % 4 === 2) this.tone(1567.98, 0.12, "triangle", 0.018);
      }
      this.step++;
    };
    tick();
    this.musicTimer = setInterval(tick, 340);
  },
};
