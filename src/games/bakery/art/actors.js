// Animated people and Biscuit: each actor owns a small canvas that is redrawn only when it needs to be.
import { drawFigure, POSES, poseState, sizeOf } from './people.js';
import { drawBiscuit } from './biscuit.js';
import { reducedMotion } from './fx.js';

const lerp = (a, b, k) => a + (b - a) * k;

export class Actor {
  /**
   * kind 'person' (id = cast id) or 'cat'. `h` is the figure height in CSS px.
   */
  constructor({ kind = 'person', id = 'audrey', h = 200, pose = 'idle', prop = null, flip = false, label = '' }) {
    this.kind = kind;
    this.id = id;
    this.h = h * (kind === 'person' ? sizeOf(id) : 1);
    this.reduced = reducedMotion();
    this.pose = pose;
    this.prop = prop;
    this.flip = flip;
    this.t = Math.random() * 10;
    this.blinkAt = 3 + Math.random() * 3;
    this.blink = 0;
    this.hopT = -1;
    this.dirty = true;
    this.acc = 0;
    this.look = [0, 0];
    this.pxScale = Math.min(globalThis.devicePixelRatio || 1, 2);
    const w = Math.ceil(this.h * (kind === 'person' ? 1.15 : 1.5));
    const hh = Math.ceil(this.h * (kind === 'person' ? 1.3 : 1.45));
    this.w = w;
    this.hh = hh;
    this.el = document.createElement('canvas');
    this.el.width = Math.round(w * this.pxScale);
    this.el.height = Math.round(hh * this.pxScale);
    this.el.style.width = `${w}px`;
    this.el.style.height = `${hh}px`;
    this.el.className = 'actor';
    this.el.setAttribute('role', 'img');
    if (label) this.el.setAttribute('aria-label', label);
    this.g = this.el.getContext('2d');
    this.cur = this.stateFor(pose);
    this.tgt = this.stateFor(pose);
    this.cat = { mode: pose === 'asleep' ? 'asleep' : 'idle', eyes: 'open', paw: 0, tilt: 0, tail: 1, twitch: false };
    this.catTgt = { paw: 0, tilt: 0 };
    this.purr = 0;
  }

  stateFor(name) {
    const base = poseState(name, 0);
    return base;
  }

  /** Place the actor so its feet are at (x, y) in the parent's pixels. */
  place(x, y) {
    this.x = x;
    this.y = y;
    const s = this.flip ? ' scaleX(-1)' : '';
    this.el.style.transform = `translate3d(${Math.round(x - this.w / 2)}px, ${Math.round(y - this.hh * 0.92)}px, 0)${s}`;
  }

  setPose(name, opts = {}) {
    if (this.kind === 'cat') {
      this.pose = name;
      const m = { asleep: 'asleep', idle: 'idle', glad: 'glad', thinking: 'thinking', point: 'point', wiggle: 'idle', wait: 'idle' }[name] || 'idle';
      this.cat.mode = m;
      this.cat.eyes = name === 'glad' ? 'happy' : name === 'asleep' ? 'closed' : 'open';
      this.catTgt.paw = name === 'point' ? 1 : 0;
      this.catTgt.tilt = name === 'thinking' ? 0.12 : 0;
      this.cat.twitch = name === 'wiggle';
      this.cat.tail = name === 'wiggle' || name === 'glad' ? 2.2 : 1;
      if (name === 'glad') this.purr = 1.6;
      if (name === 'wiggle') { this.wiggleT = 1.2; }
      this.dirty = true;
      if (this.reduced) { this.cat.paw = this.catTgt.paw; this.cat.tilt = this.catTgt.tilt; this.draw(); }
      return;
    }
    if (!POSES[name]) name = 'idle';
    this.pose = name;
    const p = POSES[name];
    this.tgt = { ...poseState(name, 0) };
    this.tgt.hands = { l: p.lh.slice(), r: p.rh.slice() };
    this.cur.mouth = p.mouth;
    this.cur.eyes = p.eyes;
    if (name === 'glad') this.hopT = 0;
    if (name === 'waiting' && (this.id === 'hugh' || this.id === 'luke')) this.shiver = true; else this.shiver = false;
    if (opts.prop !== undefined) this.prop = opts.prop;
    if (this.reduced) { this.cur.hands = { l: p.lh.slice(), r: p.rh.slice() }; this.cur.head = p.head; this.cur.lean = p.lean; this.draw(); }
    this.dirty = true;
  }

  lookAt(dx, dy) {
    this.look = [Math.max(-3, Math.min(3, dx)), Math.max(-3, Math.min(3, dy))];
    this.dirty = true;
  }

