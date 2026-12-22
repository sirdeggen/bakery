// Puts a baked scene, an animated overlay and the people of the scene into a screen.
import { bakeScene } from './art/scenes.js';
import { createFx } from './art/fx.js';
import { Actor, Cast } from './art/actors.js';

const cache = new Map();

function fontsReady() {
  const f = globalThis.document?.fonts;
  if (!f?.load) return Promise.resolve();
  const loads = Promise.all([f.load('700 30px "Lobster Two"'), f.load('700 20px Andika')]).catch(() => {});
  return Promise.race([loads, new Promise((r) => setTimeout(r, 1500))]);
}
export { fontsReady };

/** Bake (or reuse) a scene; the last two baked scenes stay in memory. */
export function getBake(name, W, H, dpr, opts = {}) {
  const key = `${name}|${W}|${H}|${dpr}|${opts.key || ''}`;
  if (cache.has(key)) {
    const v = cache.get(key);
    cache.delete(key);
    cache.set(key, v);
    return v;
  }
  const v = bakeScene(name, W, H, dpr, opts);
  cache.set(key, v);
  while (cache.size > 2) cache.delete(cache.keys().next().value);
  return v;
}

/**
 * Create canvases and actors inside `host` (a .screen). Returns a handle with `anchors`, `cast`, `fx` and `destroy`.
 * `people` is a list of { key, kind, id, pose, h, at: [x, y] | 'anchorName', prop, flip }.
 */
export async function mountScene(host, name, W, H, { people = [], bakeOpts = {}, fxHooks = {}, fxExtra = {} } = {}) {
  await fontsReady();
  const dpr = globalThis.devicePixelRatio || 1;
  const baked = getBake(name, W, H, dpr, bakeOpts);
  const bg = document.createElement('canvas');
  bg.className = 'bg';
  bg.width = baked.canvas.width;
  bg.height = baked.canvas.height;
  bg.style.width = `${W}px`;
  bg.style.height = `${H}px`;
  bg.getContext('2d').drawImage(baked.canvas, 0, 0);
  const layer = document.createElement('div');
  layer.className = 'actors';
  const fxc = document.createElement('canvas');
  fxc.className = 'fx';
  host.prepend(fxc);
  host.prepend(layer);
  host.prepend(bg);
  const cast = new Cast(layer);
  const anchors = baked.anchors || {};
  people.forEach((p) => {
    const an = Array.isArray(p.at) ? null : anchors[p.at];
    const a = new Actor({ kind: p.kind || 'person', id: p.id, h: p.h || an?.h || an?.s, pose: p.pose || 'idle', prop: p.prop || null, flip: !!p.flip, label: p.label || '' });
    const [x, y] = Array.isArray(p.at) ? p.at : [anchors[p.at].x, anchors[p.at].y];
    cast.add(p.key || p.id, a, x, y);
    if (p.cutAt != null) a.el.style.clipPath = `inset(0 0 ${Math.max(0, Math.round(y + a.hh * 0.08 - p.cutAt))}px 0)`;
  });
  const fx = createFx(fxc, W, H, { ...(baked.fx || {}), ...fxExtra }, { tick: (dt) => cast.update(dt), ...fxHooks });
  fx.start();
  // a second, empty overlay above the controls carries the celebrations, so a solid board never hides them
  const topC = document.createElement('canvas');
  topC.className = 'fx fxtop';
  host.append(topC);
  const topFx = createFx(topC, W, H, { flakes: 0 }, {});
  topFx.start();
  // when motion is reduced the loop never runs; actors still need their first draw
  return {
    anchors,
    cast,
    fx,
    topFx,
    baked,
    destroy() {
      fx.stop();
      topFx.stop();
      cast.destroy();
    },
  };
}
