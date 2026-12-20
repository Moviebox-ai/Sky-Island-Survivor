import type { GameSettings } from '../game/types';

export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicNoteIdx = 0;
  private windNode: AudioBufferSourceNode | null = null;
  private settings: GameSettings;
  private isPaused = false;
  private platformAudioEnabled = true;
  private weatherSource: AudioBufferSourceNode | null = null;
  private weatherGain: GainNode | null = null;
  private weatherKind = 'clear';
  private weatherLevel = -1;
  private nightEnabled = false;
  private nightGain: GainNode | null = null;
  private nightOscillators: OscillatorNode[] = [];

  constructor(settings: GameSettings) {
    this.settings = { ...settings };
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
      this.startAmbientMusic();
      this.startNightAmbience();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    this.applyVolumes();
  }

  public setPlatformAudioEnabled(enabled: boolean): void {
    this.platformAudioEnabled = enabled;
    this.applyVolumes();
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const muteMult = this.settings.muted || !this.platformAudioEnabled ? 0 : 1;
    const pauseMult = this.isPaused ? 0.15 : 1;
    this.masterGain.gain.setTargetAtTime(this.settings.masterVolume * muteMult, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * pauseMult * 0.42, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * muteMult * (this.isPaused ? 0 : 1), now, 0.03);
  }

  private startAmbientMusic(): void {
    if (!this.ctx || !this.musicGain) return;

    // Subtle filtered wind shimmer
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 1.8;
    }
    const wind = this.ctx.createBufferSource();
    wind.buffer = buffer;
    wind.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 360;
    filter.Q.value = 0.9;

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.25;

    wind.connect(filter);
    filter.connect(windGain);
    windGain.connect(this.musicGain);
    wind.start();
    this.windNode = wind;

    // Gentle sky pentatonic arpeggio loop
    const scaleHz = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const pattern = [0, 2, 4, 5, 4, 2, 3, 1];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running' || this.isPaused) return;
      const now = this.ctx.currentTime;
      const freq = scaleHz[pattern[this.musicNoteIdx % pattern.length]];
      this.musicNoteIdx++;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 2.25);
    }, 1500);
  }

  /** Enables a quiet synthesized nocturnal bed; state is remembered before audio unlock. */
  public setNightAmbience(enabled: boolean): void {
    if (this.nightEnabled === enabled) return;
    this.nightEnabled = enabled;
    if (!this.ctx || !this.nightGain) return;
    this.nightGain.gain.setTargetAtTime(enabled ? 0.035 : 0.0001, this.ctx.currentTime, 0.8);
  }

  private startNightAmbience(): void {
    if (!this.ctx || !this.musicGain || this.nightGain) return;
    const gain = this.ctx.createGain();
    gain.gain.value = this.nightEnabled ? 0.035 : 0.0001;
    gain.connect(this.musicGain);
    for (const frequency of [82.41, 123.47]) {
      const oscillator = this.ctx.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      oscillator.connect(gain);
      oscillator.start();
      this.nightOscillators.push(oscillator);
    }
    this.nightGain = gain;
  }

  public updateWeather(kind: string, intensity: number): void {
    if (!this.ctx || !this.sfxGain || this.isPaused) return;
    const supported = kind === 'rain' || kind === 'storm' || kind === 'snow' || kind === 'dust';
    if (!supported) {
      this.weatherGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
      if (this.weatherKind !== 'clear') {
        this.weatherSource?.stop(this.ctx.currentTime + 0.8);
        this.weatherSource?.disconnect();
        this.weatherGain?.disconnect();
        this.weatherSource = null;
        this.weatherGain = null;
        this.weatherKind = 'clear';
        this.weatherLevel = -1;
      }
      return;
    }
    if (this.weatherKind !== kind || !this.weatherSource || !this.weatherGain) {
      this.weatherSource?.stop();
      this.weatherSource?.disconnect();
      this.weatherGain?.disconnect();
      const length = Math.floor(this.ctx.sampleRate * 2);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let low = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.sin((i + 1) * 12.9898) * 43758.5453;
        const sample = (white - Math.floor(white)) * 2 - 1;
        low = (low + 0.035 * sample) / 1.035;
        data[i] = kind === 'rain' || kind === 'storm' ? sample * 0.34 : low * 0.8;
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = kind === 'storm' ? 900 : kind === 'rain' ? 1500 : 520;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.0001;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      source.start();
      this.weatherSource = source;
      this.weatherGain = gain;
      this.weatherKind = kind;
    }
    const level = Math.max(0, Math.min(1, intensity));
    if (Math.abs(level - this.weatherLevel) > 0.025) {
      this.weatherLevel = level;
      this.weatherGain.gain.setTargetAtTime(level * 0.11, this.ctx.currentTime, 0.35);
    }
  }

  public playThunder(): void {
    if (!this.ctx || !this.sfxGain || this.isPaused) return;
    const length = Math.floor(this.ctx.sampleRate * 1.4);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let low = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.sin((i + 1) * 91.7) * 12345.678;
      const sample = (white - Math.floor(white)) * 2 - 1;
      low = (low + 0.018 * sample) / 1.018;
      data[i] = low * (1 - i / length) * 2.2;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.42, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    source.start(now);
    source.stop(now + 1.4);
  }

  public playFootstep(): void {
    if (!this.ctx || !this.sfxGain || this.isPaused) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const pitchVar = 0.92 + Math.random() * 0.16;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115 * pitchVar, now);
    osc.frequency.exponentialRampToValueAtTime(48 * pitchVar, now + 0.065);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playJump(): void {
    if (!this.ctx || !this.sfxGain || this.isPaused) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.16);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playLand(impactSpeed: number): void {
    if (!this.ctx || !this.sfxGain || this.isPaused) return;
    const now = this.ctx.currentTime;
    const strength = Math.min(1, Math.max(0.25, impactSpeed / 18));
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    gain.gain.setValueAtTime(0.28 * strength, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playCrystalCollect(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + idx * 0.065;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.24, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  public playCheckpoint(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [392.0, 587.33].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.09;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playEnemyWarning(): void {
    if (!this.ctx || !this.sfxGain || this.isPaused) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.28);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playDamageHit(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.24);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playRelicCollect(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [659.25, 880.0, 1174.66].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + idx * 0.055;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  public playWindBoost(): void {
    if (!this.ctx || !this.sfxGain || this.isPaused) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.32);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playHeal(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [440.0, 554.37, 659.25].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.07;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }

  public playPortalActivate(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [261.63, 392.0, 523.25, 783.99].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.08;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }

  public playVictory(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [392.0, 493.88, 587.33, 783.99, 987.77].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.1;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  public playDefeat(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [329.63, 277.18, 220.0, 164.81].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.14;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  public dispose(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    for (const oscillator of this.nightOscillators) {
      try { oscillator.stop(); } catch { /* already stopped */ }
    }
    this.nightOscillators = [];
    this.nightGain?.disconnect();
    this.nightGain = null;
    try {
      this.windNode?.stop();
    } catch {
      // Ignore already stopped
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
