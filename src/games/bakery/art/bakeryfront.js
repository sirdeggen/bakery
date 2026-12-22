// The bakery seen from the lane: pink sugar-glazed walls, a rooftop marquee, a glowing arched window.
import { PAL, mix, rgba, lighten, darken } from './palette.js';
import { candy, spec, glow, contact, ellipsePath, rectPath, polyPath, bead } from './candy.js';
import { vgrad, dripCap, windowSpill, signText } from './draw.js';

function scallopedAwning(g, rnd, x, y, w, h, stripes = 9) {
  const sw = w / stripes;
  // body: stripes as candy trapezoids so each stripe is glossy
  for (let i = 0; i < stripes; i++) {
    const pink = i % 2 === 0;
    const ramp = pink ? PAL.pink : PAL.mint;
    const x0 = x + i * sw;
    const p = new Path2D();
    p.moveTo(x0 + sw * 0.0 - (i - stripes / 2) * 0.0, y);
    p.lineTo(x0 + sw, y);
    p.lineTo(x0 + sw + (i + 1 - stripes / 2) * 1.2, y + h);
    p.arc(x0 + sw / 2 + (i + 0.5 - stripes / 2) * 1.2, y + h, sw / 2 + 0.6, 0, Math.PI);
    p.lineTo(x0 + (i - stripes / 2) * 1.2, y + h);
    p.closePath();
    candy(g, p, { light: ramp[0], base: ramp[1], dark: ramp[2], rim: 'rgba(255,220,180,.3)', bx: x0 + sw * 0.4, by: y + h * 0.3, br: Math.max(sw * 1.5, h * 0.9), gloss: 0.8 });
  }
  // a snow ridge on top
  dripCap(g, x - 4, y - 6, x + w + 4, y - 6, 6, rnd, PAL.snow, { up: 6, dripW: 17 });
}

/**
 * Draws the bakery with its ground line at `base`, left edge x, width w.
 * Returns anchors for the door, the window, the chimney and the sign.
 */
