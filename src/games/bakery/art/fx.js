// The animated overlay: falling snow, flickering windows and fire, smoke, drifting gold sparkles.
// One canvas per scene, one requestAnimationFrame loop, paused when the page is hidden.
import { clampFrame } from '../../../kit/motion.js';
import { rng } from './rng.js';

export const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function noise(t) {
  return (Math.sin(t * 7.1) + Math.sin(t * 11.7 + 1.3) * 0.6 + Math.sin(t * 17.3 + 2.1) * 0.35) / 1.95;
}

export function createFx(canvas, W, H, cfg = {}, hooks = {}) {
  const dpr = Math.min(globalThis.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  const g = canvas.getContext('2d');
  const rnd = rng(99);
  const reduced = reducedMotion();
  const flakes = [];
  const n = Math.min(cfg.flakes ?? 0, 240);
  for (let i = 0; i < n; i++) {
    const near = i % 3 === 0;
    flakes.push({
      x: rnd() * W, y: rnd() * H, near,
      r: near ? rnd.range(1.8, 3.4) : rnd.range(0.8, 1.6),
      a: near ? rnd.range(0.6, 0.95) : rnd.range(0.35, 0.6),
      v: near ? rnd.range(40, 75) : rnd.range(14, 26),
      ph: rnd() * 6.28,
    });
  }
  const embers = [];
  const sparkles = [];
  const puffs = [];
  const bursts = [];
  let wind = 0;
  let windTarget = 0;
  let windT = 0;
  let t = 0;
  let raf = 0;
  let last = 0;
  let running = false;
  const smokeSrc = cfg.smoke || [];
  smokeSrc.forEach((s, si) => { for (let i = 0; i < 5; i++) puffs.push({ s, age: (i / 5) * 2.4 + si * 0.3 }); });

  function drawFlake(f, dt) {
    f.y += f.v * dt;
    f.x += (Math.sin(t * 0.4 + f.ph) * 14 + wind * (f.near ? 1 : 0.5)) * dt;
    if (f.y > H + 4) { f.y = -4; f.x = rnd() * W; }
    if (f.x > W + 4) f.x = -4;
    if (f.x < -4) f.x = W + 4;
    g.fillStyle = `rgba(255,255,255,${f.a})`;
    g.beginPath();
    g.arc(f.x, f.y, f.r, 0, 7);
    g.fill();
  }

  function frame(dtSec) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    // window and lamp flicker
    (cfg.glows || []).forEach((gl) => {
      const k = reduced ? 0 : noise(t * 0.45 + gl.x * 0.01) * 0.04;
      const a = 0.16 + k;
      const gr = g.createRadialGradient(gl.x, gl.y, 0, gl.x, gl.y, gl.r * (1.05 + k));
      gr.addColorStop(0, `rgba(255,190,100,${a})`);
      gr.addColorStop(1, 'rgba(255,190,100,0)');
      g.fillStyle = gr;
      g.fillRect(gl.x - gl.r * 1.2, gl.y - gl.r * 1.2, gl.r * 2.4, gl.r * 2.4);
    });
    (cfg.fires || []).forEach((f) => {
      const k = reduced ? 0 : 0.9 + 0.1 * noise(t * 7 + f.x);
      const r = f.r * k;
      const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
      gr.addColorStop(0, `rgba(255,150,60,${0.5 * k})`);
      gr.addColorStop(0.5, `rgba(255,122,42,${0.2 * k})`);
      gr.addColorStop(1, 'rgba(255,122,42,0)');
      g.fillStyle = gr;
      g.fillRect(f.x - r, f.y - r, r * 2, r * 2);
      if (!reduced && embers.length < 14 && Math.random() < dtSec * 9) embers.push({ x: f.x + (Math.random() - 0.5) * f.r * 0.5, y: f.y, age: 0, ph: Math.random() * 6 });
    });
    for (let i = embers.length - 1; i >= 0; i--) {
      const e = embers[i];
      e.age += dtSec;
      if (e.age > 1.6) { embers.splice(i, 1); continue; }
      const k = e.age / 1.6;
      g.fillStyle = `rgba(255,${190 - k * 80 | 0},90,${(1 - k) * 0.9})`;
      g.beginPath();
      g.arc(e.x + Math.sin(e.ph + e.age * 3) * 6, e.y - k * 70, 1.6 * (1 - k * 0.5), 0, 7);
      g.fill();
    }
    // twinkling stars
    (cfg.twinkle || []).forEach((s, i) => {
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (0.8 + (i % 5) * 0.3) + i));
      g.fillStyle = `rgba(255,255,255,${reduced ? 0.7 : a})`;
      g.beginPath();
      g.arc(s.x, s.y, s.r * 0.9, 0, 7);
      g.fill();
    });
    // smoke
    puffs.forEach((p) => {
      if (!reduced) p.age += dtSec;
      if (p.age > 2.4) p.age -= 2.4;
      const k = p.age / 2.4;
      const x = p.s.x + Math.sin(k * 5 + p.s.x) * 10 * k + wind * 0.3 * k;
      const y = p.s.y - k * 110;
      const r = 8 + k * 24;
      const a = Math.sin(Math.min(1, k * 1.25) * Math.PI) * 0.26;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(232,243,255,${a})`);
      gr.addColorStop(1, 'rgba(232,243,255,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    });
    // snow
    flakes.forEach((f) => (reduced ? (g.fillStyle = `rgba(255,255,255,${f.a})`, g.beginPath(), g.arc(f.x, f.y, f.r, 0, 7), g.fill()) : drawFlake(f, dtSec)));
    // steam ribbons and other scene hooks
    hooks.draw?.(g, t, dtSec);
    // gold sparkles
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.age += dtSec;
      if (s.age > s.life) { sparkles.splice(i, 1); continue; }
      const k = s.age / s.life;
      const a = Math.min(1, s.age / 0.4) * (k > 0.4 ? 1 - (k - 0.4) / 0.6 : 1);
      const x = s.x + Math.sin(s.ph + s.age * 2) * 8;
      const y = s.y - k * s.rise;
      g.save();
      g.translate(x, y);
      g.fillStyle = `rgba(255,227,168,${a})`;
      g.beginPath();
      g.moveTo(0, -s.r); g.lineTo(s.r * 0.22, 0); g.lineTo(0, s.r); g.lineTo(-s.r * 0.22, 0); g.closePath();
      g.moveTo(-s.r, 0); g.lineTo(0, s.r * 0.22); g.lineTo(s.r, 0); g.lineTo(0, -s.r * 0.22); g.closePath();
      g.fill();
      g.restore();
    }
    // celebrations: flour puffs, steam, sugar dust, coins, lantern motes (one kind for each chapter)
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.age += dtSec;
      if (b.age > b.life) { bursts.splice(i, 1); continue; }
      if (b.age < 0) continue;
      const k = b.age / b.life;
      const fade = Math.min(1, b.age / 0.25) * (1 - k);
      b.x += b.vx * dtSec;
      b.y += b.vy * dtSec;
      b.vy += b.g * dtSec;
      if (b.kind === 'flour' || b.kind === 'steam') {
        const r = b.r * (1 + k * 1.6);
        const x = b.x + Math.sin(b.ph + b.age * 2.4) * (b.kind === 'steam' ? 12 : 5);
        const gr = g.createRadialGradient(x, b.y, 0, x, b.y, r);
        const c = b.kind === 'flour' ? '255,255,255' : '232,243,255';
        gr.addColorStop(0, `rgba(${c},${fade * (b.kind === 'flour' ? 0.8 : 0.5)})`);
        gr.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = gr;
        g.fillRect(x - r, b.y - r, r * 2, r * 2);
      } else if (b.kind === 'sugar') {
        g.fillStyle = `rgba(${b.c},${fade})`;
        g.beginPath(); g.arc(b.x + Math.sin(b.ph + b.age * 3) * 6, b.y, b.r, 0, 7); g.fill();
      } else if (b.kind === 'coin') {
        const sq = Math.abs(Math.cos(b.ph + b.age * 7));
        g.save(); g.translate(b.x, b.y); g.scale(Math.max(0.15, sq), 1);
        g.fillStyle = `rgba(255,196,107,${fade})`; g.beginPath(); g.arc(0, 0, b.r, 0, 7); g.fill();
        g.strokeStyle = `rgba(185,121,30,${fade})`; g.lineWidth = 2; g.stroke();
        g.fillStyle = `rgba(255,255,255,${fade * 0.7})`; g.beginPath(); g.arc(-b.r * 0.3, -b.r * 0.3, b.r * 0.25, 0, 7); g.fill();
        g.restore();
      } else {
        const r = b.r * (1 + 0.2 * Math.sin(b.age * 5 + b.ph));
        const gr = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, r * 3);
        gr.addColorStop(0, `rgba(255,214,140,${fade * 0.95})`);
        gr.addColorStop(0.4, `rgba(255,160,70,${fade * 0.4})`);
        gr.addColorStop(1, 'rgba(255,160,70,0)');
        g.fillStyle = gr;
        g.fillRect(b.x - r * 3, b.y - r * 3, r * 6, r * 6);
      }
    }
    if (hooks.glow) hooks.glow(g, t);
  }

  function tick(now) {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    if (document.hidden) { last = 0; return; }
    const dt = last ? clampFrame(now - last) / 1000 : 0.016;
    last = now;
    t += dt;
    windT -= dt;
    if (windT <= 0) { windT = 8 + Math.random() * 6; windTarget = (Math.random() - 0.5) * 36; }
    wind += (windTarget - wind) * Math.min(1, dt * 0.3);
    frame(dt);
    hooks.tick?.(dt, t);
  }

  return {
    start() {
      if (running) return;
      if (reduced) { frame(0); hooks.tick?.(0, 0); return; }
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    },
    stop() { running = false; cancelAnimationFrame(raf); },
    sparkle(x, y, count = 14) {
      if (reduced) return;
      for (let i = 0; i < count && sparkles.length < 20; i++) {
        sparkles.push({ x: x + (Math.random() - 0.5) * 120, y: y + (Math.random() - 0.5) * 40, r: 6 + Math.random() * 8, rise: 60 + Math.random() * 50, life: 1.6 + Math.random() * 0.8, age: -Math.random() * 0.5, ph: Math.random() * 6 });
      }
    },
    /** A celebration made of what the chapter is about. */
    celebrate(kind, x, y) {
      if (reduced) return;
      const add = (o) => { if (bursts.length < 60) bursts.push({ kind, x, y, vx: 0, vy: 0, g: 0, r: 10, life: 2, age: 0, ph: Math.random() * 6, c: '255,255,255', ...o }); };
      const R = (a, b) => a + Math.random() * (b - a);
      for (let i = 0; i < 18; i++) {
        if (kind === 'flour') add({ x: x + R(-90, 90), y: y + R(-10, 30), vx: R(-14, 14), vy: R(-50, -20), g: 6, r: R(16, 30), life: R(1.8, 2.8), age: -R(0, 0.4) });
        else if (kind === 'steam') add({ x: x + R(-80, 80), y: y + R(10, 50), vx: R(-6, 6), vy: R(-70, -40), g: 0, r: R(14, 24), life: R(2, 3), age: -R(0, 0.6) });
        else if (kind === 'sugar') add({ x: x + R(-140, 140), y: y - R(120, 200), vx: R(-10, 10), vy: R(40, 90), g: 10, r: R(2, 4.5), life: R(2, 3), age: -R(0, 0.8), c: i % 3 ? '255,255,255' : '255,160,200' });
        else if (kind === 'coin') add({ x: x + R(-70, 70), y: y + R(-10, 20), vx: R(-40, 40), vy: R(-170, -110), g: 320, r: R(8, 12), life: R(1.4, 2), age: -R(0, 0.35) });
        else add({ x: x + R(-130, 130), y: y + R(0, 60), vx: R(-10, 10), vy: R(-44, -20), g: 0, r: R(3, 6), life: R(2.4, 3.4), age: -R(0, 1) });
      }
    },
    get time() { return t; },
    redrawStatic() { frame(0); },
  };
}
