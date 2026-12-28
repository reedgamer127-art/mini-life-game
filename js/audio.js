/**
 * Procedural Web Audio API Sound Engine
 * Generates realistic nature, movement, breathing, water, campfire,
 * vehicle, and UI sounds with zero external audio file dependencies.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
    this.ambienceNodes = [];
    this.ambienceTimers = [];
    this.lastStepTime = 0;
    this.lastBreathTime = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.65;
    this.masterGain.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.65, this.ctx.currentTime, 0.05);
    }
    if (this.muted && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    return this.muted;
  }

  /**
   * Speaks any message aloud using Web Speech API AI voices.
   * Uses a deeper warm pitch for Tushar and a lighter pitch for Her.
   */
  speak(text, speaker = 'Tushar') {
    if (this.muted || !('speechSynthesis' in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      // Strip emojis so TTS reads cleanly
      const clean = text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim();
      if (!clean) return;

      const utter = new SpeechSynthesisUtterance(clean);
      const voices = window.speechSynthesis.getVoices();
      const isHer = speaker.toLowerCase().includes('her') || speaker.toLowerCase().includes('friend');

      if (voices.length > 0) {
        const engVoices = voices.filter((v) => v.lang.startsWith('en'));
        if (isHer) {
          utter.voice = engVoices.find((v) => /female|samantha|victoria|karen|zira|google uk english female/i.test(v.name)) || engVoices[0] || voices[0];
        } else {
          utter.voice = engVoices.find((v) => /male|daniel|alex|rishi|david|google uk english male/i.test(v.name)) || engVoices[0] || voices[0];
        }
      }
      utter.pitch = isHer ? 1.18 : 0.92;
      utter.rate = 0.98;
      utter.volume = 0.95;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech errors if browser blocks autoplay
    }
  }

  _createNoiseBuffer(duration = 2) {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Pink/brown-ish smoothing for natural wind & water
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.5;
    }
    return buffer;
  }

  stopAmbience() {
    this.ambienceNodes.forEach((n) => {
      try { n.stop?.(); } catch {}
      try { n.disconnect?.(); } catch {}
    });
    this.ambienceNodes = [];
    this.ambienceTimers.forEach((t) => clearInterval(t));
    this.ambienceTimers = [];
  }

  /**
   * Starts realistic layered ambience for a scene:
   * 'forest' | 'waterfall' | 'night' | 'campfire' | 'sunny' | 'cafe' | 'market'
   */
  setAmbience(preset) {
    this.init();
    this.stopAmbience();

    const noiseBuf = this._createNoiseBuffer(3);

    // Wind & rustling leaves layer
    if (['forest', 'waterfall', 'sunny', 'night'].includes(preset)) {
      const src = this.ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = preset === 'night' ? 320 : 480;
      filter.Q.value = 1.2;

      const gain = this.ctx.createGain();
      gain.gain.value = preset === 'night' ? 0.08 : 0.14;

      // Gentle wind gust LFO
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.18;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 160;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      src.start();
      lfo.start();
      this.ambienceNodes.push(src, lfo, filter, gain);
    }

    // Waterfall / rushing stream layer
    if (preset === 'waterfall') {
      const src = this.ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.22;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start();
      this.ambienceNodes.push(src, filter, gain);
    }

    // Birds chirping in forest / sunny / waterfall
    if (['forest', 'waterfall', 'sunny'].includes(preset)) {
      const timer = setInterval(() => {
        if (this.muted || !this.ctx || Math.random() > 0.65) return;
        this.playBirdChirp();
      }, 2200);
      this.ambienceTimers.push(timer);
    }

    // Campfire crackle
    if (preset === 'campfire') {
      const timer = setInterval(() => {
        if (this.muted || !this.ctx) return;
        this.playCrackle();
      }, 180);
      this.ambienceTimers.push(timer);
    }
  }

  playBirdChirp() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const base = 2200 + Math.random() * 1400;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.35, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(base * 0.9, now + 0.14);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playCrackle() {
    if (!this.ctx || Math.random() > 0.55) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120 + Math.random() * 600, now);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playFootstep(surface = 'dirt') {
    if (!this.ctx) return;
    const now = performance.now();
    if (now - this.lastStepTime < 340) return;
    this.lastStepTime = now;

    const t = this.ctx.currentTime;
    const buf = this._createNoiseBuffer(0.12);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = surface === 'water' ? 950 : surface === 'wood' ? 280 : 420;
    filter.Q.value = 1.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(surface === 'water' ? 0.18 : 0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t);
  }

  /** Huffing and puffing sound when climbing hills or getting tired */
  playHuffPuff() {
    if (!this.ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastBreathTime < 1400) return;
    this.lastBreathTime = nowMs;

    const t = this.ctx.currentTime;
    const buf = this._createNoiseBuffer(0.5);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, t);
    filter.frequency.linearRampToValueAtTime(340, t + 0.35);
    filter.Q.value = 2.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.14, t + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t);
  }

  playSplash() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const buf = this._createNoiseBuffer(0.45);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, t);
    filter.frequency.exponentialRampToValueAtTime(450, t + 0.4);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t);
  }

  playCameraShutter() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1200, t);
    osc.frequency.exponentialRampToValueAtTime(300, t + 0.05);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  playRacketHit() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(380, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  playChime(freq = 523.25) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [freq, freq * 1.25, freq * 1.5].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.001, t + idx * 0.07);
      gain.gain.linearRampToValueAtTime(0.09, t + idx * 0.07 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.07 + 0.45);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t + idx * 0.07);
      osc.stop(t + idx * 0.07 + 0.48);
    });
  }
}
