// The Slime Island: its shape, decorations and challenge spots.

export const WORLD = { width: 2400, height: 1800 };
const CENTER = { x: WORLD.width / 2, y: WORLD.height / 2 };

// How far the island's edge is from the middle, in a given direction.
// The sin/cos bits make the coast wobbly instead of a perfect circle.
function edgeRadius(angle) {
  return 800 + 70 * Math.sin(angle * 3) + 45 * Math.cos(angle * 5 + 1);
}

export function isOnLand(x, y) {
  const dx = x - CENTER.x;
  const dy = (y - CENTER.y) / 0.72; // squash it so the island is wider than tall
  return Math.hypot(dx, dy) < edgeRadius(Math.atan2(dy, dx));
}

// A random number generator that gives the same numbers every time,
// so the decorations don't jump around when the page reloads.
function seededRandom(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function randomLandSpot(rand) {
  while (true) {
    const x = rand() * WORLD.width;
    const y = rand() * WORLD.height;
    if (isOnLand(x, y) && isOnLand(x + 60, y) && isOnLand(x - 60, y)) return { x, y };
  }
}

// The places where you can start a challenge
export const challenges = [
  { name: 'Running Race', emoji: '🏃', color: '#ff6b6b', x: CENTER.x - 450, y: CENTER.y - 180 },
  { name: 'Rock Jumping', emoji: '🪨', color: '#a1887f', x: CENTER.x + 420, y: CENTER.y - 200 },
  { name: 'Dancing', emoji: '💃', color: '#c77dff', x: CENTER.x, y: CENTER.y + 330 },
];

const rand = seededRandom(42);
const puddles = Array.from({ length: 28 }, () => ({ ...randomLandSpot(rand), r: 25 + rand() * 45 }));
const mushrooms = Array.from({ length: 22 }, () => ({ ...randomLandSpot(rand), size: 0.7 + rand() * 0.6 }));
const bubbles = Array.from({ length: 30 }, () => ({ ...randomLandSpot(rand), phase: rand() * 10 }));

function drawIslandShape(ctx, grow) {
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const r = edgeRadius(a) + grow;
    const x = CENTER.x + Math.cos(a) * r;
    const y = CENTER.y + Math.sin(a) * r * 0.72;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function drawIsland(ctx, time) {
  // Water
  ctx.fillStyle = '#3aa6d8';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  // Little waves on the water
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  for (let y = 40; y < WORLD.height; y += 90) {
    for (let x = ((y / 90) % 2) * 80; x < WORLD.width; x += 160) {
      const bob = Math.sin(time * 2 + x * 0.01 + y) * 4;
      ctx.beginPath();
      ctx.arc(x, y + bob, 14, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  }

  // Beach / slime edge, then the slime ground
  ctx.fillStyle = '#e6f7b0';
  drawIslandShape(ctx, 30 + Math.sin(time * 1.5) * 4);
  ctx.fill();
  ctx.fillStyle = '#a8e063';
  drawIslandShape(ctx, 0);
  ctx.fill();

  // Gooey slime puddles
  for (const p of puddles) {
    ctx.fillStyle = '#7cc242';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(p.x - p.r * 0.35, p.y - p.r * 0.15, p.r * 0.25, p.r * 0.1, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bubbles popping up from the slime
  for (const b of bubbles) {
    const t = (time * 0.6 + b.phase) % 3;
    if (t > 1.2) continue;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.x, b.y - t * 10, 3 + t * 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Slime mushrooms
  for (const m of mushrooms) {
    const s = m.size;
    ctx.fillStyle = '#f5f0e1';
    ctx.fillRect(m.x - 5 * s, m.y - 14 * s, 10 * s, 16 * s);
    ctx.fillStyle = '#ff4fa3';
    ctx.beginPath();
    ctx.ellipse(m.x, m.y - 14 * s, 18 * s, 12 * s, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(m.x - 6 * s, m.y - 19 * s, 3 * s, 0, Math.PI * 2);
    ctx.arc(m.x + 7 * s, m.y - 17 * s, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Challenge spots
  for (const c of challenges) {
    const pulse = 1 + Math.sin(time * 3) * 0.05;
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 8, 62, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 60 * pulse, 28 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.font = '40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.emoji, c.x, c.y - 30);
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 4;
    ctx.strokeText(c.name, c.x, c.y + 55);
    ctx.fillText(c.name, c.x, c.y + 55);
  }
}

export function challengeAt(x, y) {
  return challenges.find((c) => Math.hypot((x - c.x) / 60, (y - c.y) / 28) < 1);
}

export const START = { x: CENTER.x, y: CENTER.y };
