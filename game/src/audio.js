/**
 * Procedural offline Web Audio API sound effects & upbeat autumn bluegrass loop.
 * Produces zero network requests and degrades cleanly when audio is locked or muted.
 */

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicActive = false;
    this.beatIndex = 0;
    this.musicTimer = 0;
  }

  /**
   * Unlocks or creates the AudioContext on the first user gesture.
   */
  unlock() {
    if (typeof window === 'undefined') return;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    if (!this.ctx) {
      try {
        this.ctx = new Ctor();
      } catch {
        this.ctx = null;
        return;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  canPlay() {
    return !this.muted && this.ctx && this.ctx.state === 'running';
  }

  tone(freqStart, freqEnd, duration, type = 'triangle', gainPeak = 0.14, delay = 0) {
    if (!this.canPlay()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noiseBurst(duration, filterFreq = 1200, gainPeak = 0.1) {
    if (!this.canPlay()) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.value = gainPeak;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
  }

  playJump() {
    this.tone(240, 510, 0.13, 'triangle', 0.14);
    this.noiseBurst(0.07, 900, 0.06);
  }

  playFlutter() {
    this.tone(360, 620, 0.11, 'sine', 0.11);
    this.noiseBurst(0.09, 1500, 0.08);
  }

  playDash() {
    this.noiseBurst(0.18, 1900, 0.13);
    this.tone(540, 290, 0.14, 'sawtooth', 0.08);
    this.playGobble(0.07);
  }

  playGobble(volume = 0.11) {
    if (!this.canPlay()) return;
    // Expressive rapid warbling turkey gobble
    const notes = [620, 480, 660, 500, 610];
    notes.forEach((n, idx) => {
      this.tone(n, n * 0.86, 0.045, 'triangle', volume, idx * 0.038);
    });
  }

  playCorn(combo = 1) {
    const pitch = 523.25 * Math.pow(1.06, Math.min(combo, 8));
    this.tone(pitch, pitch * 1.25, 0.11, 'triangle', 0.13);
    this.tone(pitch * 1.5, pitch * 1.5, 0.09, 'sine', 0.07, 0.045);
  }

  playCloseCall() {
    this.tone(740, 988, 0.11, 'triangle', 0.15);
    this.tone(1174, 1480, 0.16, 'sine', 0.13, 0.06);
  }

  playKnifeSwish() {
    this.noiseBurst(0.14, 3100, 0.08);
    this.tone(1400, 720, 0.11, 'sine', 0.05);
  }

  playOvenRoar() {
    this.noiseBurst(0.26, 420, 0.12);
    this.tone(135, 76, 0.24, 'sawtooth', 0.07);
  }

  playSpotted() {
    this.tone(440, 660, 0.09, 'square', 0.08);
    this.tone(660, 880, 0.14, 'square', 0.09, 0.08);
  }

  playLungeTelegraph() {
    this.tone(260, 195, 0.14, 'sawtooth', 0.09);
  }

  playSlip() {
    this.tone(720, 220, 0.22, 'sine', 0.12);
  }

  playHit() {
    this.noiseBurst(0.18, 650, 0.15);
    this.tone(210, 90, 0.22, 'sawtooth', 0.14);
    this.playGobble(0.09);
  }

  playStageClear() {
    const chord = [392, 493.88, 587.33, 783.99];
    chord.forEach((f, idx) => this.tone(f, f, 0.18, 'triangle', 0.12, idx * 0.07));
  }

  playEscapeFanfare() {
    const melody = [392, 493.88, 587.33, 783.99, 659.25, 783.99, 1046.5];
    melody.forEach((f, idx) => this.tone(f, f * 1.01, 0.22, 'triangle', 0.13, idx * 0.085));
  }

  playCaughtSting() {
    const notes = [349.23, 329.63, 311.13, 261.63];
    notes.forEach((f, idx) => this.tone(f, f * 0.94, 0.26, 'sawtooth', 0.1, idx * 0.15));
  }

  /**
   * Advances a cheerful, non-intrusive bluegrass banjo-pluck loop during live play.
   */
  updateMusic(dt, isPlaying, intensity = 1) {
    if (!isPlaying || !this.canPlay()) return;
    const stepSeconds = Math.max(0.135, 0.19 - (intensity - 1) * 0.025);
    this.musicTimer += dt;
    if (this.musicTimer < stepSeconds) return;
    this.musicTimer -= stepSeconds;

    // G-major country bluegrass bounce pattern
    const melody = [
      392.0, 493.88, 587.33, 493.88,
      659.25, 587.33, 493.88, 440.0,
      392.0, 493.88, 587.33, 783.99,
      659.25, 587.33, 440.0, 392.0,
    ];
    const bass = [196.0, 0, 293.66, 0, 164.81, 0, 220.0, 0];
    const note = melody[this.beatIndex % melody.length];
    const bassNote = bass[this.beatIndex % bass.length];

    this.tone(note, note * 0.995, 0.11, 'triangle', 0.032);
    if (bassNote > 0) {
      this.tone(bassNote, bassNote * 0.98, 0.14, 'sine', 0.042);
    }
    this.beatIndex += 1;
  }
}
