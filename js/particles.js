// Pooled particle system: glowing sparks with tails, plus soft smoke.
const rand = (a, b) => a + Math.random() * (b - a);

export const COLORS = {
  gold: '255,188,82', silver: '205,222,255', blue: '80,150,255',
  red: '255,76,66', white: '255,248,232', green: '110,235,170', violet: '190,130,255'
};

const sprites = new Map();
export function glow(rgb) {
  let s = sprites.get(rgb);
  if (!s) {
    s = document.createElement('canvas');
    s.width = s.height = 64;
    const g = s.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(.12, `rgba(${rgb},.95)`);
    grad.addColorStop(.4, `rgba(${rgb},.22)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    sprites.set(rgb, s);
  }
  return s;
}

function smokeSprite() {
  const s = document.createElement('canvas');
  s.width = s.height = 128;
  const g = s.getContext('2d');
  for (let i = 0; i < 18; i++) {
    const x = rand(36, 92), y = rand(36, 92), r = rand(18, 36);
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(135,145,172,.13)');
    grad.addColorStop(1, 'rgba(135,145,172,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  return s;
}

export class Particles {
  constructor(max, maxSmoke) {
    this.max = max; this.maxSmoke = maxSmoke;
    this.sparks = []; this.smoke = []; this.pool = [];
    this.puff = smokeSprite();
  }

  spark(x, y, vx, vy, o = {}) {
    if (this.sparks.length >= this.max) return;
    const p = this.pool.pop() || {};
    p.x = p.px = x; p.y = p.py = y; p.vx = vx; p.vy = vy;
    p.life = 0;
    p.ttl = o.ttl ?? 1.6;
    p.size = o.size ?? 2;
    p.color = o.color ?? COLORS.gold;
    p.drag = o.drag ?? 1.5;
    p.g = o.g ?? 60;
    p.lag = o.lag ?? 14;          // lower = longer tail
    p.crackle = o.crackle ?? false;
    this.sparks.push(p);
  }

  puffAt(x, y, size, alpha = .5, ttl = 4, vx = 0, vy = -6) {
    if (this.smoke.length >= this.maxSmoke) this.smoke.shift();
    this.smoke.push({ x, y, vx: vx + rand(-6, 6), vy, size, alpha, ttl, life: 0, rot: rand(0, 6.28) });
  }

  update(dt) {
    const s = this.sparks;
    for (let i = s.length - 1; i >= 0; i--) {
      const p = s[i];
      p.life += dt;
      if (p.life >= p.ttl) {
        this.pool.push(p);
        s[i] = s[s.length - 1]; s.pop();
        continue;
      }
      const d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vy = p.vy * d + p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const k = Math.min(1, p.lag * dt);
      p.px += (p.x - p.px) * k; p.py += (p.y - p.py) * k;
    }
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const m = this.smoke[i];
      m.life += dt;
      if (m.life >= m.ttl) { this.smoke.splice(i, 1); continue; }
      m.x += m.vx * dt; m.y += m.vy * dt; m.size += 16 * dt;
    }
  }

  draw(ctx) {
    ctx.globalCompositeOperation = 'source-over';
    for (const m of this.smoke) {
      const t = m.life / m.ttl;
      ctx.globalAlpha = m.alpha * Math.min(1, t * 6) * (1 - t);
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot + t);
      ctx.drawImage(this.puff, -m.size / 2, -m.size / 2, m.size, m.size);
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const p of this.sparks) {
      const t = p.life / p.ttl;
      let a = 1 - t * t;
      if (p.crackle && t > .55) a *= Math.random() < .5 ? 0 : 1.4;
      if (a <= 0) continue;
      ctx.globalAlpha = Math.min(1, a) * .6;
      ctx.strokeStyle = `rgb(${p.color})`;
      ctx.lineWidth = p.size * .7;
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.globalAlpha = Math.min(1, a);
      const d = p.size * 4.5;
      ctx.drawImage(glow(p.color), p.x - d / 2, p.y - d / 2, d, d);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  clear() { this.pool.push(...this.sparks); this.sparks.length = 0; this.smoke.length = 0; }
}
