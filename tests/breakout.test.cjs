const { test } = require('node:test');
const assert = require('node:assert/strict');
const { harness } = require('./harness.cjs');
const plain = value => JSON.parse(JSON.stringify(value));

test('random boards depend on seed and difficulty, stay bounded and have no level progression', async () => {
  const h = harness(), api = h.load('utils/breakout.js');
  const first = api.generateBoard(1234,600,'normal');
  assert.deepEqual(plain(first),plain(api.generateBoard(1234,600,'normal')));
  assert.notDeepEqual(plain(first),plain(api.generateBoard(4321,600,'normal')));
  for (const height of [300,340,420,600]) for (const difficulty of ['easy','normal','hard']) {
    const bricks = api.generateBoard(19,height,difficulty);
    assert.ok(bricks.length >= 28 && bricks.length <= 80);
    assert.ok(bricks.every(b=>b.x>=12 && b.x+b.w<=348 && b.y+b.h<height*.38 && b.hp>=1 && b.hp<=2));
    assert.ok(new Set(bricks.map(b=>b.x)).size>=8);
    if (height===600) assert.ok(bricks.length>=40);
    assert.ok(new Set(bricks.map(b=>b.y)).size<=8);
    assert.equal('level' in api.createBreakout(19,difficulty,height),false);
  }
  assert.equal(api.nextLevel,undefined);
  await h.close();
});

test('paddle clamps to the field, carries the waiting ball, and launch has bounded speed', async () => {
  const h = harness(), a = h.load('utils/breakout.js'), g = a.createBreakout(42, 'normal', 480);
  a.movePaddle(g, -50); assert.equal(g.paddle.x, g.paddle.w / 2);
  assert.equal(g.ball.x, g.paddle.x);
  a.movePaddle(g, 900); assert.equal(g.paddle.x, 360 - g.paddle.w / 2);
  assert.equal(g.status, 'ready');
  a.launch(g); assert.equal(g.status, 'playing'); assert.ok(g.ball.vy < 0);
  assert.ok(Math.hypot(g.ball.vx, g.ball.vy) <= 380);
  await h.close();
});

test('walls reflect the ball and a tough brick takes exactly two distinct hits', async () => {
  const h = harness(), a = h.load('utils/breakout.js'), g = a.createBreakout(42);
  g.status = 'playing'; g.ball = { x: 7, y: 300, vx: -200, vy: 0, r: 6 };
  a.step(g, .02); assert.ok(g.ball.vx > 0); assert.ok(g.ball.x >= 6);
  g.bricks = [{ id: 0, x: 100, y: 100, w: 50, h: 18, hp: 2, maxHp: 2 }];
  g.ball = { x: 125, y: 80, vx: 0, vy: 300, r: 6 };
  a.step(g, .05); assert.equal(g.bricks[0].hp, 1); assert.ok(g.ball.vy < 0);
  assert.equal(g.status, 'playing');
  g.ball = { x: 125, y: 80, vx: 0, vy: 300, r: 6 };
  a.step(g, .05); assert.equal(g.bricks[0].hp, 0); assert.equal(g.status, 'cleared');
  await h.close();
});

test('paddle contact controls angle and does not bounce a ball already below the paddle', async () => {
  const h = harness(), a = h.load('utils/breakout.js');
  for (const side of [-1, 1]) {
    const g = a.createBreakout(1); g.status = 'playing';
    g.ball = { x: g.paddle.x + side * g.paddle.w * .4, y: g.paddle.y - 10, vx: 0, vy: 250, r: 6 };
    a.step(g, .03); assert.ok(g.ball.vy < 0); assert.equal(Math.sign(g.ball.vx), side);
    assert.ok(Math.abs(g.ball.vy) >= Math.hypot(g.ball.vx, g.ball.vy) * .49);
  }
  const missed = a.createBreakout(1); missed.status = 'playing';
  missed.ball = { x: missed.paddle.x, y: missed.paddle.y + 15, vx: 0, vy: 250, r: 6 };
  a.step(missed, .02); assert.ok(missed.ball.vy > 0);
  await h.close();
});

