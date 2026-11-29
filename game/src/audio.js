// Spanwright — sound: tiny synthesised blips through WebAudio, no audio files.
// The context starts on the first user gesture; silent until then.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  ensure() {
    if (!this.context) {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) this.context = new AudioContextClass();
      } catch {
        this.context = null;
      }
    }
    if (this.context && this.context.state === 'suspended') this.context.resume();
  }

  tone(frequency, duration, type, gainValue, slideTo) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(gainValue || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  place() { this.tone(520, 0.08, 'triangle', 0.07, 700); }
  snap() { this.tone(180, 0.18, 'sawtooth', 0.09, 60); }
  thud(strength) { this.tone(90, 0.12, 'sine', Math.min(0.14, 0.03 + strength * 0.0002), 50); }
  win() {
    this.tone(523, 0.14, 'triangle', 0.09);
    setTimeout(() => this.tone(659, 0.14, 'triangle', 0.09), 130);
    setTimeout(() => this.tone(784, 0.28, 'triangle', 0.1), 260);
  }
  lose() { this.tone(320, 0.4, 'sawtooth', 0.06, 90); }
}
