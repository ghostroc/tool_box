export const WIDTH = 360;
export const BREAKOUT_DIFFICULTIES = [
  { key: 'easy', label: '轻松', speed: .82, paddle: 108 },
  { key: 'normal', label: '标准', speed: 1, paddle: 96 },
  { key: 'hard', label: '挑战', speed: 1.12, paddle: 86 },
];
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
function randomFor(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export function generateBoard(seed, height = 600, difficulty = 'easy') {
  const random = randomFor(seed >>> 0);
  const cols = 8 + Math.floor(random() * 3);
  const maxRows = Math.min(8, Math.floor((height * .38 - 38.01) / 20) + 1);
  const minRows = Math.min(6, maxRows);
  const rows = minRows + Math.floor(random() * (maxRows - minRows + 1));
  const pattern = Math.floor(random() * 4);
  const offset = Math.floor(random() * cols);
  const gap = 4, w = (WIDTH - 32 - gap * (cols - 1)) / cols;
  const bricks = [];
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    // 保留两整排，其余行只留少量缺口，让随机地图始终有足够砖块。
    const skip = row > 1 && (pattern === 0 ? col === Math.floor(cols / 2) :
      pattern === 1 ? (row % 2 === 0 && (col === 0 || col === cols - 1)) :
      pattern === 2 ? (row + col) % 5 === 0 : col === (row * 3 + offset) % cols);
    if (skip) continue;
    const hp = random() < ({ easy: .08, normal: .2, hard: .35 }[difficulty] ?? .08) ? 2 : 1;
    bricks.push({ id: row * cols + col, x: 16 + col * (w + gap), y: 24 + row * 20, w, h: 14, hp, maxHp: hp });
  }
  // 固定种子同时决定特殊砖与道具位置，每局都能遇到这三种玩法。
  const special = bricks.slice();
  for (let i = special.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [special[i], special[j]] = [special[j], special[i]];
  }
  for (const brick of special.slice(0, 2)) { brick.type = 'blast'; brick.hp = brick.maxHp = 1; }
  special[2].drop = 'wide'; special[3].drop = 'slow';
  return bricks;
}
function setting(g) { return BREAKOUT_DIFFICULTIES.find(l => l.key === g.difficulty); }
export function ballSpeed(g) {
  return clamp((g.height - 80) / 1.75 * setting(g).speed, 145, 380) * (g.effects?.slow > 0 ? .72 : 1);
}
function dock(g) { g.ball = { x: g.paddle.x, y: g.paddle.y - 9, vx: 0, vy: 0, r: 6.5 }; }
export function createBreakout(seed = Math.floor(Math.random() * 4294967296), difficulty = 'easy', height = 600) {
  const option = BREAKOUT_DIFFICULTIES.find(l => l.key === difficulty) || BREAKOUT_DIFFICULTIES[0];
  height = clamp(height, 300, 800);
  const game = { version: 2, seed: seed >>> 0, difficulty: option.key, height, lives: 3, score: 0,
    status: 'ready', effects: { wide: 0, slow: 0 }, pickups: [], paddle: { x: 180, y: height - 24, w: option.paddle, h: 9 },
    ball: null, bricks: generateBoard(seed >>> 0, height, option.key) };
  dock(game); return game;
}
export function movePaddle(g, x) {
  if (!Number.isFinite(x) || !['ready', 'playing'].includes(g.status)) return;
  g.paddle.x = clamp(x, g.paddle.w / 2, WIDTH - g.paddle.w / 2);
  if (g.status === 'ready') dock(g);
}
export function launch(g) {
  if (g.status !== 'ready') return;
  const speed = ballSpeed(g), direction = ((g.seed + g.lives) & 1) ? 1 : -1;
  g.ball.vx = direction * speed * .28; g.ball.vy = -Math.sqrt(speed * speed - g.ball.vx * g.ball.vx);
  g.status = 'playing';
}
function hitBrick(ball, brick) {
  const closestX = clamp(ball.x, brick.x, brick.x + brick.w), closestY = clamp(ball.y, brick.y, brick.y + brick.h);
  let nx = ball.x - closestX, ny = ball.y - closestY;
  let distance = Math.hypot(nx, ny);
  if (distance >= ball.r) return false;
  if (distance < .0001) {
    const edges = [
      { d: ball.x - brick.x, x: -1, y: 0 }, { d: brick.x + brick.w - ball.x, x: 1, y: 0 },
      { d: ball.y - brick.y, x: 0, y: -1 }, { d: brick.y + brick.h - ball.y, x: 0, y: 1 },
    ].sort((a, b) => a.d - b.d);
    nx = edges[0].x; ny = edges[0].y; distance = -edges[0].d;
  } else { nx /= distance; ny /= distance; }
  ball.x += nx * (ball.r - distance + .01); ball.y += ny * (ball.r - distance + .01);
  const toward = ball.vx * nx + ball.vy * ny;
  if (toward >= 0) return false;
  ball.vx -= 2 * toward * nx; ball.vy -= 2 * toward * ny;
  // 避免近水平轨迹反复擦墙，让球保持可接回的上下运动。
  const speed = Math.hypot(ball.vx, ball.vy);
  if (Math.abs(ball.vy) < speed * .22) {
    ball.vy = (ball.vy < 0 ? -1 : 1) * speed * .22;
    ball.vx = (ball.vx < 0 ? -1 : 1) * Math.sqrt(speed * speed - ball.vy * ball.vy);
  }
  return true;
}
function setBallSpeed(g) {
  const speed = Math.hypot(g.ball.vx, g.ball.vy);
  if (speed > 0) { const factor = ballSpeed(g) / speed; g.ball.vx *= factor; g.ball.vy *= factor; }
}
function fitPaddle(g) {
  g.paddle.w = setting(g).paddle * (g.effects.wide > 0 ? 1.4 : 1);
  g.paddle.x = clamp(g.paddle.x, g.paddle.w / 2, WIDTH - g.paddle.w / 2);
}
function resetEffects(g) {
  g.effects = { wide: 0, slow: 0 }; g.pickups = []; fitPaddle(g);
}
function advanceEffects(g, tick, hits) {
  const slow = g.effects.slow > 0, wide = g.effects.wide > 0;
  for (const key of ['wide', 'slow']) g.effects[key] = Math.max(0, g.effects[key] - tick);
  if (wide && !g.effects.wide) fitPaddle(g);
  if (slow && !g.effects.slow) setBallSpeed(g);
  g.pickups = g.pickups.filter(drop => {
    const previousY = drop.y;
    drop.y += 90 * tick;
    if (previousY - 8 <= g.paddle.y + g.paddle.h && drop.y + 8 >= g.paddle.y &&
      Math.abs(drop.x - g.paddle.x) <= g.paddle.w / 2 + 9) {
      g.effects[drop.type] = drop.type === 'wide' ? 12 : 10;
      if (drop.type === 'wide') fitPaddle(g); else setBallSpeed(g);
      hits.push({ x: drop.x, y: g.paddle.y, kind: drop.type });
      return false;
    }
    return drop.y - 8 <= g.height;
  });
}
function damageBrick(g, first, hits) {
  const queue = [first];
  while (queue.length) {
    const brick = queue.shift();
    if (brick.hp <= 0) continue;
    brick.hp--; g.score += brick.hp ? 5 : 10;
    const x = brick.x + brick.w / 2, y = brick.y + brick.h / 2;
    const blast = !brick.hp && brick.type === 'blast';
    hits.push({ x, y, kind: blast ? 'blast' : 'brick' });
    if (brick.hp) continue;
    if (brick.drop) g.pickups.push({ x, y, type: brick.drop });
    if (blast) for (const neighbor of g.bricks) {
      if (neighbor.hp > 0 && Math.abs(neighbor.x + neighbor.w / 2 - x) <= (brick.w + neighbor.w) / 2 + 7 &&
        Math.abs(neighbor.y + neighbor.h / 2 - y) <= (brick.h + neighbor.h) * .75) queue.push(neighbor);
    }
  }
  if (g.bricks.every(brick => brick.hp === 0)) { g.status = 'cleared'; g.pickups = []; }
}
export function step(g, elapsed) {
  const hits = [];
  if (g.status !== 'playing' || !Number.isFinite(elapsed) || elapsed <= 0) return hits;
  const dt = Math.min(elapsed, .05), slices = Math.ceil(dt * 240), tick = dt / slices;
  for (let i = 0; i < slices && g.status === 'playing'; i++) {
    advanceEffects(g, tick, hits);
    const b = g.ball, previousY = b.y;
    b.x += b.vx * tick; b.y += b.vy * tick;
    if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
    if (b.x > WIDTH - b.r) { b.x = WIDTH - b.r; b.vx = -Math.abs(b.vx); }
    if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); }
    const p = g.paddle;
    if (b.vy > 0 && previousY <= p.y - b.r && b.y >= p.y - b.r && Math.abs(b.x - p.x) <= p.w / 2 + b.r * .5) {
      const offset = clamp((b.x - p.x) / (p.w / 2), -1, 1), speed = ballSpeed(g);
      const angle = offset * Math.PI / 3;
      b.vx = speed * Math.sin(angle);
      if (Math.abs(b.vx) < speed * .12) b.vx = (b.vx < 0 ? -1 : 1) * speed * .12;
      b.vy = -Math.sqrt(speed * speed - b.vx * b.vx); b.y = p.y - b.r - .01;
    }
    for (const brick of g.bricks) if (brick.hp > 0 && hitBrick(b, brick)) {
      damageBrick(g, brick, hits);
      break;
    }
    if (g.status === 'playing' && b.y - b.r > g.height) {
      g.lives--; g.status = g.lives > 0 ? 'ready' : 'over'; resetEffects(g); dock(g);
    }
  }
  return hits;
}
export function resizeField(g, height) {
  const next = clamp(height, 300, 800), factor = next / g.height;
  if (Math.abs(next - g.height) < .1) return;
  if (g.status === 'playing') g.status = 'paused';
  for (const brick of g.bricks) { brick.y *= factor; brick.h *= factor; }
  for (const drop of g.pickups) drop.y *= factor;
  // 场底宽限取决于球半径，旋转时不能随场高放大；继续后仍按漏球结算。
  g.ball.y = Math.min(g.ball.y * factor, next + g.ball.r); g.ball.vx *= factor; g.ball.vy *= factor;
  g.height = next; g.paddle.y = next - 24;
  g.pickups = g.pickups.filter(drop => drop.y - 8 <= next);
  const speed = Math.hypot(g.ball.vx, g.ball.vy);
  if (speed > 0) { g.ball.vx *= ballSpeed(g) / speed; g.ball.vy *= ballSpeed(g) / speed; }
  if (g.status === 'ready') dock(g);
}
export function snapshot(g) { return JSON.parse(JSON.stringify(g)); }
export function restoreBreakout(saved) {
  if (!saved || ![1, 2].includes(saved.version) || !Number.isInteger(saved.seed) || saved.seed < 0 || saved.seed > 4294967295 ||
    !BREAKOUT_DIFFICULTIES.some(l => l.key === saved.difficulty) || !Number.isFinite(saved.height) || saved.height < 300 || saved.height > 800 ||
    !Number.isInteger(saved.lives) || saved.lives < 0 || saved.lives > 3 ||
    !Number.isInteger(saved.score) || saved.score < 0 || !['ready', 'playing', 'paused', 'cleared', 'over'].includes(saved.status)) return null;
  const effects = saved.effects === undefined ? { wide: 0, slow: 0 } : saved.effects;
  const pickups = saved.pickups === undefined ? [] : saved.pickups;
  if (!effects || !Number.isFinite(effects.wide) || effects.wide < 0 || effects.wide > 12 ||
    !Number.isFinite(effects.slow) || effects.slow < 0 || effects.slow > 10 || !Array.isArray(pickups) || pickups.length > 80 ||
    pickups.some(drop => !drop || !['wide', 'slow'].includes(drop.type) || !Number.isFinite(drop.x) || drop.x < 0 || drop.x > WIDTH ||
      !Number.isFinite(drop.y) || drop.y < 0 || drop.y > saved.height + 8)) return null;
  const b = saved.ball, p = saved.paddle;
  if (!b || !p || !['x', 'y', 'vx', 'vy', 'r'].every(k => Number.isFinite(b[k])) ||
    b.r !== 6.5 || b.x < 0 || b.x > WIDTH || b.y < 0 || b.y > saved.height + 8 || Math.hypot(b.vx, b.vy) > 381 ||
    !Number.isFinite(p.x) || !Number.isFinite(p.w) || Math.abs(p.w - setting(saved).paddle * (effects.wide > 0 ? 1.4 : 1)) > .001 || p.x < p.w / 2 || p.x > WIDTH - p.w / 2 || p.y !== saved.height - 24 || p.h !== 9) return null;
  if (!Array.isArray(saved.bricks) || !saved.bricks.length || saved.bricks.length > 80 || saved.bricks.some(brick =>
    !brick || (brick.type !== undefined && brick.type !== 'blast') || (brick.drop !== undefined && !['wide', 'slow'].includes(brick.drop)) || !['x', 'y', 'w', 'h'].every(k => Number.isFinite(brick[k])) || brick.x < 0 || brick.x + brick.w > WIDTH || brick.w <= 0 ||
    brick.y < 0 || brick.y + brick.h > saved.height * .5 || brick.h <= 0 || ![1, 2].includes(brick.maxHp) ||
    !Number.isInteger(brick.hp) || brick.hp < 0 || brick.hp > brick.maxHp)) return null;
  const g = snapshot({ ...saved, version: 2, effects, pickups });
  delete g.level;
  const remaining = g.bricks.some(brick => brick.hp > 0);
  if ((g.status === 'over') !== (g.lives === 0) || (g.status === 'cleared') !== !remaining) return null;
  if (g.status === 'playing') g.status = 'paused';
  if (g.status === 'ready') dock(g);
  return g;
}