test('a dropped ball costs one life and waits for launch without changing the current board', async () => {
  const h = harness(), a = h.load('utils/breakout.js'), g = a.createBreakout(123, 'easy');
  const layout = plain(g.bricks);
  for (const lives of [2, 1, 0]) {
    g.status = 'playing'; g.ball.y = g.height + 12; g.ball.vy = 200;
    a.step(g, .01); assert.equal(g.lives, lives);
    assert.equal(g.status, lives ? 'ready' : 'over');
    a.step(g, 1); assert.equal(g.lives, lives);
  }
  const retry = a.createBreakout(g.seed, g.difficulty, g.height);
  assert.deepEqual(plain(retry.bricks), layout); assert.equal(retry.lives, 3);
  assert.equal('level' in retry,false);
  await h.close();
});

test('long frame gaps are bounded, paused games stay still, and resize preserves brick damage', async () => {
  const h = harness(), a = h.load('utils/breakout.js'), g = a.createBreakout(9);
  a.launch(g); g.ball.x = 180; g.ball.y = 300; g.ball.vx = 100; g.ball.vy = 100;
  a.step(g, 10); assert.ok(g.ball.x <= 185.01);
  g.status = 'paused'; const ball = plain(g.ball); a.step(g, 1); assert.deepEqual(plain(g.ball), ball);
  g.bricks[0].hp = 0; a.resizeField(g, 350);
  assert.equal(g.bricks[0].hp, 0); assert.equal(g.status, 'paused'); assert.equal(g.height, 350);
  assert.ok(g.ball.y < 350);
  await h.close();
});

test('save restores the current bricks safely paused and rejects invalid state', async () => {
  const h = harness(), a = h.load('utils/breakout.js'), g = a.createBreakout(22);
  a.launch(g); g.bricks[0].hp = 0; a.step(g, .03);
  const saved = a.snapshot(g), restored = a.restoreBreakout(saved);
  assert.equal(restored.status, 'paused'); assert.equal(restored.bricks[0].hp, 0);
  assert.deepEqual(plain(restored.ball), plain(g.ball));
  for (const bad of [null, {}, { ...saved, lives: -1 }, { ...saved, ball: { ...saved.ball, x: NaN } }, { ...saved, bricks: [] }, { ...saved, bricks: [null] }]) {
    assert.equal(a.restoreBreakout(bad), null);
  }
  await h.close();
});

test('first measured layout matches its generated seed and the canvas uses its own pixel ratio', async () => {
  const h = harness(), {state:s} = h.component('pages/breakout/index.vue');
  const context = new Proxy({}, { get: (target, key) => target[key] || (() => {}), set: (target, key, value) => { target[key] = value; return true; } });
  const canvas = { getContext: () => context };
  h.uni.createSelectorQuery = () => {
    const query = { in: () => query, select: () => query, fields: () => query,
      exec: callback => callback([{node:canvas, left:16, width:288, height:392}]) };
    return query;
  };
  s.startNew('normal', 123);
  await h.lifecycle('mounted');
  const layout = plain(s.game.value.bricks);
  assert.equal(canvas.width, 576); assert.equal(canvas.height, 784);
  const a=h.load('utils/breakout.js');
  assert.deepEqual(layout,plain(a.generateBoard(123,s.game.value.height,'normal')));
  await h.lifecycle('show');
  assert.deepEqual(plain(s.game.value.bricks),layout);
  s.primaryAction(); await h.lifecycle('show');
  assert.equal(s.game.value.status, 'paused'); assert.equal(h.timers.size, 0);
  await h.close();
});

test('every replay starts a fresh random board with three lives, no level and no confirmation prompt', async () => {
  const h = harness(), {state:s}=h.component('pages/breakout/index.vue');
  s.startNew('normal',5); s.game.value.lives=1; s.game.value.score=100;
  const original=plain(s.game.value.bricks);
  s.restart();
  assert.notEqual(s.game.value.seed,5); assert.notDeepEqual(plain(s.game.value.bricks),original);
  assert.equal(s.game.value.lives,3); assert.equal(s.game.value.score,0);
  assert.equal('level' in s.game.value,false);
  const wonSeed=s.game.value.seed;
  s.game.value.bricks.forEach(b=>{b.hp=0;}); s.game.value.status='cleared';
  s.primaryAction();
  assert.notEqual(s.game.value.seed,wonSeed); assert.equal(s.game.value.status,'ready');
  assert.equal(s.game.value.lives,3); assert.equal(s.game.value.score,0);
  const failedSeed=s.game.value.seed;
  s.game.value.status='over'; s.game.value.lives=0; s.primaryAction();
  assert.notEqual(s.game.value.seed,failedSeed); assert.equal(s.game.value.lives,3);
  await h.close();
});

