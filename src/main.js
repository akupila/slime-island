// This is where the game starts!
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let t = 0;

function loop() {
  t += 1;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#06d6a0';
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Ready to make a game? 🎮', canvas.width / 2, canvas.height / 2 + Math.sin(t / 20) * 20);

  // A bouncing ball
  const x = 400 + Math.cos(t / 30) * 300;
  const y = 500 - Math.abs(Math.sin(t / 15)) * 150;
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  ctx.arc(x, y, 25, 0, Math.PI * 2);
  ctx.fill();

  requestAnimationFrame(loop);
}

loop();
