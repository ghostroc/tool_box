import { WIDTH } from './breakout.js';

// 一帧只在 Canvas 上绘制，避免把球的位置逐帧传过小程序视图桥。
export function drawBreakout(ctx, game, particles = []) {
  ctx.clearRect(0, 0, WIDTH, game.height);
  ctx.fillStyle = '#161714'; ctx.fillRect(0, 0, WIDTH, game.height);
  ctx.fillStyle = '#24261f';
  for (let x = 18; x < WIDTH; x += 24) for (let y = 18; y < game.height - 40; y += 24) ctx.fillRect(x, y, 1, 1);
  for (const brick of game.bricks) {
    if (!brick.hp) continue;
    ctx.fillStyle = brick.type === 'blast' ? '#c97855' : brick.drop === 'wide' ? '#72966d' : brick.drop === 'slow' ? '#638fa8' : brick.hp === 2 ? '#91a38a' : brick.maxHp === 2 ? '#6f7b68' : ['#d2aa7d', '#ba9270', '#a97c60'][brick.id % 3];
    ctx.fillRect(brick.x, brick.y, brick.w, brick.h);
    ctx.fillStyle = '#ffffff25'; ctx.fillRect(brick.x, brick.y, brick.w, 2);
    if (brick.type === 'blast' || brick.drop) {
      ctx.fillStyle = '#fff2de'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 11px sans-serif';
      ctx.fillText(brick.type === 'blast' ? '✦' : brick.drop === 'wide' ? '↔' : '◷', brick.x + brick.w / 2, brick.y + brick.h / 2);
    }
    if (brick.maxHp === 2) {
      ctx.strokeStyle = '#e9edda'; ctx.lineWidth = 1;
      ctx.beginPath();
      if (brick.drop) { ctx.moveTo(brick.x + 4, brick.y + brick.h - 3); ctx.lineTo(brick.x + 4 + (brick.w - 8) * brick.hp / 2, brick.y + brick.h - 3); }
      else if (brick.hp === 2) { ctx.moveTo(brick.x + 6, brick.y + brick.h / 2); ctx.lineTo(brick.x + brick.w - 6, brick.y + brick.h / 2); }
      else { const x = brick.x + brick.w / 2; ctx.moveTo(x + 3, brick.y); ctx.lineTo(x - 3, brick.y + brick.h / 2); ctx.lineTo(x + 2, brick.y + brick.h); }
      ctx.stroke();
    }
  }
  for (const p of particles) { ctx.globalAlpha = Math.max(0, p.life / .22); ctx.fillStyle = p.kind === 'blast' ? '#f19a64' : p.kind === 'wide' ? '#a9cda4' : p.kind === 'slow' ? '#9bc7df' : '#e0bf8e'; ctx.fillRect(p.x, p.y, 3, 3); }
  ctx.globalAlpha = 1;
  for (const drop of game.pickups) {
    ctx.fillStyle = drop.type === 'wide' ? '#72966d' : '#638fa8'; ctx.fillRect(drop.x - 11, drop.y - 8, 22, 16);
    ctx.strokeStyle = drop.type === 'wide' ? '#b2d4aa' : '#b1dbec'; ctx.lineWidth = 1; ctx.strokeRect(drop.x - 11, drop.y - 8, 22, 16);
    ctx.fillStyle = '#fff2de'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 11px sans-serif';
    ctx.fillText(drop.type === 'wide' ? '↔' : '◷', drop.x, drop.y);
  }
  const paddle = game.paddle, ball = game.ball;
  ctx.fillStyle = game.effects.wide > 0 ? '#91b88a' : '#d4a574'; ctx.fillRect(paddle.x - paddle.w / 2, paddle.y, paddle.w, paddle.h);
  ctx.fillStyle = '#f5d8b2'; ctx.fillRect(paddle.x - paddle.w / 2, paddle.y, paddle.w, 2);
  ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r + 3, 0, Math.PI * 2); ctx.fillStyle = '#f0e8d815'; ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fillStyle = game.effects.slow > 0 ? '#b1dbec' : '#fff0d7'; ctx.fill();
}
