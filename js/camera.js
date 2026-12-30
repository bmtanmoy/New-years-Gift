// Virtual camera with parallax depth. depth 0 = infinitely far, 1 = the rocket's plane.
export class Camera {
  constructor() { this.w = 1; this.h = 1; this.reset(); }

  resize(w, h) { this.w = w; this.h = h; this.reset(); }

  reset() {
    this.x = this.tx = this.w / 2;
    this.y = this.ty = this.h / 2;
    this.z = this.tz = 1;
    this.shake = 0;
    this.speed = 2;
    this.dx = this.dy = 0;
  }

  aim(x, y, z, speed = 2) { this.tx = x; this.ty = y; this.tz = z; this.speed = speed; }
  home(speed = 1.4) { this.aim(this.w / 2, this.h / 2, 1, speed); }

  update(dt, time) {
    const k = 1 - Math.exp(-this.speed * dt);
    this.x += (this.tx - this.x) * k;
    this.y += (this.ty - this.y) * k;
    this.z += (this.tz - this.z) * k;
    this.shake *= Math.exp(-4 * dt);
    // gentle handheld drift
    this.dx = Math.sin(time * .23) * 3 + (Math.random() - .5) * this.shake;
    this.dy = Math.cos(time * .31) * 2 + (Math.random() - .5) * this.shake;
  }

  view(depth) {
    const cx = this.w / 2, cy = this.h / 2;
    const z = 1 + (this.z - 1) * depth;
    const x = cx + (this.x - cx) * depth;
    const y = cy + (this.y - cy) * depth;
    return { z, ox: cx - x * z + this.dx * depth, oy: cy - y * z + this.dy * depth };
  }
}