test('page pauses and releases its animation on background and restores without auto-playing', async () => {
  const h = harness(); const {state:s} = h.component('pages/breakout/index.vue');
  s.startNew('normal', 99); s.primaryAction();
  assert.equal(s.game.value.status, 'playing'); assert.equal(h.timers.size, 1);
  await h.advance(40); await h.lifecycle('hide');
  assert.equal(s.game.value.status, 'paused'); assert.equal(h.timers.size, 0);
  const saved = h.read('breakout'); const ball = plain(s.game.value.ball);
  await h.advance(2000); assert.deepEqual(plain(s.game.value.ball), ball);
  await h.close();
  const reopened = harness({breakout:saved}); const {state:r} = reopened.component('pages/breakout/index.vue');
  assert.equal(r.game.value.seed, 99); assert.equal(r.game.value.status, 'paused'); assert.equal(reopened.timers.size, 0);
  r.primaryAction(); assert.equal(reopened.timers.size, 1); await reopened.close(); assert.equal(reopened.timers.size, 0);
});


test('every seeded layout includes explosive bricks and both useful drops', async () => {
  const h = harness(), a = h.load('utils/breakout.js');
  for (const seed of [0, 1, 19, 999, 4294967295]) for (const height of [300, 600]) {
    const bricks = a.generateBoard(seed,height);
    assert.ok(bricks.some(b => b.type === 'blast'));
    assert.ok(bricks.some(b => b.drop === 'wide'));
    assert.ok(bricks.some(b => b.drop === 'slow'));
  }
  await h.close();
});

test('explosions chain once, damage tough neighbors, and count every point before clearing', async () => {
  const h = harness(), a = h.load('utils/breakout.js'), g = a.createBreakout(1);
  g.status = 'playing';
  g.bricks = [
    {id:0,x:100,y:100,w:40,h:18,hp:1,maxHp:1,type:'blast'},
    {id:1,x:146,y:100,w:40,h:18,hp:1,maxHp:1,type:'blast'},
    {id:2,x:192,y:100,w:40,h:18,hp:1,maxHp:1},
    {id:3,x:100,y:125,w:40,h:18,hp:2,maxHp:2},
  ];
  g.ball = {x:120,y:80,vx:0,vy:300,r:6.5};
  const hits = a.step(g, .05);
  assert.deepEqual(plain(g.bricks.map(b => b.hp)), [0,0,0,0]);
  assert.equal(g.score, 45); assert.equal(g.status, 'cleared');
  assert.equal(hits.filter(hit => hit.kind === 'blast').length, 2);
  a.step(g, .05); assert.equal(g.score,45);
  await h.close();
});

test('breaking a marked brick drops a capsule without activating it', async () => {
  const h = harness(), a = h.load('utils/breakout.js'), g = a.createBreakout(1);
  g.status = 'playing'; g.bricks = [
    {id:0,x:100,y:100,w:40,h:18,hp:1,maxHp:1,drop:'wide'},
    {id:1,x:240,y:100,w:40,h:18,hp:1,maxHp:1},
  ];
  g.ball = {x:120,y:80,vx:0,vy:300,r:6.5};
  a.step(g,.05);
  assert.equal(g.pickups.length,1); assert.equal(g.pickups[0].type,'wide');
  assert.equal(g.effects.wide,0); assert.equal(g.paddle.w,108);
  await h.close();
});

test('capsules activate only on paddle contact and missed capsules leave the field', async () => {
  const h = harness(), a = h.load('utils/breakout.js'), g = a.createBreakout(1);
  a.launch(g); g.ball = {x:180,y:300,vx:100,vy:100,r:6.5};
  g.pickups = [{type:'wide',x:180,y:g.paddle.y-10}, {type:'slow',x:10,y:g.height+20}];
  a.step(g,.05);
  assert.ok(g.paddle.w>108); assert.ok(g.effects.wide>11);
  assert.equal(g.effects.slow,0); assert.equal(g.pickups.length,0);
  a.movePaddle(g,360); assert.equal(g.paddle.x,360-g.paddle.w/2);
  await h.close();
});

