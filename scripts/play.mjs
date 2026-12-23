// The acceptance gate's play script (see docs/DESIGN.md 9.3). It plays with the real pointer through
// window.__sparkleTest: begin, skip the opening, solve two puzzles, reload in the middle of a third, continue,
// go back, and start over. It never taps Home (that leaves the page for the hub).
export async function play({ page, shot, reload, assert, tap, drag, viewport }) {
  const T = 12000;
  const st = () => page.evaluate(() => window.__sparkleTest.state());
  const ready = () => page.waitForFunction(() => window.__sparkleTest?.state().ready, null, { timeout: T });
  const target = async (name) => {
    await page.waitForFunction((n) => !!window.__sparkleTest?.target(n), name, { timeout: T });
    return page.evaluate((n) => window.__sparkleTest.target(n), name);
  };
  const changed = async (beat) => { await page.waitForFunction((b) => window.__sparkleTest.state().beat > b, beat, { timeout: T }); await ready(); };
  const press = async (name, { wait = true } = {}) => {
    await ready();
    const t = await target(name);
    const { beat } = await st();
    await tap(t.x, t.y);
    if (wait) await changed(beat);
  };
  const flushed = () => page.waitForFunction(() => window.__sparkleTest.state().save.flushed, null, { timeout: T });

  // a control is covered when something else is the top element at its centre (a full-screen layer that eats taps)
  const covered = (names) => page.evaluate((list) => list.map((n) => {
    const t = window.__sparkleTest.target(n);
    if (!t) return '';
    const top = document.elementFromPoint(t.x, t.y);
    const hit = top?.closest?.('[data-test]')?.dataset.test;
    return hit === n ? '' : `${n} (under ${top ? `${top.tagName.toLowerCase()}.${String(top.className?.baseVal ?? top.className)}` : 'nothing'})`;
  }).filter(Boolean), names);
  const CHROME = ['home', 'sound', 'voice', 'back', 'next', 'hint', 'undo', 'again', 'another', 'begin', 'continue', 'newgame', 'decorate', 'thewindow', 'book', 'grownups'];
  const chromeFree = async (where) => { const bad = await covered(CHROME); assert(!bad.length, `${where}: covered controls: ${bad.join(', ')}`); await wholeAndBig(where); };
  // every control that is on the screen is whole in the window and at least 60 px (56 px on a phone on its side)
  const wholeAndBig = async (where) => {
    const bad = await page.evaluate((list) => {
      const W = innerWidth; const H = innerHeight; const floor = W > H && H < 480 ? 56 : 60;
      return list.map((n) => { const t = window.__sparkleTest.target(n); if (!t) return ''; const l = t.x - t.w / 2; const r = t.x + t.w / 2; const tp = t.y - t.h / 2; const b = t.y + t.h / 2; if (l < -1 || tp < -1 || r > W + 1 || b > H + 1) return `${n} is cut by the window`; if (Math.min(t.w, t.h) < floor - 0.5) return `${n} is only ${Math.round(Math.min(t.w, t.h))} px`; return ''; }).filter(Boolean);
    }, CHROME);
    assert(!bad.length, `${where}: ${bad.join(', ')}`);
  };

  // solve the current puzzle by following next(), one gesture at a time
  async function solveCurrent(id, label) {
    await ready();
    assert((await st()).puzzle?.id === id, `expected puzzle ${id}, got ${(await st()).puzzle?.id}`);
    await shot(`puzzle-${id}-start`);
    let n = 0;
    for (let guard = 0; guard < 80; guard += 1) {
      const s = await st();
      if (s.puzzle.solved) break;
      const steps = await page.evaluate(() => window.__sparkleTest.next());
      assert(steps.length, `no steps left for ${id}`);
      const g = steps[0];
      if (g.kind === 'tap') await tap(g.x, g.y); else await drag(g.x, g.y, g.x2, g.y2);
      n += 1;
      if (n === 2) await shot(`puzzle-${id}-middle`);
      await changed(s.beat);
    }
    assert((await st()).puzzle.solved, `${id} was not solved`);
    // the line she hears is the line she reads: the ribbon must follow every screen, not only the first one
    const ribbonOk = () => page.evaluate(() => { const r = document.querySelector('[data-test=ribbon]'); return !!r && r.textContent.replace(/\s+/g, ' ').trim() === window.__sparkleTest.speak().replace(/\s+/g, ' ').trim(); });
    await page.waitForTimeout(300);
    assert(await ribbonOk(), `${id}: the ribbon does not show the spoken line`);
    await shot(`puzzle-${id}-solved`);
    assert((await st()).solved.includes(id), `${id} missing from solved`);
  }

  await ready();
  assert((await st()).buttons.includes('begin'), 'the title should offer Begin on a fresh save');
  await page.waitForTimeout(500);
  await wholeAndBig('the title');
  await press('begin');
  assert((await st()).view === 'opening', 'Begin should open the opening');
  await shot('opening');
  await press('skip');
  for (let i = 0; i < 12; i += 1) {
    const s = await st();
    if (s.view === 'puzzle') break;
    if (i === 0) await shot('chapter-1-beat');
    await page.waitForTimeout(450);
    await press('next');
  }
  assert((await st()).view === 'puzzle', 'the beats should lead to a puzzle');
  await ready();
  await page.waitForTimeout(500);
  await chromeFree('the first puzzle');
  await solveCurrent('1.1');
  await page.waitForTimeout(450);
  await press('next');
  await solveCurrent('1.2');
  await shot('solved-two');
  // turning the iPad after a solve keeps the solved board and its Next button
  if (viewport) {
    await page.setViewportSize({ width: viewport.height, height: viewport.width });
    await page.waitForTimeout(900);
    await ready();
    const turned = await st();
    assert(turned.puzzle?.id === '1.2' && turned.puzzle.solved, 'a solved puzzle should stay solved when the screen turns');
    await page.waitForFunction(() => !!window.__sparkleTest.target('next'), null, { timeout: T });
    await chromeFree('after turning');
    await shot('solved-turned');
    await page.setViewportSize(viewport);
    await page.waitForTimeout(900);
    await ready();
  }
  await page.waitForFunction(() => !!window.__sparkleTest.target('next'), null, { timeout: T });
  await page.waitForTimeout(450);
  await press('next');
  await ready();
  assert((await st()).puzzle?.id === '1.3', 'Next should open 1.3');
  const solvedCount = (await st()).solved.length;
  assert(solvedCount >= 2, `at least two puzzles should be solved, got ${solvedCount}`);
  // one gesture of 1.3, then reload in the middle
  const steps = await page.evaluate(() => window.__sparkleTest.next());
  const g0 = steps[0];
  const before = await st();
  if (g0.kind === 'tap') await tap(g0.x, g0.y); else await drag(g0.x, g0.y, g0.x2, g0.y2);
  await changed(before.beat);
  const moves = (await st()).puzzle.moves;
  assert(moves >= 1, 'a move should have been recorded');
  await flushed();
  await reload();
  await ready();
  const s2 = await st();
  assert(s2.view === 'title' && s2.buttons.includes('continue'), 'after a reload the title should offer Continue');
  const label = await page.evaluate(() => document.querySelector('[data-test="continue"]').textContent);
  assert(/Chapter 1|Puzzle 1\.3/.test(label), `Continue should say where she was, got "${label}"`);
  await shot('title-continue');
  // the window opened from the title: its controls work, and Back leaves it
  await press('thewindow');
  assert((await st()).view === 'window', 'The window button should open the window');
  await chromeFree('the window');
  await shot('window');
  await press('back');
  await ready();
  assert((await st()).view === 'title', 'Back from the window should return to the title');
  await press('continue');
  await ready();
  const s3 = await st();
  assert(s3.puzzle?.id === '1.3', 'Continue should restore puzzle 1.3');
  assert(s3.puzzle.moves === moves, `the half-done puzzle should come back as it was (${s3.puzzle.moves} vs ${moves})`);
  await shot('restored');
  // back to the title, then a new game
  await press('back');
  await ready();
  assert((await st()).view === 'title', 'Back should return to the title');
  await press('newgame');
  assert((await st()).view === 'confirm', 'New game should ask first');
  const b = (await st()).buttons;
  assert(b.includes('confirm-yes') && b.includes('confirm-no'), 'the question needs two answers');
  await shot('confirm');
  await press('confirm-yes');
  await ready();
  const s4 = await st();
  assert(s4.solved.length === 0 && s4.buttons.includes('begin') && s4.save.started === false, 'starting over should clear the story');
  await shot('title-fresh');
  return { solved: solvedCount, continued: true, reset: true };
}
