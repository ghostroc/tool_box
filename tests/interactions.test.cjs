const { test } = require('node:test');
const assert = require('node:assert/strict');
const { harness } = require('./harness.cjs');
const touch = (id, x = 100, y = 200) => ({ identifier: id, clientX: x, clientY: y, pageX: x, pageY: y, x, y });
const event = (...touches) => ({ touches });

test('players wait three seconds after the last participant and freeze the result', async () => {
  const h = harness();
  const { state: s } = h.component('components/PlayerTouchZone.vue', { mode: 'sort' });
  await h.lifecycle('mounted');
  s.onTouchStart(event(touch(1)));
  await h.advance(2000);
  assert.equal(s.touches.value[0].state, 'active');
  s.onTouchStart(event(touch(1), touch(2, 200)));
  await h.advance(2999);
  assert.equal(s.touches.value[0].state, 'active');
  await h.advance(1);
  assert.deepEqual(Array.from(s.touches.value, t => t.order).sort(), [1, 2]);
  const result = JSON.stringify(s.touches.value);
  s.onTouchMove(event(touch(1, 300), touch(2)));
  s.onTouchEnd(event(touch(2)));
  s.onTouchStart(event(touch(3)));
  await h.advance(4000);
  assert.equal(JSON.stringify(s.touches.value), result);
  s.resetAll();
  assert.equal(s.touches.value.length, 0);
  await h.close();
});

test('touch coordinates are relative to the playing area and cancelled touches cannot win', async () => {
  const h = harness();
  const { state: s } = h.component('components/PlayerTouchZone.vue', { mode: 'draw' });
  await h.lifecycle('mounted');
  s.onTouchStart(event(touch(1)));
  assert.equal(s.touches.value[0].x, 62);
  assert.equal(s.touches.value[0].y, 82);
  s.onTouchCancel(event());
  await h.advance(4000);
  assert.equal(s.touches.value.length, 0);
  await h.close();
});

test('grouping waits for two players and splits an odd group with a difference of one', async () => {
  const h = harness();
  const { state: s } = h.component('components/PlayerTouchZone.vue', { mode: 'group' });
  await h.lifecycle('mounted');
  s.onTouchStart(event(touch(1)));
  await h.advance(4000);
  assert.equal(s.touches.value[0].state, 'active');
  s.onTouchStart(event(touch(1), touch(2), touch(3), touch(4), touch(5)));
  await h.advance(3000);
  assert.equal(s.touches.value.filter(t => t.color === '#e74c3c').length, 2);
  assert.equal(s.touches.value.filter(t => t.color === '#3498db').length, 3);
  await h.close();
});

test('drawing keeps exactly one winner and unmounting cancels an unfinished round', async () => {
  const h = harness();
  const { state: s } = h.component('components/PlayerTouchZone.vue', { mode: 'draw' });
  await h.lifecycle('mounted');
  s.onTouchStart(event(touch(1), touch(2), touch(3)));
  await h.advance(3000);
  assert.equal(s.touches.value.filter(t => t.state === 'revealed').length, 1);
  s.resetAll();
  s.onTouchStart(event(touch(1)));
  await h.close();
  assert.equal(h.timers.size, 0);
});

test('wheel publishes the selected result only after stopping, keeping five persistent snapshots', async () => {
  const h = harness({ wheel_current: { options: [{ text: 'A', color: '#ff0000' }, { text: 'B', color: '#0000ff' }] } });
  const { state: s } = h.component('pages/wheel/index.vue');
  await h.lifecycle('mounted');
  await h.lifecycle('show');
  for (let i = 0; i < 6; i++) {
    s.spin();
    await h.advance(0);
    assert.equal(s.result.value, '');
    await h.advance(3999);
    assert.equal(h.read('wheel_history')?.length || 0, Math.min(i, 5));
    await h.advance(1);
    const pointer = (360 - s.wheelRotation.value % 360) % 360;
    assert.equal(s.result.value, pointer < 180 ? 'A' : 'B');
  }
  const history = h.read('wheel_history');
  assert.equal(history.length, 5);
  assert.equal(history[0].result, s.result.value);
  s.currentOptions.value[0].text = 'Changed';
  assert.equal(history[0].options[0].text, 'A');
  await h.close();
});

test('leaving during a spin cancels pending results and sound timers', async () => {
  const h = harness();
  const { state: s } = h.component('pages/wheel/index.vue');
  await h.lifecycle('show');
  s.spin();
  await h.advance(1000);
  await h.lifecycle('hide');
  assert.equal(s.spinning.value, false);
  assert.equal(h.timers.size, 0);
  await h.advance(5000);
  assert.equal(s.spinning.value, false);
  assert.equal(h.read('wheel_history')?.length || 0, 0);
  assert.equal(h.timers.size, 0);
  await h.close();
});

