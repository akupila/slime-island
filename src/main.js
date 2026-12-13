// This is where the game starts!
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let t = 0;

function loop() {
  t += 1;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Your game goes here!', canvas.width / 2, canvas.height / 2 + Math.sin(t / 20) * 20);

  requestAnimationFrame(loop);
}

loop();
