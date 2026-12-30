// The hero rocket: pad, fuse, ignition, ascent.
import { COLORS, glow } from './particles.js';

const rand = (a, b) => a + Math.random() * (b - a);

export class Rocket {
  constructor() { this.visible = false; }

  place(w, h) {
    this.size = Math.max(80, Math.min(150, h * .15));
    this.x = this.baseX = w / 2;
    this.padY = h * .93;
    this.y = this.startY = this.padY - this.size * .62;  // bottom of the body
    this.apex = h * .27;
    this.alpha = 0; this.fuse = 0; this.thrust = 0; this.visible = true;
  }

  // Point along the fuse, u = 0 at the free tip, 1 at the rocket.
  fusePoint(u) {
    const s = this.size;
    const p0 = [this.x + s * .42, this.y + s * .3], p1 = [this.x + s * .2, this.y + s * .42], p2 = [this.x + s * .02, this.y];
    const v = 1 - u;
    return [0, 1].map(i => v * v * p0[i] + 2 * v * u * p1[i] + u * u * p2[i]);
  }

  emitFuse(ps) {
    const [x, y] = this.fusePoint(this.fuse);
    for (let i = 0; i < 4; i++) ps.spark(x, y, rand(-55, 55), rand(-75, 35), { ttl: rand(.15, .45), size: rand(.5, 1.1), color: COLORS.gold, g: 220, lag: 20 });
    if (Math.random() < .2) ps.puffAt(x, y, 10, .35, 1.8, 0, -16);
  }

  fly(progress, time) {
    const e = Math.pow(progress, 2.1);                    // slow start, strong acceleration
    this.y = this.startY + (this.apex - this.startY) * e;
    this.x = this.baseX + Math.sin(time * 9) * 2 * progress + Math.sin(progress * Math.PI) * this.size * .12;
  }

  emitThrust(ps, quality) {
    const y = this.y + this.size * .04;
    for (let i = 0; i < Math.round(9 * quality * this.thrust); i++) {
      ps.spark(this.x + rand(-3, 3), y, rand(-38, 38), rand(90, 280), { ttl: rand(.25, 1), size: rand(.7, 1.9), color: Math.random() < .25 ? COLORS.white : COLORS.gold, g: 130, drag: 2.2 });
    }
    if (Math.random() < .55) ps.puffAt(this.x, y + 18, rand(20, 36), .6, rand(2.5, 4.5), rand(-14, 14), 14);
  }

  draw(ctx, time) {
    if (!this.visible || this.alpha <= 0) return;
    const s = this.size, w = s * .17, x = this.x, y = this.y;
    ctx.save();
    ctx.globalAlpha = this.alpha;

    // launch tube on its stand (stays on the pad)
    const py = this.padY, bx = this.baseX;
    let g = ctx.createLinearGradient(bx - w, 0, bx + w, 0);
    g.addColorStop(0, '#0a0d14'); g.addColorStop(.35, '#4a5368'); g.addColorStop(1, '#080a10');
    ctx.fillStyle = g;
    ctx.fillRect(bx - w * .75, py - s * .22, w * .5, s * .22);
    ctx.fillRect(bx - w * 1.5, py - 4, w * 3, 6);

    // guide stick
    ctx.strokeStyle = '#6d4d2c'; ctx.lineWidth = Math.max(2, s * .025);
    ctx.beginPath(); ctx.moveTo(x - w * .5, y - s * .5); ctx.lineTo(x - w * .5, y + s * .55); ctx.stroke();

    // body: lit from the left
    g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, '#1a0509'); g.addColorStop(.28, '#8e2028'); g.addColorStop(.4, '#d9686a');
    g.addColorStop(.55, '#7c1822'); g.addColorStop(1, '#140307');
    ctx.fillStyle = g;
    ctx.fillRect(x - w / 2, y - s * .66, w, s * .66);

    // gold foil bands
    g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, '#3a2708'); g.addColorStop(.38, '#fff0bd'); g.addColorStop(.62, '#b4862f'); g.addColorStop(1, '#2b1c05');
    ctx.fillStyle = g;
    for (const f of [.64, .56, .07]) ctx.fillRect(x - w / 2, y - s * f, w, s * .025);
    ctx.font = `700 ${s * .085}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.save(); ctx.translate(x + s * .012, y - s * .3); ctx.rotate(-Math.PI / 2); ctx.fillText('2027', 0, s * .018); ctx.restore();

    // nose cone
    ctx.beginPath();
    ctx.moveTo(x - w * .62, y - s * .66);
    ctx.quadraticCurveTo(x - w * .4, y - s * .86, x, y - s);
    ctx.quadraticCurveTo(x + w * .4, y - s * .86, x + w * .62, y - s * .66);
    ctx.closePath(); ctx.fill();

    // nozzle
    ctx.fillStyle = '#171a22';
    ctx.fillRect(x - w * .28, y, w * .56, s * .035);

    // unburnt fuse
    if (this.fuse < 1) {
      ctx.strokeStyle = '#b9a58a'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 16; i++) {
        const [fx, fy] = this.fusePoint(this.fuse + (1 - this.fuse) * i / 16);
        i ? ctx.lineTo(fx, fy) : ctx.moveTo(fx, fy);
      }
      ctx.stroke();
    }

    ctx.globalCompositeOperation = 'lighter';
    if (this.fuse > 0 && this.fuse < 1) {
      const [fx, fy] = this.fusePoint(this.fuse);
      const d = rand(26, 40);
      ctx.drawImage(glow(COLORS.gold), fx - d / 2, fy - d / 2, d, d);
    }
    if (this.thrust > 0) {
      const flick = 1 + Math.sin(time * 70) * .08 + rand(-.07, .07);
      const len = s * .75 * this.thrust * flick;
      const halo = s * 2.4 * this.thrust;
      ctx.globalAlpha = .55 * this.alpha;
      ctx.drawImage(glow(COLORS.gold), x - halo / 2, y - halo / 2, halo, halo);
      ctx.globalAlpha = this.alpha;
      ctx.drawImage(glow(COLORS.gold), x - w, y - len * .15, w * 2, len * 1.4);
      ctx.drawImage(glow(COLORS.white), x - w * .55, y - len * .1, w * 1.1, len * .8);
    }
    ctx.restore();
  }
}