test('dice roll by swipe and device shake, stop while hidden, and resume on return', async () => {
  const h = harness();
  const { state: s } = h.component('pages/dice/index.vue');
  await h.lifecycle('mounted');
  await h.lifecycle('show');
  s.onTouchStart(event(touch(1, 50, 100)));
  s.onTouchEnd({ changedTouches: [touch(1, 150, 100)] });
  assert.equal(s.rolling.value, true);
  await h.advance(900);
  assert.ok(s.lastResult.value >= 1 && s.lastResult.value <= 6);
  for (const fn of h.listeners) fn({ x: 0, y: 0, z: 1 });
  assert.equal(s.rolling.value, false);
  for (const fn of h.listeners) fn({ x: 2, y: 0, z: 1 });
  assert.equal(s.rolling.value, true);
  await h.lifecycle('hide');
  assert.equal(h.listeners.size, 0);
  assert.equal(s.rolling.value, false);
  await h.lifecycle('show');
  assert.equal(h.listeners.size, 1);
  await h.close();
  assert.equal(h.listeners.size, 0);
});

test('wheel ticks slow down and stop completely when cancelled', async () => {
  const h = harness();
  const sound = h.load('utils/sound.js');
  sound.playWheelTick(4000);
  await h.advance(3500);
  const plays = h.audio[0].plays;
  assert.ok(plays.length > 5);
  assert.ok(plays[plays.length - 1] - plays[plays.length - 2] > plays[1] - plays[0]);
  sound.stopWheelTick();
  const count = plays.length;
  await h.advance(5000);
  assert.equal(plays.length, count);
  assert.equal(h.timers.size, 0);
  await h.close();
});

test('dice display follows the final result and releases its rolling timer on removal', async () => {
  const h = harness();
  const { state: s, props } = h.component('components/DiceCube.vue', { result: 4 });
  assert.equal(s.displayFace.value, 4);
  props.rolling = true;
  await h.advance(0);
  assert.equal(h.timers.size, 1);
  props.result = 6;
  props.rolling = false;
  await h.advance(0);
  assert.equal(s.displayFace.value, 6);
  assert.equal(h.timers.size, 0);
  props.rolling = true;
  await h.advance(0);
  await h.close();
  assert.equal(h.timers.size, 0);
});

test('audio device failure does not prevent a dice result', async () => {
  const h = harness();
  h.uni.createInnerAudioContext = () => { throw new Error('audio unavailable'); };
  const { state: s } = h.component('pages/dice/index.vue');
  await h.lifecycle('show');
  s.roll();
  await h.advance(800);
  assert.equal(s.rolling.value, false);
  assert.ok(s.lastResult.value > 0);
  await h.close();
});

test('wheel initializes a high-resolution canvas inside its own component and redraws edited labels', async () => {
  const h = harness();
  const labels = [];
  const context = new Proxy({}, { get: (_, name) => name === 'fillText' ? text => labels.push(text) : () => {} });
  const canvas = { getContext: () => context };
  let scoped = false;
  h.uni.createCanvasContext = () => context;
  h.uni.createSelectorQuery = () => {
    const q = { in: instance => { scoped = Boolean(instance); return q; }, select: () => q, fields: () => q, exec: callback => callback([{ node: canvas }]) };
    return q;
  };
  const { props } = h.component('components/WheelCanvas.vue', { options: [{ text: 'Lunch', color: '#ff0000' }, { text: 'Dinner', color: '#0000ff' }] });
  await h.lifecycle('mounted');
  assert.equal(scoped, true);
  assert.equal(canvas.width, 520);
  assert.ok(labels.includes('Lunch'));
  props.options = [{ text: 'Updated', color: '#00ff00' }];
  await h.advance(0);
  await h.advance(0);
  assert.ok(labels.includes('Updated'));
  await h.close();
});


test('preset and custom material changes survive return to the tray and keep quantities', async () => {
  const h = harness({dice_library:[{id:'custom-x',faces:7,name:'D7',material:'wood',isPreset:false}],
    dice_current:{dice:[{id:'preset-d6',count:2},{id:'custom-x',count:1}]}});
  const {state:s}=h.component('pages/dice/library.vue');
  await h.lifecycle('mounted');
  s.setMaterial('preset-d6','gem');
  s.setMaterial('custom-x','metal');
  assert.equal(s.countOf('preset-d6'),2);
  assert.equal(h.read('dice_library').find(d=>d.id==='preset-d6').material,'gem');
  const {state:tray}=h.component('pages/dice/index.vue');
  await h.lifecycle('show');
  assert.deepEqual(Array.from(tray.activeDice.value,d=>d.material),['gem','gem','metal']);
  await h.close();
});

