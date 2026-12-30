// Shells, burst shapes, light blooms and shooting stars.
import { COLORS, glow } from './particles.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = list => list[Math.floor(Math.random() * list.length)];
const PALETTE = [COLORS.gold, COLORS.gold, COLORS.blue, COLORS.red, COLORS.silver, COLORS.green, COLORS.violet];
const TYPES = ['sphere', 'sphere', 'willow', 'ring', 'crackle', 'palm'];

// Spread particles in 3D, then project to 2D so bursts look like real spheres.
export function burst(ps, x, y, { type = 'sphere', color = COLORS.gold, count = 120, speed = 200, size = 1.8, ttl = 1.8 } = {}) {
  const tilt = rand(.25, .9), spin = rand(0, 6.28);
  const n = type === 'palm' ? Math.round(count * .5) : count;
  const arms = 9;
  for (let i = 0; i < n; i++) {
    let vx, vy, v = speed * rand(.9, 1.05);
    const o = { color, size, ttl: ttl * rand(.75, 1.2), drag: 1.7, g: 55 };
    if (type === 'ring') {
      const a = i / n * 6.283;
      const rx = Math.cos(a) * v, ry = Math.sin(a) * v * tilt;
      vx = rx * Math.cos(spin) - ry * Math.sin(spin);
      vy = rx * Math.sin(spin) + ry * Math.cos(spin);
    } else if (type === 'palm') {
      const a = (i % arms) / arms * 6.283 + spin + rand(-.04, .04);
      v = speed * rand(.35, 1.15);
      vx = Math.cos(a) * v; vy = Math.sin(a) * v - 25;
      o.g = 90; o.lag = 7;
    } else {
      const u = rand(-1, 1), a = rand(0, 6.283), r = Math.sqrt(1 - u * u);
      if (type !== 'sphere') v *= rand(.55, 1);
      vx = Math.cos(a) * r * v; vy = Math.sin(a) * r * v;
      if (type === 'willow') { o.ttl *= 1.7; o.drag = 1.5; o.g = 62; o.lag = 3.5; o.size = size * .8; }
      if (type === 'crackle') { o.crackle = true; o.size = size * .85; }
    }
    ps.spark(x, y, vx, vy, o);
  }
}

export class Sky {
  constructor(ps, audio) {
    this.ps = ps; this.audio = audio;
    this.shells = []; this.blooms = []; this.stars = [];
    this.next = .2; this.nextStar = 3;
  }

  bloom(x, y, radius, color, alpha = .5) { this.blooms.push({ x, y, radius, color, alpha, life: 0 }); }

  launch(w, h, scale) {
    const x = rand(.06, .94) * w;
    const ty = rand(.08, .52) * h;
    const depth = rand(.35, 1);           // smaller = farther away
    this.shells.push({
      x, sx: x + rand(-40, 40), ty, depth: depth * scale, t: 0, dur: rand(.9, 1.4),
      color: pick(PALETTE), type: pick(TYPES)
    });
  }

  update(dt, w, h, rate, quality, ambient) {
    const unit = Math.min(1.25, Math.max(.6, Math.min(w, h) / 750));
    if (ambient) {
      if ((this.next -= dt) <= 0) {
        this.launch(w, h, unit);
        this.next = rand(.35, 1.3) / rate;
      }
      if ((this.nextStar -= dt) <= 0) {
        this.stars.push({ x: rand(.1, .9) * w, y: rand(.03, .3) * h, vx: rand(380, 620) * pick([-1, 1]), vy: rand(130, 260), life: 0 });
        this.nextStar = rand(5, 11);
      }
    }

    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.t += dt / s.dur;
      const e = 1 - (1 - Math.min(1, s.t)) ** 2;
      const x = s.sx + (s.x - s.sx) * e, y = h * .8 + (s.ty - h * .8) * e;
      this.ps.spark(x, y, rand(-8, 8), rand(5, 30), { ttl: .35, size: 1.3 * s.depth, color: COLORS.gold, g: 30 });
      if (s.t >= 1) {
        const opts = { type: s.type, color: s.color, count: Math.round(130 * s.depth * quality), speed: 250 * s.depth, size: 1.9 * s.depth, ttl: 1.7 };
        burst(this.ps, x, y, opts);
        if (Math.random() < .35) burst(this.ps, x, y, { ...opts, type: 'sphere', color: COLORS.white, count: Math.round(36 * quality), speed: 90 * s.depth });
        this.bloom(x, y, 190 * s.depth, s.color, .38);
        for (let k = 0; k < 3; k++) this.ps.puffAt(x + rand(-40, 40) * s.depth, y + rand(-30, 30) * s.depth, rand(60, 120) * s.depth, .4, rand(4, 6), 6, 2);
        this.audio.distant(s.depth);
        this.shells.splice(i, 1);
      }
    }

    for (let i = this.blooms.length - 1; i >= 0; i--) if ((this.blooms[i].life += dt) > 1) this.blooms.splice(i, 1);
    for (let i = this.stars.length - 1; i >= 0; i--) {
      const s = this.stars[i];
      s.life += dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.life > .9) this.stars.splice(i, 1);
    }
  }

  draw(ctx) {
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.blooms) {
      ctx.globalAlpha = b.alpha * (1 - b.life) ** 2;
      ctx.drawImage(glow(b.color), b.x - b.radius, b.y - b.radius, b.radius * 2, b.radius * 2);
    }
    ctx.lineWidth = 1.4;
    for (const s of this.stars) {
      const tx = s.x - s.vx * .16, ty = s.y - s.vy * .16;
      const g = ctx.createLinearGradient(s.x, s.y, tx, ty);
      g.addColorStop(0, 'rgba(235,242,255,.95)');
      g.addColorStop(1, 'rgba(235,242,255,0)');
      ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, s.life / .9));
      ctx.strokeStyle = g;
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(tx, ty); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  clear() { this.shells.length = this.blooms.length = this.stars.length = 0; }
}
