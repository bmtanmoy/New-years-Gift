// Static layers: sky with stars, layered skyline, water and pier.
const rand = (a, b) => a + Math.random() * (b - a);

function setup(canvas, w, h, dpr) {
  const mx = w * 0.25,
    my = h * 0.25;
  const cw = w + mx * 2,
    ch = h + my * 2;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  Object.assign(canvas.style, {
    width: cw + "px",
    height: ch + "px",
    left: -mx + "px",
    top: -my + "px",
  });
  const g = canvas.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, mx * dpr, my * dpr); // draw in screen coordinates
  return { g, mx, my };
}

export function paintSky(canvas, w, h, dpr) {
  const { g, mx, my } = setup(canvas, w, h, dpr);
  const grad = g.createLinearGradient(0, -my, 0, h * 0.82);
  grad.addColorStop(0, "#010208");
  grad.addColorStop(0.45, "#050a1e");
  grad.addColorStop(0.8, "#0d1a3a");
  grad.addColorStop(1, "#2a2a4a");
  g.fillStyle = grad;
  g.fillRect(-mx, -my, w + mx * 2, h + my * 2);

  for (let i = 0; i < 9; i++) {
    // faint atmospheric haze
    const x = rand(0, w),
      y = rand(0, h * 0.6),
      r = rand(0.2, 0.5) * Math.max(w, h);
    const n = g.createRadialGradient(x, y, 0, x, y, r);
    n.addColorStop(0, "rgba(60,80,150,.06)");
    n.addColorStop(1, "rgba(60,80,150,0)");
    g.fillStyle = n;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const count = Math.min(520, (w * h) / 2200);
  for (let i = 0; i < count; i++) {
    g.fillStyle = `rgba(220,230,255,${rand(0.1, 0.75)})`;
    g.beginPath();
    g.arc(
      rand(-mx, w + mx),
      rand(-my, h * 0.72),
      Math.random() < 0.04 ? rand(0.9, 1.4) : rand(0.2, 0.8),
      0,
      7,
    );
    g.fill();
  }
  return { mx, my };
}

export function paintCity(canvas, w, h, dpr) {
  const { g, mx, my } = setup(canvas, w, h, dpr);
  const horizon = h * 0.8;
  const layers = [
    { color: "#111b36", min: 0.025, max: 0.1, lights: 0.22 },
    { color: "#0a1024", min: 0.015, max: 0.14, lights: 0.15 },
    { color: "#04060f", min: 0.008, max: 0.07, lights: 0.1 },
  ];
  for (const layer of layers) {
    let x = -mx;
    while (x < w + mx) {
      const bw = rand(16, 58),
        bh = rand(layer.min, layer.max) * h,
        top = horizon - bh;
      g.fillStyle = layer.color;
      g.fillRect(x, top, bw + 1, bh);
      if (Math.random() < 0.12)
        g.fillRect(x + bw / 2, top - bh * 0.3, 2, bh * 0.3);
      for (let wy = top + 5; wy < horizon - 4; wy += 7)
        for (let wx = x + 4; wx < x + bw - 4; wx += 7)
          if (Math.random() < layer.lights) {
            g.fillStyle = `rgba(255,${rand(180, 225) | 0},${rand(110, 180) | 0},${rand(0.2, 0.65)})`;
            g.fillRect(wx, wy, 1.6, 2.4);
          }
      x += bw;
    }
  }
  const water = g.createLinearGradient(0, horizon, 0, h + my);
  water.addColorStop(0, "#0a1128");
  water.addColorStop(1, "#010207");
  g.fillStyle = water;
  g.fillRect(-mx, horizon, w + mx * 2, h + my - horizon);
  for (let i = 0; i < 260; i++) {
    // light ripples on the water
    const y = horizon + Math.random() ** 2 * (h - horizon);
    g.fillStyle = `rgba(255,205,140,${rand(0.03, 0.2) * (1 - (y - horizon) / (h - horizon))})`;
    g.fillRect(rand(-mx, w + mx), y, rand(4, 22), 1);
  }
  // pier under the rocket
  const pw = Math.min(360, w * 0.7),
    py = h * 0.93;
  g.fillStyle = "#06080f";
  g.fillRect(w / 2 - pw / 2, py, pw, 9);
  for (let i = 0; i <= 4; i++)
    g.fillRect(w / 2 - pw / 2 + (i * (pw - 6)) / 4, py, 6, h * 0.09);
  g.fillStyle = "rgba(150,170,220,.22)";
  g.fillRect(w / 2 - pw / 2, py, pw, 1);
  return { mx, my };
}