test('dice have the requested number of polygon faces and the correct regular face shapes', async () => {
  const h=harness(), {dieMesh, projectDie}=h.load('utils/dice-shape.js');
  for (const [count,sides] of [[4,3],[6,4],[8,3],[10,4],[12,5],[20,3]]) {
    const mesh=dieMesh(count);
    assert.equal(mesh.length,count);
    assert.ok(mesh.every(face=>face.length===sides));
    const edges=new Map();
    for(const face of mesh) for(let i=0;i<face.length;i++){
      const edge=[face[i].join(','),face[(i+1)%face.length].join(',')].sort().join('|');
      edges.set(edge,(edges.get(edge)||0)+1);
    }
    assert.ok([...edges.values()].every(n=>n===2));
  }
  for(let n=2;n<=100;n++) {
    assert.equal(dieMesh(n).length,n);
    const projected=projectDie(n);
    assert.ok(projected.length>0, 'missing visible faces for D'+n);
    assert.ok(projected.every(face=>face.points.length>=3 && face.points.flat().every(Number.isFinite)));
  }
  await h.close();
});


test('two touches at the bottom corners remain fully visible and track movement', async () => {
  const h=harness(), {state:s}=h.component('components/PlayerTouchZone.vue',{mode:'group'});
  await h.lifecycle('mounted');
  s.onTouchStart(event(touch(1,21,599),touch(2,369,597)));
  assert.deepEqual(Array.from(s.touches.value,t=>[t.x,t.y]),[[0,460],[310,460]]);
  s.onTouchMove(event(touch(1,30,560),touch(2,300,543)));
  assert.deepEqual(Array.from(s.touches.value,t=>t.y),[442,425]);
  await h.close();
});

test('native dice redraw a numeric D6 result and material on the same canvas', async () => {
  const h = harness();
  const numbers = [], colors = [];
  const ctx = new Proxy({}, {
    get(_, key) {
      if (key === 'fillText') return value => numbers.push(value);
      if (key === 'createLinearGradient') return () => ({ addColorStop: (_,color) => colors.push(color) });
      return () => {};
    },
  });
  h.uni.createSelectorQuery = () => {
    const q = { in: () => q, select: () => q, fields: () => q, exec: callback => callback([]) };
    return q;
  };
  h.uni.createCanvasContext = () => ctx;
  const {props} = h.component('components/DiceCube.vue', {canvasId:'die-0',result:6});
  await h.lifecycle('mounted');
  assert.equal(numbers.at(-1),'6');
  props.material = h.load('utils/dice-presets.js').MATERIALS.find(m=>m.id==='gem');
  props.result = 3;
  await h.advance(0);
  assert.equal(numbers.at(-1),'3');
  assert.ok(colors.includes(props.material.color1));
  await h.close();
});

test('each rolled number is engraved on the forward face, with fixed neighbours throughout the roll', async () => {
  const h = harness();
  const { projectDie } = h.load('utils/dice-shape.js');
  for (const count of [2,3,4,6,8,10,11,12,19,20,37,100]) {
    for (let result = 1; result <= count; result++) {
      const faces = projectDie(count, result);
      const front = faces.at(-1);
      assert.equal(front.value, result);
      assert.ok(front.facing > .7);
      assert.equal(new Set(faces.map(f => f.value)).size, faces.length);
      for (const face of faces) {
        const [a,b,c,d,x,y] = face.transform;
        assert.ok(a*d - b*c > 0);
        assert.ok(face.points.every(([px,py], i) => {
          const [qx,qy] = face.points[(i+1)%face.points.length];
          return (qx-px)*(y-py) - (qy-py)*(x-px) > -1e-6;
        }));
      }
    }
  }
  for (const n of [6,8,10,12,20]) {
    const faces = projectDie(n, 1);
    assert.ok(faces.length > 1);
    assert.ok(faces.every(f => f.value !== n));
    const start = projectDie(n, 3, 0, 1);
    const end = projectDie(n, 3, 1, 1);
    assert.equal(start.at(-1).value, 1);
    assert.equal(end.at(-1).value, 3);
    for (const prior of [1, n]) {
      const almost = projectDie(n, 1, .999999, prior);
      assert.equal(almost.at(-1).value, 1);
      assert.ok(almost.at(-1).points.flat().every((p,i) => Math.abs(p - faces.at(-1).points.flat()[i]) < .01));
    }
    assert.notDeepEqual(projectDie(n, 3, .4, 1)[0].points, start[0].points);
  }
  await h.close();
});