test('slow ball takes effect immediately, pauses its timer, expires without changing direction, and refreshes', async () => {
  const h = harness(), a = h.load('utils/breakout.js'), g = a.createBreakout(1);
  a.launch(g); const base = a.ballSpeed(g);
  g.ball = {x:180,y:300,vx:base*.6,vy:base*.8,r:6.5};
  g.pickups = [{type:'slow',x:180,y:g.paddle.y-10}]; a.step(g,.05);
  assert.ok(Math.abs(Math.hypot(g.ball.vx,g.ball.vy)-base*.72)<.001);
  assert.ok(g.effects.slow>9);
  g.status='paused'; const saved=plain(g); a.step(g,20); assert.deepEqual(plain(g),saved);
  g.status='playing'; g.effects.slow=.01; a.step(g,.02);
  assert.equal(g.effects.slow,0); assert.ok(Math.abs(Math.hypot(g.ball.vx,g.ball.vy)-base)<.001);
  assert.ok(g.ball.vx>0 && g.ball.vy>0);
  g.pickups=[{type:'slow',x:180,y:g.paddle.y-10}]; a.step(g,.05); g.effects.slow=2;
  g.pickups=[{type:'slow',x:180,y:g.paddle.y-10}]; a.step(g,.05);
  assert.ok(g.effects.slow>9); assert.ok(Math.abs(Math.hypot(g.ball.vx,g.ball.vy)-base*.72)<.001);
  await h.close();
});

test('wide effect expires safely at a wall and loss clears every effect and drop', async () => {
  const h = harness(), a = h.load('utils/breakout.js'), g = a.createBreakout(1);
  a.launch(g); g.ball={x:180,y:300,vx:0,vy:100,r:6.5};
  g.pickups=[{type:'wide',x:180,y:g.paddle.y-10}]; a.step(g,.05);
  a.movePaddle(g,0); g.effects.wide=.01; a.step(g,.02);
  assert.equal(g.paddle.w,108); assert.ok(g.paddle.x>=54 && g.paddle.x<=306);
  g.pickups=[{type:'slow',x:54,y:g.paddle.y-10}]; a.step(g,.05);
  g.pickups=[{type:'wide',x:100,y:200}]; g.ball.y=g.height+12; a.step(g,.01);
  assert.equal(g.effects.slow,0); assert.equal(g.pickups.length,0); assert.equal(g.status,'ready');
  const fresh=a.createBreakout(2);
  assert.equal(fresh.effects.wide,0); assert.equal(fresh.paddle.w,108); assert.equal(fresh.pickups.length,0);
  await h.close();
});

test('active effects and falling drops survive save and resize; old saves migrate and corrupt effects reject', async () => {
  const h = harness(), a = h.load('utils/breakout.js'), g = a.createBreakout(1);
  a.launch(g); g.ball={x:180,y:300,vx:100,vy:100,r:6.5};
  g.pickups=[{type:'wide',x:180,y:g.paddle.y-10}]; a.step(g,.05);
  g.pickups=[{type:'slow',x:120,y:200}];
  const saved=a.snapshot(g), restored=a.restoreBreakout(saved);
  assert.ok(restored); assert.equal(restored.status,'paused');
  assert.deepEqual(plain(restored.effects),plain(g.effects)); assert.deepEqual(plain(restored.pickups),plain(g.pickups));
  a.resizeField(restored,300); assert.equal(restored.pickups[0].y,100); assert.equal(restored.effects.wide,g.effects.wide);
  const old=a.snapshot(a.createBreakout(2)); old.version=1; old.level=7; delete old.effects; delete old.pickups;
  old.bricks.forEach(b=>{delete b.type;delete b.drop;});
  const migrated=a.restoreBreakout(old); assert.ok(migrated); assert.equal(migrated.version,2); assert.equal('level' in migrated,false); assert.deepEqual(plain(migrated.effects),{wide:0,slow:0});
  for(const bad of [{...saved,paddle:{...saved.paddle,w:NaN}},{...saved,effects:{wide:NaN,slow:0}},{...saved,effects:{wide:500,slow:0}},
    {...saved,pickups:[{type:'evil',x:100,y:100}]},{...saved,bricks:saved.bricks.map((b,i)=>i?b:{...b,type:'evil'})}]) assert.equal(a.restoreBreakout(bad),null);
  await h.close();
});


