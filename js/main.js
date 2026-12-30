import { Particles, COLORS } from "./particles.js";
import { Sky, burst } from "./fireworks.js";
import { Rocket } from "./rocket.js";
import { Camera } from "./camera.js";
import { paintSky, paintCity } from "./scene.js";
import { Sound } from "./audio.js";

const $ = (id) => document.getElementById(id);
const el = Object.fromEntries(
  [
    "sky",
    "farFx",
    "city",
    "nearFx",
    "flash",
    "intro",
    "wishForm",
    "name",
    "error",
    "greeting",
    "wishName",
    "restart",
    "sound",
  ].map((id) => [id, $(id)]),
);
const farCtx = el.farFx.getContext("2d");
const nearCtx = el.nearFx.getContext("2d");

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const modest =
  (navigator.hardwareConcurrency || 4) <= 4 ||
  Math.min(screen.width, screen.height) < 600;
let quality = modest ? 0.7 : 1;

const sound = new Sound();
const camera = new Camera();
const farPs = new Particles(modest ? 1600 : 3200, 60);
const nearPs = new Particles(modest ? 2000 : 3800, 110);
const sky = new Sky(farPs, sound);
const glowSky = new Sky(nearPs, sound); // used for hero blooms only
const rocket = new Rocket();

let W = 0,
  H = 0,
  dpr = 1,
  margins;
let state = "idle"; // idle | show | greeting
let t = 0,
  clock = 0,
  last = performance.now(),
  flash = 0,
  fps = 60;
let events = [];

function resize() {
  const w = innerWidth,
    h = innerHeight;
  // ignore the small height changes caused by mobile keyboards and toolbars
  if (w === W && (Math.abs(h - H) < 120 || document.activeElement === el.name))
    return;
  W = w;
  H = h;
  dpr = Math.min(devicePixelRatio || 1, modest ? 1.5 : 2);
  for (const c of [el.farFx, el.nearFx]) {
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
  }
  margins = paintSky(el.sky, W, H, dpr);
  paintCity(el.city, W, H, dpr);
  camera.resize(W, H);
  farPs.clear();
  nearPs.clear();
  sky.clear();
  glowSky.clear();
  if (state === "show") {
    // rotated mid-show: jump to the greeting
    events = [];
    rocket.visible = false;
    showGreeting();
  }
}

