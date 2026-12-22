// Dough, pours, and the cooling tray. Matter does the falling and the
// stacking. A ball's speed squashes the picture, so the dough feels soft.
// The world never starts its own loop; the game calls frame().

import Matter from 'matter-js';
import { createWorld } from '../../kit/physics.js';
import { approach } from '../../kit/motion.js';

const { Body, Composite, Constraint } = Matter;

const DOUGH = '#E4C89A';
const DOUGH_DEEP = '#C9A77C';
const FLOUR = '#F7F1E6';
const MILK = '#D7E4EA';
const CINNAMON = '#C98A6A';
const WALNUT = '#5E4632';
const PAPER = '#F5EFE4';
const OCHRE = '#D4A857';
const BIRCH = '#E6D5B8';

export function mixAmount(mix) {
  return (mix?.flour || 0) + (mix?.milk || 0) + (mix?.cinnamon || 0);
}

export function radiusFor(amount) {
  return 11 + Math.min(12, Math.max(0, amount) * 2.4);
}

/** A moving ball becomes a wider, flatter oval. Area stays about the same. */
export function squashFromSpeed(vx, vy, radius) {
  const r = Math.max(4, radius || 8);
  const speed = Math.hypot(Number(vx) || 0, Number(vy) || 0);
  const stretch = Math.min(0.58, speed / 7);
  const rx = r * (1 + stretch);
  const ry = (r * r) / rx;
  const rot = speed > 0.35 ? Math.atan2(vy, vx) : 0;
  return { rx, ry, rot, stretch };
}

export function createBowl(width = 180, height = 140) {
  const world = createWorld({ width, height, gravity: 2.8, floor: false });
  const inset = Math.max(22, width * 0.16);
  world.addWall(width / 2, height * 0.78, width + 80, 16);
  world.addWall(inset * 0.15, height / 2, inset, height + 80);
  world.addWall(width - inset * 0.15, height / 2, inset, height + 80);
  return world;
}

export function createRack(width = 200, height = 110) {
  const world = createWorld({ width, height, gravity: 2.35, floor: false });
  world.addWall(width / 2, height - 2, width + 60, 12);
  world.addWall(-6, height / 2, 14, height + 40);
  world.addWall(width + 6, height / 2, 14, height + 40);
  return world;
}

export function spawnCluster(world, amount, width, height, { rest = false } = {}) {
  const r = radiusFor(amount);
  const cx = width * 0.5;
  const cy = rest ? height * 0.62 - r : Math.max(r + 6, height * 0.2);
  const balls = [];
  const count = 5;
  for (let i = 0; i < count; i += 1) {
    const ang = -Math.PI / 2 + (Math.PI * 2 * i) / count;
    const ring = i === 0 ? 0 : r * 1.72;
    balls.push(world.addBall(
      cx + Math.cos(ang) * ring,
      cy + Math.sin(ang) * ring * 0.7,
      r,
      {
        restitution: 0.06,
        friction: 0.92,
        frictionAir: 0.05,
        density: 0.008,
        label: 'dough',
      },
    ));
  }
  return balls;
}

export function linkCluster(world, balls) {
  const links = [];
  const add = (a, b, stiffness) => {
    const length = Math.max(6, Math.hypot(a.position.x - b.position.x, a.position.y - b.position.y));
    const constraint = Constraint.create({
      bodyA: a,
      bodyB: b,
      stiffness,
      damping: 0.28,
      length,
    });
    Composite.add(world.world, constraint);
    links.push(constraint);
  };
  for (let i = 1; i < balls.length; i += 1) add(balls[0], balls[i], 0.26);
  for (let i = 1; i < balls.length; i += 1) {
    const next = i === balls.length - 1 ? 1 : i + 1;
    add(balls[i], balls[next], 0.1);
  }
  return links;
}

export function growCluster(balls, from, to) {
  const prev = radiusFor(from);
  const next = radiusFor(to);
  if (!(prev > 0) || next === prev) return;
  const factor = next / prev;
  for (const body of balls) Body.scale(body, factor, factor);
}