test('backgrounding freezes active HUD effects and persists their remaining play time', async () => {
  const h=harness(), {state:s}=h.component('pages/breakout/index.vue');
  s.startNew('easy',5); s.primaryAction();
  const g=s.game.value;
  g.ball={x:180,y:300,vx:100,vy:100,r:6.5};
  g.pickups=[{type:'wide',x:180,y:g.paddle.y-10}];
  await h.advance(40);
  assert.equal(s.hud.value.wide,12); assert.ok(g.paddle.w>108);
  await h.lifecycle('hide'); const time=g.effects.wide;
  await h.advance(20000); assert.equal(g.effects.wide,time);
  const stored=h.read('breakout'); await h.close();
  const reopened=harness({breakout:stored}), {state:r}=reopened.component('pages/breakout/index.vue');
  assert.equal(r.game.value.status,'paused'); assert.equal(r.game.value.effects.wide,time);
  assert.equal(r.hud.value.wide,12);
  r.primaryAction(); await reopened.advance(40);
  assert.ok(r.game.value.effects.wide<time); await reopened.close();
});

test('resizing discards an already missed capsule without invalidating the save', async () => {
  const h=harness(), a=h.load('utils/breakout.js'), g=a.createBreakout(1,'easy',300);
  a.launch(g); g.pickups=[{type:'slow',x:100,y:307}]; a.resizeField(g,800);
  assert.equal(g.pickups.length,0); assert.ok(a.restoreBreakout(a.snapshot(g)));
  await h.close();
});

test('resizing during a missed ball grace period keeps the save valid and still costs a life', async () => {
  const h = harness(), a = h.load('utils/breakout.js'), g = a.createBreakout(1, 'easy', 300);
  a.launch(g); g.ball = { x: 10, y: 306, vx: 0, vy: 100, r: 6.5 };
  assert.ok(a.restoreBreakout(a.snapshot(g)));
  a.resizeField(g, 800);
  assert.equal(g.status, 'paused'); assert.equal(g.lives, 3);
  const restored = a.restoreBreakout(a.snapshot(g));
  assert.ok(restored); assert.equal(restored.lives, 3);
  restored.status = 'playing'; a.step(restored, .05);
  assert.equal(restored.lives, 2); assert.equal(restored.status, 'ready');
  await h.close();
});


test('canvas uses symbols for every special brick and pickup rather than written labels', async () => {
  const h=harness(), a=h.load('utils/breakout.js'), renderer=h.load('utils/breakout-renderer.js');
  const g=a.createBreakout(1); g.pickups=[{type:'wide',x:100,y:180},{type:'slow',x:200,y:180}];
  const labels=[]; const ctx=new Proxy({}, {get:(target,key)=>key==='fillText'?(text)=>labels.push(text):(target[key]||(()=>{})),set:(target,key,value)=>{target[key]=value;return true;}});
  renderer.drawBreakout(ctx,g);
  assert.ok(labels.every(text=>!/[\p{Script=Han}A-Za-z]/u.test(text)),labels.join(','));
  await h.close();
});


test('denser random boards remain restorable after play and resize at every phone height', async () => {
  const h=harness(), a=h.load('utils/breakout.js');
  for (const seed of [0,1,19,22,999,4294967295]) for (const height of [300,340,420,480,600,800]) {
    const g=a.createBreakout(seed,'normal',height);
    assert.ok(g.bricks.length>=28 && g.bricks.length<=80);
    assert.ok(g.bricks.every(b=>b.y+b.h<height*.38));
    assert.ok(a.restoreBreakout(a.snapshot(g)));
    a.launch(g); g.bricks[0].hp=0; a.step(g,.03);
    a.resizeField(g,height===300?800:300);
    const restored=a.restoreBreakout(a.snapshot(g));
    assert.ok(restored,`${seed}/${height}`);
    assert.equal(restored.bricks[0].hp,0);
  }
  await h.close();
});
