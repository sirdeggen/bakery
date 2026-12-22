// One pointer contract for every board (DESIGN 3.1): drag and tap-tap both place pieces.
// A press on a piece lifts it; a drag follows the finger; releasing over a target places it. A press that
// moves less than 12 px holds the piece, and a later tap on a target puts it down.
export function createDnd(host, cfg) {
  const SLOP = cfg.slop ?? 12;
  let held = null;
  let drag = null;
  const hostRect = () => host.getBoundingClientRect();
  const local = (e) => { const r = hostRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  const setHeld = (el) => {
    if (held && held.el !== el) { held.el.classList.remove('held'); cfg.onRelease?.(held.piece); cfg.bump?.(); }
    if (el && (!held || held.el !== el)) { el.classList.add('held'); held = { el, piece: el.__piece }; cfg.onHold?.(held.piece); cfg.pick?.(); cfg.bump?.(); }
    if (!el) held = null;
  };
  const clearHeld = () => { if (held) { held.el.classList.remove('held'); cfg.onRelease?.(held.piece); cfg.bump?.(); } held = null; };

  function glide(el) {
    el.classList.remove('lifted', 'dragging');
    const t = el.style.transform;
    el.style.transform = '';
    if (t && el.animate) el.animate([{ transform: t }, { transform: 'translate3d(0,0,0)' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.3,1.15)' });
  }

  host.addEventListener('pointerdown', (e) => {
    if (drag) return;
    const el = e.target.closest?.('.pc');
    const usable = el && el.__piece && el.__piece.fixed !== true;
    if (!usable && !held) return;
    if (e.cancelable) e.preventDefault();
    try { host.setPointerCapture(e.pointerId); } catch { /* mouse */ }
    drag = { el: usable ? el : null, piece: usable ? el.__piece : null, x0: e.clientX, y0: e.clientY, id: e.pointerId, moved: false, before: held, p0: local(e) };
    if (drag.el) { drag.el.classList.add('lifted'); cfg.pick?.(); }
  });
  host.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) > SLOP) drag.moved = true;
    if (drag.moved && drag.el) {
      drag.el.classList.add('dragging');
      drag.el.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.06)`;
      cfg.onMove?.(drag.piece, local(e));
    }
  });
  const finish = (e, cancelled) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    try { host.releasePointerCapture(e.pointerId); } catch { /* released */ }
    const pt = local(e);
    const info = { dx: e.clientX - d.x0, dy: e.clientY - d.y0, from: d.p0, to: pt, moved: d.moved };
    if (cancelled) { if (d.el) glide(d.el); return; }
    if (d.el && d.moved) {
      const target = cfg.resolve(d.piece, pt, info);
      const ok = target ? cfg.drop(d.piece, target, info) : cfg.dropEmpty?.(d.piece, info);
      clearHeld();
      if (ok) { d.el.classList.remove('lifted', 'dragging'); d.el.style.transform = ''; } else glide(d.el);
      return;
    }
    // a tap
    if (d.el) {
      d.el.classList.remove('lifted', 'dragging');
      d.el.style.transform = '';
      if (held && held.el === d.el) { setHeld(null); return; }
      if (held) {
        const target = cfg.resolve(held.piece, pt, { ...info, tap: true });
        if (target) { const hp = held.piece; clearHeld(); cfg.drop(hp, target, { ...info, tap: true }); return; }
        setHeld(d.el);
        return;
      }
      setHeld(d.el);
      return;
    }
    if (held) {
      const hp = held.piece;
      const target = cfg.resolve(hp, pt, { ...info, tap: true });
      clearHeld();
      if (target) cfg.drop(hp, target, { ...info, tap: true });
      else cfg.tapEmpty?.(hp, pt);
    }
  };
  host.addEventListener('pointerup', (e) => finish(e, false));
  host.addEventListener('pointercancel', (e) => finish(e, true));

  // keyboard: Enter holds a piece, Enter on a target puts it down
  host.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const pc = e.target.closest?.('.pc');
    if (pc && pc.__piece) { e.preventDefault(); if (held && held.el === pc) setHeld(null); else setHeld(pc); return; }
    const tg = e.target.closest?.('[data-target]');
    if (tg && held) {
      e.preventDefault();
      const hp = held.piece;
      const target = cfg.keyTarget?.(hp, tg);
      clearHeld();
      if (target) cfg.drop(hp, target, { tap: true, key: true });
    }
  });

  return {
    clear: clearHeld,
    get held() { return held?.piece || null; },
    holdWhere(fn) { const el = [...host.querySelectorAll('.pc')].find((x) => fn(x.__piece)); if (el) setHeld(el); },
    hold(piece) { const el = [...host.querySelectorAll('.pc')].find((x) => x.__piece === piece); if (el) setHeld(el); },
    destroy() { clearHeld(); },
  };
}

/** Is a point inside a rectangle grown by `snap` pixels? */
export const within = (pt, r, snap = 28) => pt.x >= r.x - snap && pt.x <= r.x + r.w + snap && pt.y >= r.y - snap && pt.y <= r.y + r.h + snap;
export const center = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
export const asPiece = (el, piece, label) => {
  el.__piece = piece;
  el.classList.add('pc');
  el.tabIndex = 0;
  el.setAttribute('role', 'button');
  if (label) el.setAttribute('aria-label', label);
  return el;
};
