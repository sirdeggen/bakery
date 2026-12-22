import assert from 'node:assert/strict';
import test from 'node:test';
import { createScore } from '../src/games/bakery/soundscape.js';
import {
  createBowl,
  createRack,
  grabDough,
  growCluster,
  radiusFor,
  restGood,
  spawnBits,
  spawnCluster,
  spawnGood,
  squashFromSpeed,
} from '../src/games/bakery/stage.js';

test('poured flour falls, and a dragged dough ball stays in the bowl', () => {
  const world = createBowl(180, 140);
  const bits = spawnBits(world, 'flour', 1, 180);
  const y0 = bits[0].body.position.y;
  for (let i = 0; i < 100; i += 1) world.step(16.7);
  assert.ok(bits[0].body.position.y > y0 + 20, `flour y ${bits[0].body.position.y}`);
  const balls = spawnCluster(world, 2, 180, 140, { rest: true });
  const held = grabDough(balls, balls[0].position.x, balls[0].position.y);
  assert.equal(held, balls[0]);
  const squashed = squashFromSpeed(8, 1, radiusFor(2));
  assert.ok(squashed.rx > radiusFor(2));
  assert.ok(squashed.ry < radiusFor(2));
  assert.ok(Math.abs(squashed.rx * squashed.ry - radiusFor(2) ** 2) < 1);
  world.destroy();
});

test('a muffin settles on the tray and a bigger mix grows the dough', () => {
  const world = createRack(210, 120);
  const good = spawnGood(world, 'muffin', 0, 210);
  const y0 = good.body.position.y;
  for (let i = 0; i < 140; i += 1) world.step(16.7);
  assert.ok(good.body.position.y > y0 + 25, `muffin y ${good.body.position.y}`);
  const speed = Math.hypot(good.body.velocity.x, good.body.velocity.y);
  assert.ok(speed < 2.5, `still moving ${speed}`);
  const parked = restGood(world, 'loaf', 1, 210, 120);
  assert.ok(parked.body.position.y > 70);
  world.destroy();

  const bowl = createBowl(180, 140);
  const balls = spawnCluster(bowl, 1, 180, 140, { rest: true });
  const before = balls[0].circleRadius;
  growCluster(balls, 1, 3);
  assert.ok(balls[0].circleRadius > before);
  bowl.destroy();
});

test('the bakery score stays quiet when the mixer is a stub', () => {
  const heard = [];
  const audio = {
    tone(opts) { heard.push(opts.freq); },
    whoosh() {},
    ready() { heard.push('ready'); },
    chime() { heard.push('chime'); },
    golden() { heard.push('golden'); },
  };
  const score = createScore(audio);
  score.pour('flour');
  score.pour('flour');
  score.squish();
  score.coin(1);
  score.coin(3);
  score.knock();
  score.knock();
  score.open();
  score.paid();
  score.grew();
  assert.ok(heard.includes('ready'));
  assert.ok(heard.includes('chime'));
  assert.ok(heard.includes('golden'));
  assert.ok(heard.filter((item) => item === 415 || item === 415 * 1.5).length >= 1);
  assert.doesNotThrow(() => createScore(null).pour('milk'));
});