function place(canvas, depth) {
  const { z, ox, oy } = camera.view(depth);
  const tx = ox + margins.mx * (1 - z),
    ty = oy + margins.my * (1 - z);
  canvas.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${z})`;
}

function begin(ctx, depth) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const { z, ox, oy } = camera.view(depth);
  ctx.setTransform(z * dpr, 0, 0, z * dpr, ox * dpr, oy * dpr);
}

// Mirror the far fireworks into the water, in slightly rippled strips.
function reflect() {
  const { z, oy } = camera.view(0.5);
  const line = H * 0.8 * z + oy;
  if (line >= H) return;
  const strips = 14,
    step = Math.min(line, H - line) / strips;
  nearCtx.save();
  nearCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  nearCtx.globalCompositeOperation = "lighter";
  for (let i = 0; i < strips; i++) {
    const srcY = line - (i + 1) * step * 1.6;
    if (srcY < 0) break;
    nearCtx.globalAlpha = 0.28 * (1 - i / strips);
    nearCtx.save();
    nearCtx.translate(
      Math.sin(clock * 2.2 + i * 1.7) * (1 + i * 0.5),
      line + (i + 1) * step,
    );
    nearCtx.scale(1, -1);
    nearCtx.drawImage(
      el.farFx,
      0,
      srcY * dpr,
      W * dpr,
      step * 1.6 * dpr,
      0,
      0,
      W,
      step,
    );
    nearCtx.restore();
  }
  nearCtx.restore();
}

const at = (time, fn) => events.push({ time, fn });

function grandBurst() {
  const x = rocket.x,
    y = rocket.apex;
  const u = Math.max(0.6, Math.min(1.5, Math.min(W, H * 0.9) / 650));
  const shell = (dx, dy, type, color, count, speed, size, ttl) =>
    burst(nearPs, x + dx * u, y + dy * u, {
      type,
      color,
      count: Math.round(count * quality),
      speed: speed * u,
      size,
      ttl,
    });

  rocket.visible = false;
  flash = reduced.matches ? 0 : 1;
  camera.shake = reduced.matches ? 0 : 16;
  sound.boom();
  shell(0, 0, "willow", COLORS.gold, 300, 420, 2.3, 2.4);
  shell(0, 0, "sphere", COLORS.blue, 220, 310, 2.3, 2.1);
  shell(0, 0, "ring", COLORS.red, 130, 240, 2.4, 2);
  shell(0, 0, "sphere", COLORS.white, 110, 130, 1.8, 1.4);
  glowSky.bloom(x, y, 460 * u, COLORS.gold, 0.7);
  for (let i = 0; i < 16; i++)
    nearPs.puffAt(
      x + (Math.random() - 0.5) * 220 * u,
      y + (Math.random() - 0.5) * 180 * u,
      130 * u,
      0.5,
      6,
      5,
      3,
    );
  if (reduced.matches) return;

  [
    [-190, -40, COLORS.silver, "crackle"],
    [200, 10, COLORS.red, "sphere"],
    [-90, 110, COLORS.blue, "palm"],
    [110, -110, COLORS.gold, "crackle"],
    [0, -20, COLORS.silver, "willow"],
  ].forEach(([dx, dy, color, type], i) =>
    at(t + 0.45 + i * 0.28, () => {
      shell(dx, dy, type, color, 150, 250, 2, 1.9);
      glowSky.bloom(x + dx * u, y + dy * u, 230 * u, color, 0.45);
      sound.distant(1);
    }),
  );
}

function showGreeting() {
  state = "greeting";
  el.greeting.hidden = false;
  fitName();
  void el.greeting.offsetWidth; // restart CSS animations
  el.greeting.classList.add("show");
}

// Shrink long names until they sit comfortably on at most two lines.
function fitName() {
  const n = el.wishName;
  n.style.fontSize = "";
  let size = parseFloat(getComputedStyle(n).fontSize);
  while (size > 28 && n.offsetHeight > size * 1.35 * 2.3)
    n.style.fontSize = (size -= 4) + "px";
}

function launch(name) {
  state = "show";
  t = 0;
  events = [];
  el.wishName.textContent = name; // textContent: never parsed as HTML
  el.intro.classList.add("leaving");
  el.intro.inert = true;
  el.name.blur();
  rocket.place(W, H);
  const calm = reduced.matches;
  const zoom = calm ? 1 : Math.max(1.6, Math.min(3, (H * 0.42) / rocket.size));
  camera.aim(rocket.x, rocket.y - rocket.size * 0.2, zoom, 1.7);
  if (calm) camera.home();

  if (calm) {
    at(0.8, () => {
      rocket.alpha = 1;
    });
    at(1.6, grandBurst);
    at(2.6, showGreeting);
    return;
  }
  at(2.7, () => sound.ignite());
  at(4.4, () => {
    flash = 0.45;
    camera.shake = 7;
    sound.launch();
    for (let i = 0; i < 90; i++)
      nearPs.spark(
        rocket.x,
        rocket.y,
        (Math.random() - 0.5) * 320,
        Math.random() * -130 + 40,
        { ttl: 0.8, size: 1.4, g: 260 },
      );
    for (let i = 0; i < 14; i++)
      nearPs.puffAt(
        rocket.x + (Math.random() - 0.5) * 90,
        rocket.padY - 8,
        40,
        0.7,
        4,
        (Math.random() - 0.5) * 60,
        -5,
      );
  });
  at(8.3, grandBurst);
  at(10.2, () => camera.home(0.8));
  at(10.3, showGreeting);
}

function direct(dt) {
  t += dt;
  for (let i = 0; i < events.length; i++)
    if (events[i].time <= t) {
      const e = events.splice(i--, 1)[0];
      e.fn();
    }
  if (!rocket.visible || reduced.matches) return;

  rocket.alpha = Math.min(1, Math.max(0, (t - 0.5) / 1.2));
  if (t > 2.7 && t < 4.4) {
    rocket.fuse = Math.min(1, (t - 2.7) / 1.7);
    rocket.emitFuse(nearPs);
  }
  if (t >= 4.4) {
    rocket.fuse = 1;
    rocket.thrust = Math.min(1, (t - 4.4) / 0.5);
    const p = Math.min(1, Math.max(0, (t - 5) / 3.3));
    rocket.fly(p, clock);
    rocket.emitThrust(nearPs, quality);
    if (p > 0) {
      const home = Math.max(0, (p - 0.55) / 0.45); // pull back as it nears the apex
      const z = camera.tz + (1.05 - camera.tz) * Math.min(1, dt * 1.6);
      camera.aim(
        rocket.x + (W / 2 - rocket.x) * home,
        rocket.y + (H / 2 - rocket.y) * home,
        z,
        5,
      );
    }
  }
}

function reset() {
  state = "idle";
  events = [];
  rocket.visible = false;
  el.greeting.classList.remove("show", "leaving");
  el.greeting.hidden = true;
  el.intro.classList.remove("leaving");
  el.intro.inert = false;
  el.name.value = "";
  camera.home();
}

function frame(now) {
  const raw = Math.max(0.001, (now - last) / 1000);
  const dt = Math.min(0.05, raw);
  last = now;
  clock += dt;

  if (raw < 0.25) fps += (1 / raw - fps) * 0.03;
  if (fps < 42 && quality > 0.4) {
    quality -= 0.1;
    fps = 50;
  } else if (fps > 57 && quality < (modest ? 0.7 : 1)) quality += 0.001;

  if (state !== "idle") direct(dt);
  camera.update(dt, reduced.matches ? 0 : clock);

  const calm = reduced.matches;
  const rate = calm
    ? 0.25
    : state === "idle"
      ? 1
      : state === "greeting"
        ? 0.7
        : 0.45;
  sky.update(dt, W, H, rate, quality * (calm ? 0.5 : 1), true);
  glowSky.update(dt, W, H, 1, quality, false);
  farPs.update(dt);
  nearPs.update(dt);

  place(el.sky, 0.18);
  place(el.city, 0.5);
  begin(farCtx, 0.5);
  sky.draw(farCtx);
  farPs.draw(farCtx);
  begin(nearCtx, 1);
  reflect();
  glowSky.draw(nearCtx);
  rocket.draw(nearCtx, clock);
  nearPs.draw(nearCtx);

  flash *= Math.exp(-4.5 * dt);
  el.flash.style.opacity = flash < 0.01 ? 0 : flash * 0.8;
  requestAnimationFrame(frame); // the only animation loop
}

el.wishForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (state !== "idle") return; // no double launches
  const name = el.name.value.normalize("NFC").replace(/\s+/g, " ").trim();
  if (!/[\p{L}\p{N}]/u.test(name)) {
    el.error.textContent = "Please enter a name first.";
    el.wishForm.classList.remove("invalid");
    void el.wishForm.offsetWidth;
    el.wishForm.classList.add("invalid");
    el.name.focus();
    return;
  }
  el.error.textContent = "";
  sound.unlock();
  launch(name);
});

el.name.addEventListener("input", () => {
  el.error.textContent = "";
});

el.restart.addEventListener("click", () => {
  el.restart.disabled = true;
  el.greeting.classList.add("leaving");
  setTimeout(() => {
    reset();
    el.restart.disabled = false;
    el.name.focus({ preventScroll: true });
  }, 600);
});

el.sound.addEventListener("click", () => {
  const on = sound.toggle();
  el.sound.textContent = `Sound: ${on ? "on" : "off"}`;
  el.sound.setAttribute("aria-pressed", on);
});

addEventListener("resize", resize);

if (farCtx && nearCtx) {
  resize();
  requestAnimationFrame(frame);
} else {
  el.error.textContent =
    "This browser does not support canvas, so the show cannot run.";
}
