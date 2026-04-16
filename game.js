const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const highScoreEl = document.getElementById("highScore");
const finalScoreEl = document.getElementById("finalScore");

const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");

const LANES = 3;
const LANE_WIDTH = canvas.width / LANES;
const PLAYER_WIDTH = 64;
const PLAYER_HEIGHT = 82;
const PLAYER_Y = canvas.height - 130;

const STORAGE_KEY = "three-lane-dodge-high-score";

// Central game state keeps the lane runner predictable and easy to reset.
const state = {
  running: false,
  gameOver: false,
  lane: 1,
  obstacles: [],
  score: 0,
  highScore: Number(localStorage.getItem(STORAGE_KEY)) || 0,
  speed: 280,
  spawnTimer: 0,
  survivalTime: 0,
  lastTime: 0,
  animationFrameId: null,
};

highScoreEl.textContent = String(state.highScore);

function laneCenterX(lane) {
  return lane * LANE_WIDTH + LANE_WIDTH / 2;
}

function resetGame() {
  state.running = true;
  state.gameOver = false;
  state.lane = 1;
  state.obstacles = [];
  state.score = 0;
  state.speed = 280;
  state.spawnTimer = 0;
  state.survivalTime = 0;
  state.lastTime = 0;

  scoreEl.textContent = "0";
  finalScoreEl.textContent = "0";
  startScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");
}

function endGame() {
  state.running = false;
  state.gameOver = true;

  if (state.score > state.highScore) {
    state.highScore = state.score;
    localStorage.setItem(STORAGE_KEY, String(state.highScore));
    highScoreEl.textContent = String(state.highScore);
  }

  finalScoreEl.textContent = String(state.score);
  gameOverScreen.classList.remove("hidden");
}

function spawnObstacle() {
  const lane = Math.floor(Math.random() * LANES);

  state.obstacles.push({
    lane,
    x: laneCenterX(lane) - 34,
    y: -90,
    width: 68,
    height: 68,
    passed: false,
  });
}

// Score, speed, and obstacle movement all advance from the same frame delta.
function update(delta) {
  state.survivalTime += delta;
  state.speed += delta * 5;
  state.spawnTimer -= delta;

  if (state.spawnTimer <= 0) {
    spawnObstacle();
    state.spawnTimer = Math.max(0.45, 1.05 - state.survivalTime * 0.03);
  }

  for (const obstacle of state.obstacles) {
    obstacle.y += state.speed * delta;

    if (!obstacle.passed && obstacle.y > PLAYER_Y + PLAYER_HEIGHT) {
      obstacle.passed = true;
      state.score += 1;
    }
  }

  state.obstacles = state.obstacles.filter(
    (obstacle) => obstacle.y < canvas.height + obstacle.height
  );

  const player = getPlayerRect();
  for (const obstacle of state.obstacles) {
    if (isColliding(player, obstacle)) {
      endGame();
      break;
    }
  }

  scoreEl.textContent = String(state.score);
}

// The player only ever snaps to one of three fixed lane centers.
function getPlayerRect() {
  return {
    x: laneCenterX(state.lane) - PLAYER_WIDTH / 2,
    y: PLAYER_Y,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
  };
}

function isColliding(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function drawBackground() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const skyGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  skyGradient.addColorStop(0, "#1b2347");
  skyGradient.addColorStop(0.45, "#0f1832");
  skyGradient.addColorStop(1, "#090d1d");
  ctx.fillStyle = skyGradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const glowGradient = ctx.createRadialGradient(
    canvas.width / 2,
    130,
    20,
    canvas.width / 2,
    130,
    280
  );
  glowGradient.addColorStop(0, "rgba(97, 230, 255, 0.22)");
  glowGradient.addColorStop(1, "rgba(97, 230, 255, 0)");
  ctx.fillStyle = glowGradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const trackGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  trackGradient.addColorStop(0, "#141c38");
  trackGradient.addColorStop(1, "#0b1022");
  ctx.fillStyle = trackGradient;
  roundRect(18, 18, canvas.width - 36, canvas.height - 36, 28);
  ctx.fill();

  ctx.strokeStyle = "rgba(154, 203, 255, 0.16)";
  ctx.lineWidth = 2;
  roundRect(18, 18, canvas.width - 36, canvas.height - 36, 28);
  ctx.stroke();

  for (let lane = 0; lane < LANES; lane += 1) {
    const laneGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    laneGradient.addColorStop(0, lane === 1 ? "#1d2b52" : "#151e3b");
    laneGradient.addColorStop(1, lane === 1 ? "#111935" : "#0d142b");
    ctx.fillStyle = laneGradient;
    roundRect(lane * LANE_WIDTH + 24, 24, LANE_WIDTH - 8, canvas.height - 48, 22);
    ctx.fill();
  }

  ctx.strokeStyle = "rgba(111, 232, 255, 0.18)";
  ctx.lineWidth = 2.5;
  for (let i = 1; i < LANES; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * LANE_WIDTH + 2, 34);
    ctx.lineTo(i * LANE_WIDTH + 2, canvas.height - 34);
    ctx.stroke();
  }

  for (let lane = 0; lane < LANES; lane += 1) {
    const centerX = laneCenterX(lane);
    for (let y = 80; y < canvas.height - 70; y += 92) {
      ctx.strokeStyle = "rgba(122, 245, 255, 0.09)";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(centerX, y);
      ctx.lineTo(centerX, y + 36);
      ctx.stroke();
    }
  }

  ctx.lineCap = "butt";

  ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
  ctx.fillRect(36, 40, canvas.width - 72, 16);
}

