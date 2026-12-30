// All sound is synthesised with the Web Audio API: no audio files needed.
export class Sound {
  constructor() { this.enabled = true; this.ctx = null; }

  unlock() {                                     // call from a user gesture only
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? .7 : 0;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 2;
      this.buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.buffer.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    this.ctx.resume();
  }

  toggle() {
    this.enabled = !this.enabled;
    this.unlock();
    if (this.master) this.master.gain.value = this.enabled ? .7 : 0;
    return this.enabled;
  }

  noise({ delay = 0, dur = 1, from = 1000, to = 200, gain = .3, attack = .01, type = 'lowpass' }) {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    const c = this.ctx, t = c.currentTime + delay;
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.buffer; src.loop = true;
    f.type = type;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t); src.stop(t + dur + .05);
  }

  distant(depth) { this.noise({ delay: .25 + Math.max(0, 1 - depth) * .6, dur: 1.1, from: 420, to: 60, gain: .09 * depth }); }
  ignite() { this.noise({ dur: 1.7, from: 5200, to: 3200, gain: .09, attack: .2, type: 'highpass' }); }
  launch() { this.noise({ dur: 3.4, from: 500, to: 3600, gain: .22, attack: .4, type: 'bandpass' }); }
  boom() {
    this.noise({ dur: 2.8, from: 900, to: 40, gain: .9 });
    for (let i = 0; i < 40; i++) this.noise({ delay: .5 + Math.random() * 1.8, dur: .05, from: 6000, to: 3000, gain: .08, attack: .003, type: 'highpass' });
  }
}