export function bakeryFront(g, rnd, x, base, w, o = {}) {
  const wallH = o.wallH ?? w * 0.62;
  const roofH = o.roofH ?? w * 0.15;
  const signH = o.signH ?? w * 0.27;
  const top = base - wallH;
  const cx = x + w / 2;
  const text = o.text ?? "Audrey's Bakery";
  // ground shadow and glow on the snow
  contact(g, cx, base + 4, w * 0.62, w * 0.06, 'rgba(8,16,40,.55)');
  // door/window geometry
  const winW = w * 0.46;
  const winH = wallH * 0.5;
  const winX = x + w * 0.07;
  const winY = base - wallH * 0.13 - winH;
  const doorW = w * 0.24;
  const doorH = wallH * 0.8;
  const doorX = x + w * 0.72;
  const doorY = base - doorH;
  // warm light on the snow from window and door (behind the building edges)
  windowSpill(g, winX, winY, winW, winH, w * 0.36, '255,160,70', 0.55);
  windowSpill(g, doorX, doorY + doorH * 0.2, doorW, doorH * 0.8, w * 0.3, '255,170,80', 0.5);

  // roof (pitched, berry tiles) mostly buried under thick glossy snow
  const roofPts = [[x - w * 0.045, top + 4], [x + w * 0.08, top - roofH], [x + w * 0.92, top - roofH], [x + w * 1.045, top + 4]];
  const roof = polyPath(roofPts);
  candy(g, roof, { light: '#6B7FC4', base: '#3A5FB0', dark: '#223A7A', rim: 'rgba(255,190,120,.3)', bx: cx, by: top - roofH * 0.4, br: w * 0.6, gloss: 0.35 });
  const snowRoof = polyPath([[x - w * 0.05, top + 6], [x + w * 0.085, top - roofH - 3], [x + w * 0.915, top - roofH - 3], [x + w * 1.05, top + 6], [x + w * 0.9, top - roofH * 0.34], [x + w * 0.1, top - roofH * 0.34]]);
  candy(g, snowRoof, { light: '#FFFFFF', base: PAL.snow[0], dark: PAL.snow[2], rim: 'rgba(255,255,255,0)', bx: cx - w * 0.2, by: top - roofH, br: w * 0.7, gloss: 0.9 });
  // the eave: a fat lip of snow with long icing drips
  dripCap(g, x - w * 0.05, top + 2, x + w * 1.05, top + 2, w * 0.03, rnd, PAL.snow, { up: w * 0.02, dripW: 22 });
  // a cornice of piped cream beads under the eave
  for (let bx2 = x + 10; bx2 < x + w - 6; bx2 += 17) bead(g, bx2, top + w * 0.062, 5.2);

  // chimney
  const chx = x + w * 0.9;
  const chimney = rectPath(chx, top - roofH - w * 0.14, w * 0.085, w * 0.19, 3);
  candy(g, chimney, { light: '#F4B866', base: '#A5571E', dark: '#5A2B10', rim: 'rgba(255,190,120,.3)', bx: chx, by: top - roofH, br: w * 0.1, gloss: 0.3 });
  dripCap(g, chx - 3, top - roofH - w * 0.14, chx + w * 0.085 + 3, top - roofH - w * 0.14, 6, rnd, PAL.snow, { up: 4, dripW: 9 });

  // the wall
  const wall = rectPath(x, top, w, wallH, 6);
  candy(g, wall, { light: PAL.pink[0], base: PAL.pink[1], dark: PAL.pink[2], rim: 'rgba(255,255,255,.25)', bx: x + w * 0.35, by: top + wallH * 0.3, br: w * 0.72, gloss: 0.45 });
  g.save();
  g.clip(wall);
  // soft vertical sugar stripes
  for (let i = 0; i < 22; i++) {
    g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(158,42,92,.05)';
    g.fillRect(x + (i * w) / 22, top, w / 22, wallH);
  }
  // a wainscot band of cocoa
  const wb = rectPath(x, base - wallH * 0.1, w, wallH * 0.1, 0);
  candy(g, wb, { light: PAL.cocoa[0], base: PAL.cocoa[1], dark: PAL.cocoa[2], rim: 'rgba(255,190,120,.25)', bx: cx, by: base - wallH * 0.05, br: w * 0.5, gloss: 0.4 });
  // warm light grazing the wall from the window
  glow(g, winX + winW / 2, winY + winH * 0.5, w * 0.6, '255,180,90', 0.3);
  g.restore();
  // corner pilasters in mint
  [x, x + w - w * 0.035].forEach((px) => {
    const pil = rectPath(px, top, w * 0.035, wallH, 4);
    candy(g, pil, { light: PAL.mint[0], base: PAL.mint[1], dark: PAL.mint[2], rim: 'rgba(255,255,255,.25)', bx: px, by: top + wallH * 0.3, br: wallH * 0.7, gloss: 0.6 });
  });

  // the arched window
  const arch = rectPath(winX, winY, winW, winH, 10);
  // frame (mint, glossy) drawn bigger first
  const fr = 9;
  const frame = rectPath(winX - fr, winY - fr, winW + fr * 2, winH + fr * 2 + 2, 16);
  candy(g, frame, { light: PAL.mint[0], base: PAL.mint[1], dark: PAL.mint[2], rim: 'rgba(255,255,255,.3)', bx: winX + winW * 0.3, by: winY, br: winW * 0.7, gloss: 0.8 });
  g.save();
  g.clip(arch);
  g.fillStyle = vgrad(g, winY, winY + winH, [[0, '#FFE3A8'], [0.5, '#FFC46B'], [1, '#FF9E3F']]);
  g.fillRect(winX, winY - 4, winW, winH + 8);
  glow(g, winX + winW / 2, winY + winH * 0.72, winW * 0.75, '255,246,214', 0.85);
  // interior: shelves, loaves, hanging lamps
  const shelfYs = [winY + winH * 0.42, winY + winH * 0.7];
  shelfYs.forEach((sy, si) => {
    const sh = rectPath(winX, sy, winW, winH * 0.035, 1);
    candy(g, sh, { light: PAL.cocoa[0], base: PAL.cocoa[1], dark: PAL.cocoa[2], rim: 'rgba(0,0,0,0)', bx: winX + winW / 2, by: sy, br: winW * 0.5, gloss: 0.3 });
    let px = winX + winW * 0.08;
    let k = 0;
    while (px < winX + winW * 0.92) {
      const kind = (k + si) % 4;
      const bw = winW * (kind === 2 ? 0.1 : 0.13);
      const bh = bw * (kind === 1 ? 0.55 : 0.7);
      if (kind === 2) {
        // a cake: pink glaze, cherry
        const cake = rectPath(px, sy - bh * 1.1, bw, bh * 1.1, 4);
        candy(g, cake, { light: PAL.cream[0], base: PAL.cream[1], dark: PAL.cream[2], rim: 'rgba(0,0,0,0)', bx: px + bw / 2, by: sy - bh * 0.5, br: bw * 0.6, gloss: 0.6 });
        const gl = rectPath(px, sy - bh * 1.1, bw, bh * 0.5, 4);
        candy(g, gl, { light: PAL.pink[0], base: PAL.pink[1], dark: PAL.pink[2], rim: 'rgba(0,0,0,0)', bx: px + bw / 2, by: sy - bh, br: bw * 0.6, gloss: 0.7 });
        g.fillStyle = PAL.cherry[1];
        g.beginPath();
        g.arc(px + bw / 2, sy - bh * 1.25, bw * 0.12, 0, 7);
        g.fill();
      } else {
        const loaf = ellipsePath(px + bw / 2, sy - bh / 2, bw / 2, bh / 2);
        candy(g, loaf, { light: PAL.bread[0], base: PAL.bread[1], dark: PAL.bread[2], rim: 'rgba(255,230,160,.3)', bx: px + bw / 2, by: sy - bh / 2, br: bw * 0.55, gloss: 0.6 });
        spec(g, px + bw * 0.35, sy - bh * 0.7, bw * 0.12, bh * 0.07, -0.4);
      }
      px += bw * 1.35;
      k++;
    }
  });
  // hanging lamps
  [0.22, 0.5, 0.78].forEach((t) => {
    const lx = winX + winW * t;
    g.strokeStyle = 'rgba(62,32,20,.7)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(lx, winY);
    g.lineTo(lx, winY + winH * 0.16);
    g.stroke();
    glow(g, lx, winY + winH * 0.2, winH * 0.2, '255,250,225', 0.9);
    g.fillStyle = '#FFF6D6';
    g.beginPath();
    g.arc(lx, winY + winH * 0.2, winH * 0.035, 0, 7);
    g.fill();
  });
  // glass reflection
  g.fillStyle = 'rgba(255,255,255,.12)';
  g.beginPath();
  g.moveTo(winX + winW * 0.1, winY + winH);
  g.lineTo(winX + winW * 0.42, winY - 4);
  g.lineTo(winX + winW * 0.55, winY - 4);
  g.lineTo(winX + winW * 0.23, winY + winH);
  g.fill();
  // mullion
  g.strokeStyle = PAL.mint[2];
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(winX + winW / 2, winY - 2);
  g.lineTo(winX + winW / 2, winY + winH);
  g.moveTo(winX, winY + winH * 0.36);
  g.lineTo(winX + winW, winY + winH * 0.36);
  g.stroke();
  g.restore();
  // window sill with snow and a flower box of tiny cakes
  const sill = rectPath(winX - fr - 6, winY + winH, winW + fr * 2 + 12, 12, 5);
  candy(g, sill, { light: PAL.snow[0], base: PAL.snow[1], dark: PAL.snow[2], rim: 'rgba(255,255,255,0)', bx: winX + winW / 2, by: winY + winH, br: winW * 0.6, gloss: 0.7 });
  // awning over the window
  scallopedAwning(g, rnd, winX - fr - 12, winY - fr - 26, winW + fr * 2 + 24, 34, 9);

  // the door
  const door = new Path2D();
  door.moveTo(doorX, base);
  door.lineTo(doorX, doorY + doorW / 2);
  door.arc(doorX + doorW / 2, doorY + doorW / 2, doorW / 2, Math.PI, 0);
  door.lineTo(doorX + doorW, base);
  door.closePath();
  const dfr = 8;
  const dframe = new Path2D();
  dframe.moveTo(doorX - dfr, base);
  dframe.lineTo(doorX - dfr, doorY + doorW / 2);
  dframe.arc(doorX + doorW / 2, doorY + doorW / 2, doorW / 2 + dfr, Math.PI, 0);
  dframe.lineTo(doorX + doorW + dfr, base);
  dframe.closePath();
  candy(g, dframe, { light: PAL.mint[0], base: PAL.mint[1], dark: PAL.mint[2], rim: 'rgba(255,255,255,.3)', bx: doorX, by: doorY, br: doorH * 0.6, gloss: 0.8 });
  g.save();
  g.clip(door);
  // open door: a warm, deep interior
  g.fillStyle = vgrad(g, doorY, base, [[0, '#FFD58A'], [0.6, '#FFB257'], [1, '#E8782A']]);
  g.fillRect(doorX, doorY, doorW, doorH);
  glow(g, doorX + doorW / 2, base - doorH * 0.3, doorW * 0.9, '255,244,210', 0.8);
  // back wall shelf and floor line
  g.fillStyle = 'rgba(120,52,10,.25)';
  g.fillRect(doorX, base - doorH * 0.08, doorW, doorH * 0.08);
  g.restore();
  // wreath above the door
  const wx = doorX + doorW / 2;
  const wy = doorY - 28;
  g.lineWidth = 9;
  g.strokeStyle = '#17705D';
  g.beginPath(); g.arc(wx, wy, 15, 0, 7); g.stroke();
  g.strokeStyle = '#2FB38F';
  g.lineWidth = 5;
  g.beginPath(); g.arc(wx, wy, 15, 0.3, 5.2); g.stroke();
  [0.5, 2.1, 3.7, 5.2].forEach((a) => bead(g, wx + Math.cos(a) * 15, wy + Math.sin(a) * 15, 3.2, ['#FF7A92', '#D81E4B', '#8E1033']));
  // the step
  const step = rectPath(doorX - 14, base - 8, doorW + 28, 14, 6);
  candy(g, step, { light: PAL.snow[0], base: PAL.snow[1], dark: PAL.snow[2], rim: 'rgba(255,255,255,0)', bx: wx, by: base, br: doorW * 0.6, gloss: 0.7 });

  // marquee sign on posts above the roof
  const mw = Math.min(w * 1.08, o.marqueeW ?? w * 1.08);
  const mh = signH;
  const mx = x + w * (o.signShift ?? 0) - w * 0.02;
  const my = top - roofH - mh * 0.55 - w * 0.04;
  [mx + mw * 0.2, mx + mw * 0.8].forEach((px) => {
    const post = rectPath(px - 5, my + mh * 0.8, 10, mh * 0.5, 2);
    g.fillStyle = '#14244F';
    g.fill(post);
  });
  const board = rectPath(mx, my, mw, mh, mh * 0.22);
  // glow behind the board
  glow(g, cx, my + mh / 2, mw * 0.62, '255,150,200', 0.35);
  candy(g, board, { light: '#2E4C96', base: '#1B3170', dark: '#0C1633', rim: 'rgba(255,200,230,.3)', bx: cx - mw * 0.2, by: my, br: mw * 0.6, gloss: 0.5 });
  // piped icing frame: beads around the board, golden bulbs in the corners
  const bpts = [];
  const inset = 7;
  const per = [[mx + inset, my + inset, mx + mw - inset, my + inset], [mx + mw - inset, my + inset, mx + mw - inset, my + mh - inset], [mx + mw - inset, my + mh - inset, mx + inset, my + mh - inset], [mx + inset, my + mh - inset, mx + inset, my + inset]];
  per.forEach(([ax, ay, bx2, by2]) => {
    const len = Math.hypot(bx2 - ax, by2 - ay);
    const n = Math.round(len / 22);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const bxp = ax + (bx2 - ax) * t;
      const byp = ay + (by2 - ay) * t;
      const bulb = i % 2 === 0;
      if (bulb) {
        glow(g, bxp, byp, 15, '255,196,107', 0.75);
        g.fillStyle = '#FFE3A8';
        g.beginPath(); g.arc(bxp, byp, 4.6, 0, 7); g.fill();
      } else {
        bead(g, bxp, byp, 4.6);
      }
    }
  });
  // lettering
  const fontPx = Math.min(mh * 0.62, o.fontPx ?? 200);
  g.font = `700 ${fontPx}px "Lobster Two", cursive`;
  let tw = g.measureText(text).width;
  const maxW = mw * 0.86;
  const fs = tw > maxW ? fontPx * (maxW / tw) : fontPx;
  glow(g, cx, my + mh / 2, mw * 0.5, '255,120,180', 0.3);
  signText(g, text, cx, my + mh / 2, fs);
  // a small cherry on the sign corner
  bead(g, mx + mw - 6, my + 6, 7, ['#FF7A92', '#D81E4B', '#8E1033']);

  return {
    door: { x: doorX + doorW / 2, y: base, w: doorW, h: doorH },
    win: { x: winX, y: winY, w: winW, h: winH },
    chimney: { x: chx + w * 0.04, y: top - roofH - w * 0.15 },
    sign: { x: mx, y: my, w: mw, h: mh },
    top: my,
    glowPts: [
      { x: winX + winW / 2, y: winY + winH * 0.55, r: winW * 0.9 },
      { x: doorX + doorW / 2, y: doorY + doorH * 0.5, r: doorW * 1.2 },
    ],
  };
}