  /** Advance by dt seconds; redraws when something changed. */
  update(dt) {
    this.t += dt;
    let moving = false;
    if (this.kind === 'person') {
      const k = this.reduced ? 1 : 1 - Math.exp(-dt * 11);
      const c = this.cur;
      const T = this.tgt;
      ['l', 'r'].forEach((s) => {
        for (let i = 0; i < 2; i++) {
          const nv = lerp(c.hands[s][i], T.hands[s][i], k);
          if (Math.abs(nv - T.hands[s][i]) > 0.0008) moving = true;
          c.hands[s][i] = nv;
        }
      });
      ['head', 'lean'].forEach((f) => {
        const nv = lerp(c[f], T[f], k);
        if (Math.abs(nv - T[f]) > 0.0008) moving = true;
        c[f] = nv;
      });
      if (this.hopT >= 0) {
        this.hopT += dt;
        const hp = this.hopT / 0.7;
        if (hp >= 1) { this.hopT = -1; c.hop = 0; } else { c.hop = Math.abs(Math.sin(hp * Math.PI * 2)) * 0.03; moving = true; }
      }
      if (this.shiver) { c.hands.l[0] += 0; }
      this.blinkAt -= dt;
      if (this.blinkAt <= 0) { this.blink = 0.12; this.blinkAt = 3 + Math.random() * 3; }
      if (this.blink > 0) { this.blink -= dt; c.blink = 1; moving = true; if (this.blink <= 0) c.blink = 0; }
    } else {
      const k = this.reduced ? 1 : 1 - Math.exp(-dt * 9);
      const nv1 = lerp(this.cat.paw, this.catTgt.paw, k);
      const nv2 = lerp(this.cat.tilt, this.catTgt.tilt, k);
      if (Math.abs(nv1 - this.catTgt.paw) > 0.002 || Math.abs(nv2 - this.catTgt.tilt) > 0.002) moving = true;
      this.cat.paw = nv1; this.cat.tilt = nv2;
      this.blinkAt -= dt;
      if (this.blinkAt <= 0) { this.blink = 0.14; this.blinkAt = 3 + Math.random() * 3; }
      if (this.blink > 0) { this.blink -= dt; this.cat.blink = 1; moving = true; if (this.blink <= 0) this.cat.blink = 0; }
      if (this.wiggleT > 0) { this.wiggleT -= dt; moving = true; if (this.wiggleT <= 0) { this.cat.twitch = false; this.cat.tail = 1; } }
      if (this.purr > 0) { this.purr -= dt; moving = true; }
      if (this.cat.mode === 'idle' || this.cat.mode === 'asleep') moving = moving || !this.reduced;
    }
    this.acc += dt;
    const breathe = !this.reduced;
    const interval = moving ? 1 / 30 : breathe ? 1 / 10 : Infinity;
    if (this.dirty || this.acc >= interval) {
      this.acc = 0;
      this.dirty = false;
      this.draw();
    }
  }

  draw() {
    const g = this.g;
    g.setTransform(this.pxScale, 0, 0, this.pxScale, 0, 0);
    g.clearRect(0, 0, this.w, this.hh);
    g.save();
    g.translate(this.w / 2, this.hh * 0.92);
    if (this.kind === 'person') {
      const c = this.cur;
      const st = { hands: c.hands, head: c.head, lean: c.lean, mouth: c.mouth, eyes: c.eyes, hop: c.hop || 0, blink: c.blink || 0, t: this.reduced ? 0 : this.t, prop: this.prop, look: this.look };
      if (this.shiver && !this.reduced) st.hands = { l: [c.hands.l[0] + Math.sin(this.t * 56) * 0.004, c.hands.l[1]], r: [c.hands.r[0] + Math.sin(this.t * 56) * 0.004, c.hands.r[1]] };
      drawFigure(g, this.id, st, this.h);
    } else {
      const c = { ...this.cat, t: this.reduced ? 0 : this.t };
      if (this.purr > 0) {
        const k = 1 - this.purr / 1.6;
        g.strokeStyle = `rgba(255,227,168,${(1 - k) * 0.7})`;
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(0, -this.h * 0.35, this.h * (0.45 + k * 0.4), this.h * (0.4 + k * 0.35), 0, 0, 7);
        g.stroke();
      }
      drawBiscuit(g, this.h, c);
    }
    g.restore();
  }
}

/** Keeps actors updating from one shared clock. */
export class Cast {
  constructor(host) {
    this.host = host;
    this.actors = new Map();
  }
  add(key, actor, x, y) {
    this.actors.set(key, actor);
    actor.place(x, y);
    this.host.append(actor.el);
    actor.draw();
    return actor;
  }
  get(key) { return this.actors.get(key); }
  setAll(pose, except) { this.actors.forEach((a, k) => { if (k !== except) a.setPose(pose); }); }
  update(dt) { this.actors.forEach((a) => a.update(dt)); }
  destroy() { this.actors.forEach((a) => a.el.remove()); this.actors.clear(); }
}