function drawPlayer() {
  const player = getPlayerRect();
  const centerX = player.x + player.width / 2;

  ctx.fillStyle = "rgba(83, 225, 255, 0.22)";
  ctx.beginPath();
  ctx.ellipse(centerX, player.y + player.height + 12, 42, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  const glow = ctx.createRadialGradient(centerX, player.y + 28, 10, centerX, player.y + 28, 60);
  glow.addColorStop(0, "rgba(84, 244, 255, 0.36)");
  glow.addColorStop(1, "rgba(84, 244, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(player.x - 18, player.y - 18, player.width + 36, player.height + 36);

  const bodyGradient = ctx.createLinearGradient(player.x, player.y, player.x, player.y + player.height);
  bodyGradient.addColorStop(0, "#83f2ff");
  bodyGradient.addColorStop(0.52, "#3bbcff");
  bodyGradient.addColorStop(1, "#4d65ff");
  ctx.fillStyle = bodyGradient;
  roundRect(player.x + 8, player.y + 6, player.width - 16, player.height - 12, 20);
  ctx.fill();

  ctx.fillStyle = "#dffcff";
  roundRect(player.x + 18, player.y + 14, player.width - 36, 22, 10);
  ctx.fill();

  ctx.fillStyle = "#1f2c72";
  roundRect(player.x + 22, player.y + 20, player.width - 44, 10, 5);
  ctx.fill();

  ctx.fillStyle = "#6cf2ff";
  roundRect(player.x + 13, player.y + 50, 12, 18, 6);
  ctx.fill();
  roundRect(player.x + player.width - 25, player.y + 50, 12, 18, 6);
  ctx.fill();

  ctx.strokeStyle = "rgba(234, 252, 255, 0.7)";
  ctx.lineWidth = 2;
  roundRect(player.x + 8, player.y + 6, player.width - 16, player.height - 12, 20);
  ctx.stroke();
}

function drawObstacles() {
  for (const obstacle of state.obstacles) {
    const glow = ctx.createRadialGradient(
      obstacle.x + obstacle.width / 2,
      obstacle.y + obstacle.height / 2,
      10,
      obstacle.x + obstacle.width / 2,
      obstacle.y + obstacle.height / 2,
      58
    );
    glow.addColorStop(0, "rgba(255, 117, 149, 0.24)");
    glow.addColorStop(1, "rgba(255, 117, 149, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(obstacle.x - 18, obstacle.y - 18, obstacle.width + 36, obstacle.height + 36);

    const obstacleGradient = ctx.createLinearGradient(
      obstacle.x,
      obstacle.y,
      obstacle.x,
      obstacle.y + obstacle.height
    );
    obstacleGradient.addColorStop(0, "#ff98a8");
    obstacleGradient.addColorStop(0.4, "#ff5e86");
    obstacleGradient.addColorStop(1, "#d62958");
    ctx.fillStyle = obstacleGradient;
    roundRect(obstacle.x + 3, obstacle.y + 3, obstacle.width - 6, obstacle.height - 6, 18);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 236, 240, 0.9)";
    roundRect(obstacle.x + 15, obstacle.y + 14, obstacle.width - 30, 12, 6);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 221, 230, 0.65)";
    ctx.lineWidth = 2;
    roundRect(obstacle.x + 3, obstacle.y + 3, obstacle.width - 6, obstacle.height - 6, 18);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 245, 248, 0.8)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(obstacle.x + 20, obstacle.y + obstacle.height - 18);
    ctx.lineTo(obstacle.x + obstacle.width - 20, obstacle.y + 18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(obstacle.x + obstacle.width - 20, obstacle.y + obstacle.height - 18);
    ctx.lineTo(obstacle.x + 20, obstacle.y + 18);
    ctx.stroke();
  }
}

function draw() {
  drawBackground();
  drawObstacles();
  drawPlayer();
}

function roundRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function gameLoop(timestamp) {
  if (!state.running) {
    state.animationFrameId = null;
    draw();
    return;
  }

  if (!state.lastTime) {
    state.lastTime = timestamp;
  }

  const delta = Math.min((timestamp - state.lastTime) / 1000, 0.032);
  state.lastTime = timestamp;

  update(delta);
  draw();
  state.animationFrameId = requestAnimationFrame(gameLoop);
}

function moveLane(direction) {
  if (!state.running) {
    return;
  }

  state.lane = Math.max(0, Math.min(LANES - 1, state.lane + direction));
}

document.addEventListener("keydown", (event) => {
  if (event.key === "ArrowUp") {
    event.preventDefault();
    moveLane(-1);
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    moveLane(1);
  }
});

startButton.addEventListener("click", () => {
  if (state.animationFrameId !== null) {
    cancelAnimationFrame(state.animationFrameId);
  }
  resetGame();
  state.animationFrameId = requestAnimationFrame(gameLoop);
});

restartButton.addEventListener("click", () => {
  if (state.animationFrameId !== null) {
    cancelAnimationFrame(state.animationFrameId);
  }
  resetGame();
  state.animationFrameId = requestAnimationFrame(gameLoop);
});

draw();