export function spawnBits(world, kind, count, width) {
  const n = Math.min(7, Math.max(3, count * 3));
  const bits = [];
  for (let i = 0; i < n; i += 1) {
    const body = world.addBall(
      width * (0.3 + (i % 5) * 0.09),
      8 + (i % 3) * 8,
      kind === 'cinnamon' ? 3.8 : 5,
      {
        restitution: 0.2,
        friction: 0.32,
        frictionAir: 0.015,
        density: 0.0022,
        label: kind,
      },
    );
    Body.setVelocity(body, {
      x: (i - (n - 1) / 2) * 0.42,
      y: 2.6 + (i % 3) * 0.35,
    });
    bits.push({ body, kind, age: 0 });
  }
  return bits;
}

export function spawnGood(world, good, index, width) {
  const w = good === 'loaf' ? 42 : 30;
  const h = good === 'muffin' ? 28 : 24;
  const x = Math.min(width - w * 0.6, 28 + index * (w * 0.85));
  const body = world.addBlock(x, 14 + (index % 2) * 6, w, h, {
    restitution: 0.14,
    friction: 0.78,
    frictionAir: 0.02,
    density: 0.004,
    label: good,
  });
  Body.setAngle(body, (index - 1) * 0.18);
  return { body, good, w, h, tone: 'pale' };
}

export function restGood(world, good, index, width, height) {
  const item = spawnGood(world, good, index, width);
  Body.setPosition(item.body, { x: item.body.position.x, y: height - 20 });
  Body.setAngle(item.body, 0);
  Body.setVelocity(item.body, { x: 0, y: 0 });
  Body.setAngularVelocity(item.body, 0);
  return item;
}

export function grabDough(balls, x, y) {
  let best = balls[0] || null;
  let bestD = 46;
  for (const body of balls) {
    const d = Math.hypot(body.position.x - x, body.position.y - y);
    if (d < bestD) {
      best = body;
      bestD = d;
    }
  }
  return best;
}

export function dragBody(body, x, y, bounds) {
  if (!body) return;
  const nx = Math.min((bounds?.width || 180) - 14, Math.max(14, x));
  const ny = Math.min((bounds?.height || 140) - 16, Math.max(12, y));
  const vx = nx - body.position.x;
  const vy = ny - body.position.y;
  Body.setPosition(body, { x: nx, y: ny });
  Body.setVelocity(body, { x: vx * 0.45, y: vy * 0.45 });
  Body.setAngularVelocity(body, vx * 0.012);
}

function snapshot(shop) {
  const active = shop?.active;
  const cooling = (shop?.cooling || []).map((item) => ({
    good: item.good,
    tone: item.tone === 'golden' ? 'golden' : 'pale',
  }));
  return {
    orderKey: `${shop?.seed || 0}:${shop?.order?.id || ''}`,
    amount: active ? mixAmount(active.mix) : 0,
    flour: active?.mix?.flour || 0,
    milk: active?.mix?.milk || 0,
    cinnamon: active?.mix?.cinnamon || 0,
    shaped: Boolean(active?.shaped),
    good: active?.good || 'loaf',
    cooling,
    coolingKey: cooling.map((item) => `${item.good}:${item.tone}`).join('|'),
  };
}

function fit(canvas) {
  const rect = canvas?.getBoundingClientRect?.() || { width: 160, height: 110 };
  const cssW = Math.max(48, rect.width || 160);
  const cssH = Math.max(48, rect.height || 110);
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
  const pw = Math.round(cssW * dpr);
  const ph = Math.round(cssH * dpr);
  if (canvas && (canvas.width !== pw || canvas.height !== ph)) {
    canvas.width = pw;
    canvas.height = ph;
  }
  return { cssW, cssH, dpr };
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function paintFormed(ctx, good, tone) {
  if (good === 'muffin') {
    ctx.fillStyle = DOUGH_DEEP;
    roundRect(ctx, -16, -2, 32, 18, 4);
    ctx.fill();
    ctx.fillStyle = tone === 'golden' ? OCHRE : BIRCH;
    ctx.beginPath();
    ctx.ellipse(0, -4, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.beginPath();
    ctx.ellipse(-5, -8, 5, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (good === 'roll') {
    ctx.fillStyle = tone === 'golden' ? OCHRE : '#E7C99A';
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(94,70,50,0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0.5, 4.4);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(-4, -5, 4, 2.4, -0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = tone === 'golden' ? OCHRE : tone === 'deep' ? '#C98A6A' : BIRCH;
  roundRect(ctx, -24, -12, 48, 24, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(94,70,50,0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-12, -1);
  ctx.quadraticCurveTo(0, -8, 12, -1);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.beginPath();
  ctx.ellipse(-8, -5, 7, 3, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

function paintDoughMass(ctx, balls) {
  let cx = 0;
  let cy = 0;
  for (const body of balls) {
    cx += body.position.x;
    cy += body.position.y;
  }
  cx /= balls.length;
  cy /= balls.length;
  let reach = 8;
  let vx = 0;
  let vy = 0;
  for (const body of balls) {
    reach = Math.max(reach, Math.hypot(body.position.x - cx, body.position.y - cy) + (body.circleRadius || 8) * 0.72);
    vx += body.velocity?.x || 0;
    vy += body.velocity?.y || 0;
  }
  const squ = squashFromSpeed(vx / balls.length, vy / balls.length, reach);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(squ.rot || 0);
  ctx.fillStyle = 'rgba(94,70,50,0.14)';
  ctx.beginPath();
  ctx.ellipse(0, squ.ry * 0.72, squ.rx * 0.62, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = DOUGH_DEEP;
  ctx.beginPath();
  ctx.ellipse(0, squ.ry * 0.08, squ.rx, squ.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = DOUGH;
  ctx.beginPath();
  ctx.ellipse(-squ.rx * 0.06, -squ.ry * 0.08, squ.rx * 0.86, squ.ry * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  ctx.beginPath();
  ctx.ellipse(-squ.rx * 0.28, -squ.ry * 0.32, squ.rx * 0.24, squ.ry * 0.14, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintBall(ctx, body, color) {
  const p = body.position;
  const r = body.circleRadius || 8;
  const squ = squashFromSpeed(body.velocity?.x, body.velocity?.y, r);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(squ.rot || body.angle || 0);
  ctx.fillStyle = 'rgba(94,70,50,0.13)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.75, squ.rx * 0.7, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, squ.rx, squ.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.38)';
  ctx.beginPath();
  ctx.ellipse(-squ.rx * 0.22, -squ.ry * 0.28, squ.rx * 0.28, squ.ry * 0.16, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function hitsWall(pair) {
  const labels = [pair?.bodyA?.label, pair?.bodyB?.label];
  const wall = labels.includes('wall') || labels.includes('floor');
  const other = labels.some((label) => label && label !== 'wall' && label !== 'floor');
  return wall && other;
}

/**
 * The moving part of the shop. `bind` after each picture.
 * `frame` from the game loop. `pointer` squishes the dough.
 */
export function createStage({ onKnock, reduced = false } = {}) {
  let bowl = null;
  let rack = null;
  let bits = [];
  let dough = [];
  let links = [];
  let goods = [];
  let prev = null;
  let form = 0;
  let formTarget = 0;
  let held = null;
  let bowlCanvas = null;
  let rackCanvas = null;
  let unsubBowl = null;
  let unsubRack = null;
  let knockAt = 0;
  let calm = reduced;
  let cinnamon = 0;

  function knock() {
    const time = globalThis.performance?.now?.() ?? Date.now();
    if (time - knockAt < 90) return;
    knockAt = time;
    try {
      onKnock?.();
    } catch {
      // A sound must not stop the dough.
    }
  }

  function clearLinks() {
    if (!bowl) return;
    for (const link of links) Composite.remove(bowl.world, link);
    links = [];
  }

  function resetBowl() {
    unsubBowl?.();
    unsubBowl = null;
    bowl?.destroy();
    bowl = null;
    bits = [];
    dough = [];
    links = [];
    held = null;
    form = 0;
    formTarget = 0;
  }

  function resetRack() {
    unsubRack?.();
    unsubRack = null;
    rack?.destroy();
    rack = null;
    goods = [];
  }

  function ensureBowl(canvas) {
    const size = fit(canvas);
    if (bowl && Math.abs(bowl.width - size.cssW) < 48 && Math.abs(bowl.height - size.cssH) < 48) return size;
    resetBowl();
    bowl = createBowl(size.cssW, size.cssH);
    unsubBowl = bowl.onContact((pair) => {
      if (hitsWall(pair)) knock();
    });
    return size;
  }

  function ensureRack(canvas) {
    const size = fit(canvas);
    if (rack && Math.abs(rack.width - size.cssW) < 48 && Math.abs(rack.height - size.cssH) < 48) return size;
    resetRack();
    rack = createRack(size.cssW, size.cssH);
    unsubRack = rack.onContact((pair) => {
      if (hitsWall(pair)) knock();
    });
    return size;
  }

  function pour(kind, count) {
    if (!bowl || calm || count <= 0) return;
    const room = Math.max(0, 16 - bits.length);
    if (!room) return;
    const spawned = spawnBits(bowl, kind, count, bowl.width).slice(0, room);
    bits.push(...spawned);
  }

  function syncDough(snap) {
    if (!bowlCanvas || snap.amount <= 0) {
      if (dough.length) {
        for (const body of dough) bowl?.remove(body);
        clearLinks();
        dough = [];
        form = 0;
        formTarget = 0;
      }
      return;
    }
    ensureBowl(bowlCanvas);
    const resume = !prev;
    if (!dough.length) {
      dough = spawnCluster(bowl, snap.amount, bowl.width, bowl.height, { rest: resume || calm });
      links = linkCluster(bowl, dough);
      form = snap.shaped ? 1 : 0;
      formTarget = form;
    } else if (prev && snap.amount > prev.amount) {
      growCluster(dough, prev.amount, snap.amount);
    }
    if (prev && !calm) {
      pour('flour', snap.flour - prev.flour);
      pour('milk', snap.milk - prev.milk);
      pour('cinnamon', snap.cinnamon - prev.cinnamon);
    }
    cinnamon = snap.cinnamon;
    if (snap.shaped && (!prev || !prev.shaped)) formTarget = 1;
    if (!snap.shaped) {
      formTarget = 0;
      if (prev?.shaped) form = 0;
    }
  }

  function syncRack(snap) {
    if (!rackCanvas || !snap.cooling.length) {
      if (goods.length) resetRack();
      return;
    }
    ensureRack(rackCanvas);
    if (prev && prev.coolingKey === snap.coolingKey && goods.length === snap.cooling.length) return;
    if (prev && goods.length > snap.cooling.length) {
      const next = snap.cooling.map((item) => `${item.good}:${item.tone}`);
      const gone = prev.cooling.find((item) => {
        const key = `${item.good}:${item.tone}`;
        const at = next.indexOf(key);
        if (at >= 0) {
          next.splice(at, 1);
          return false;
        }
        return true;
      });
      const index = goods.findIndex((item) => item.good === gone?.good);
      const item = goods[index >= 0 ? index : 0];
      if (item) {
        rack.remove(item.body);
        goods = goods.filter((entry) => entry !== item);
      }
      return;
    }
    const resume = !prev || calm;
    for (let i = goods.length; i < snap.cooling.length; i += 1) {
      const spec = snap.cooling[i];
      const item = resume
        ? restGood(rack, spec.good, i, rack.width, rack.height)
        : spawnGood(rack, spec.good, i, rack.width);
      item.tone = spec.tone;
      goods.push(item);
    }
  }

  function retireBits() {
    if (!bowl) return;
    const floor = bowl.height * 0.58;
    bits = bits.filter((bit) => {
      bit.age += 1;
      const speed = bit.body.speed || Math.hypot(bit.body.velocity?.x || 0, bit.body.velocity?.y || 0);
      const settled = bit.body.position.y > floor && speed < 0.45 && bit.age > 16;
      const done = bit.age > 48 || settled || form > 0.65;
      if (done) bowl.remove(bit.body);
      return !done;
    });
  }

  function paintBowl() {
    if (!bowlCanvas?.isConnected || typeof bowlCanvas.getContext !== 'function' || !bowl) return;
    const size = fit(bowlCanvas);
    const ctx = bowlCanvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, bowlCanvas.width, bowlCanvas.height);
    ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
    const sx = size.cssW / bowl.width;
    const sy = size.cssH / bowl.height;
    ctx.save();
    ctx.scale(sx, sy);
    for (const bit of bits) {
      const color = bit.kind === 'milk' ? MILK : bit.kind === 'cinnamon' ? CINNAMON : FLOUR;
      paintBall(ctx, bit.body, color);
    }
    const show = 1 - form * 0.92;
    if (dough.length && show > 0.04) {
      ctx.save();
      ctx.globalAlpha = show;
      paintDoughMass(ctx, dough);
      if (cinnamon > 0) {
        ctx.fillStyle = CINNAMON;
        const home = dough[0].position;
        ctx.beginPath();
        ctx.arc(home.x + 4, home.y - 2, 1.6, 0, Math.PI * 2);
        ctx.arc(home.x - 5, home.y + 3, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (dough.length && form > 0.04) {
      let cx = 0;
      let cy = 0;
      for (const body of dough) {
        cx += body.position.x;
        cy += body.position.y;
      }
      cx /= dough.length;
      cy /= dough.length;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((dough[0].angle || 0) * (1 - form));
      ctx.globalAlpha = form;
      const grown = Math.max(1.15, (bowl.width || 160) / 150);
      ctx.scale(grown, grown);
      paintFormed(ctx, prev?.good || 'loaf', 'raw');
      ctx.restore();
    }
    ctx.restore();
  }

  function paintRack() {
    if (!rackCanvas?.isConnected || typeof rackCanvas.getContext !== 'function' || !rack) return;
    const size = fit(rackCanvas);
    const ctx = rackCanvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, rackCanvas.width, rackCanvas.height);
    ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
    ctx.save();
    ctx.scale(size.cssW / rack.width, size.cssH / rack.height);
    for (const item of goods) {
      const p = item.body.position;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = 'rgba(94,70,50,0.16)';
      ctx.beginPath();
      ctx.ellipse(0, item.h * 0.55, item.w * 0.32, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(item.body.angle || 0);
      const tone = item.tone === 'golden' ? 'golden' : 'pale';
      paintFormed(ctx, item.good, tone);
      ctx.restore();
    }
    ctx.restore();
  }

  return {
    bind(root, state = {}) {
      calm = Boolean(state.reduced);
      bowlCanvas = root?.querySelector?.('.bk-dough') || null;
      rackCanvas = root?.querySelector?.('.bk-rack') || null;
      if (!bowlCanvas && !rackCanvas) return;
      const snap = snapshot(state.shop);
      if (prev && prev.orderKey !== snap.orderKey) {
        resetBowl();
        resetRack();
        prev = null;
      }
      if (bowlCanvas) ensureBowl(bowlCanvas);
      syncDough(snap);
      syncRack(snap);
      prev = snap;
      paintBowl();
      paintRack();
    },
    frame(dt) {
      const step = calm ? 0 : dt;
      if (bowl) {
        if (step) bowl.step(step);
        form = calm ? formTarget : approach(form, formTarget, 5.5, step || 16);
        retireBits();
        paintBowl();
      }
      if (rack) {
        if (step) rack.step(step);
        paintRack();
      }
    },
    pointer(phase, x, y) {
      if (!dough.length || !bowl) return;
      if (phase === 'down') {
        held = grabDough(dough, x, y);
        if (held) Body.setAngularVelocity(held, 0.4);
      } else if (phase === 'move' && held) {
        dragBody(held, x, y, bowl);
      } else if (phase === 'up') {
        held = null;
      }
    },
    local(event, canvas = bowlCanvas) {
      const box = canvas?.getBoundingClientRect?.();
      if (!box) return null;
      return {
        x: ((event?.clientX || 0) - box.left) * (bowl?.width || box.width) / (box.width || 1),
        y: ((event?.clientY || 0) - box.top) * (bowl?.height || box.height) / (box.height || 1),
      };
    },
    destroy() {
      resetBowl();
      resetRack();
      bowlCanvas = null;
      rackCanvas = null;
      prev = null;
    },
  };
}

export const COLORS = Object.freeze({
  dough: DOUGH,
  doughDeep: DOUGH_DEEP,
  flour: FLOUR,
  milk: MILK,
  cinnamon: CINNAMON,
  walnut: WALNUT,
  paper: PAPER,
  ochre: OCHRE,
  birch: BIRCH,
});
