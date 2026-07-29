"use strict";

const canvas = document.querySelector("#game-canvas");
const context = canvas?.getContext("2d");
const startButton = document.querySelector("#start-button");
const pauseButton = document.querySelector("#pause-button");
const restartButton = document.querySelector("#restart-button");
const scoreElement = document.querySelector("#score");
const bestScoreElement = document.querySelector("#best-score");
const statusElement = document.querySelector("#game-status");
const overlay = document.querySelector("#game-overlay");
const overlayTitle = document.querySelector("#overlay-title");
const overlayMessage = document.querySelector("#overlay-message");

if (canvas && context) {
  const columns = 24;
  const rows = 18;
  const cell = canvas.width / columns;
  const tickMs = 140;
  const enemyCount = 5;
  const enemyLifetime = 5000;
  const explosionLifetime = 2000;
  const enemyMoveMs = 380;
  let snake;
  let direction;
  let queuedDirection;
  let food;
  let enemies;
  let score = 0;
  let bestScore = Number(localStorage.getItem("worm-best-score") || 0);
  let timerId = null;
  let gameState = "ready";
  let lastTick = 0;

  bestScoreElement.textContent = String(bestScore);

  const samePoint = (a, b) => a.x === b.x && a.y === b.y;
  const randomPoint = () => ({ x: Math.floor(Math.random() * columns), y: Math.floor(Math.random() * rows) });
  const occupied = (point) => snake.some((part) => samePoint(part, point)) || enemies.some((enemy) => samePoint(enemy.position, point));
  const freePoint = () => { let point; do { point = randomPoint(); } while (occupied(point)); return point; };

  function resetEnemies(now) {
    enemies = [];
    for (let index = 0; index < enemyCount; index += 1) {
      enemies.push({ position: freePoint(), bornAt: now, lastMoveAt: now, state: "moving", explodeAt: 0 });
    }
  }

  function resetGame() {
    snake = [{ x: 12, y: 9 }, { x: 11, y: 9 }, { x: 10, y: 9 }];
    enemies = [];
    direction = { x: 1, y: 0 };
    queuedDirection = direction;
    score = 0;
    food = freePoint();
    resetEnemies(performance.now());
    scoreElement.textContent = "0";
    statusElement.textContent = "READY";
    overlayTitle.textContent = "Ready?";
    overlayMessage.textContent = "Start the game when you are ready.";
    overlay.classList.remove("hidden");
  }

  function drawCell(point, color, radius = 0.22) {
    const x = point.x * cell;
    const y = point.y * cell;
    const inset = cell * 0.12;
    const size = cell - inset * 2;
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(x + inset, y + inset, size, size, cell * radius);
    context.fill();
  }

  function draw(now = performance.now()) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "rgba(255,255,255,.035)";
    context.lineWidth = 1;
    for (let x = 1; x < columns; x += 1) { context.beginPath(); context.moveTo(x * cell, 0); context.lineTo(x * cell, canvas.height); context.stroke(); }
    for (let y = 1; y < rows; y += 1) { context.beginPath(); context.moveTo(0, y * cell); context.lineTo(canvas.width, y * cell); context.stroke(); }
    drawCell(food, "#2997ff", 0.5);
    enemies.forEach((enemy) => {
      const age = now - enemy.bornAt;
      const color = enemy.state === "exploding" ? (Math.floor(now / 120) % 2 ? "#ff6b35" : "#ffb347") : "#6d3cff";
      drawCell(enemy.position, color, enemy.state === "exploding" ? 0.5 : 0.3);
      if (enemy.state === "exploding") { context.strokeStyle = "rgba(255,107,53,.35)"; context.beginPath(); context.arc((enemy.position.x + .5) * cell, (enemy.position.y + .5) * cell, cell * (2.2 + Math.min(age / 900, 1)), 0, Math.PI * 2); context.stroke(); }
    });
    snake.forEach((part, index) => drawCell(part, index === 0 ? "#f5f5f7" : "#a1a1a6", 0.3));
  }

  function setDirection(next) {
    if (next.x + direction.x === 0 && next.y + direction.y === 0) return;
    queuedDirection = next;
  }

  function moveEnemies(now) {
    enemies.forEach((enemy) => {
      if (enemy.state === "moving" && now - enemy.lastMoveAt >= enemyMoveMs) {
        const options = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
        const choice = options[Math.floor(Math.random() * options.length)];
        const next = { x: Math.max(0, Math.min(columns - 1, enemy.position.x + choice.x)), y: Math.max(0, Math.min(rows - 1, enemy.position.y + choice.y)) };
        enemy.position = next;
        enemy.lastMoveAt = now;
      }
      if (enemy.state === "moving" && now - enemy.bornAt >= enemyLifetime) { enemy.state = "exploding"; enemy.explodeAt = now; }
      else if (enemy.state === "exploding" && now - enemy.explodeAt >= explosionLifetime) { enemy.position = freePoint(); enemy.bornAt = now; enemy.lastMoveAt = now; enemy.state = "moving"; enemy.explodeAt = 0; }
    });
  }

  function isExplosionHit(head) { return enemies.some((enemy) => enemy.state === "exploding" && Math.hypot(head.x - enemy.position.x, head.y - enemy.position.y) <= 2.2); }

  function endGame(message = "Game over") {
    gameState = "over";
    clearInterval(timerId); timerId = null;
    pauseButton.disabled = true;
    statusElement.textContent = "GAME OVER";
    overlayTitle.textContent = message;
    overlayMessage.textContent = `Score ${score} · Press Restart to try again.`;
    overlay.classList.remove("hidden");
    if (score > bestScore) { bestScore = score; localStorage.setItem("worm-best-score", String(bestScore)); bestScoreElement.textContent = String(bestScore); }
  }

  function tick() {
    const now = performance.now();
    direction = queuedDirection;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    if (head.x < 0 || head.x >= columns || head.y < 0 || head.y >= rows || snake.some((part) => samePoint(part, head)) || isExplosionHit(head)) { draw(now); endGame(isExplosionHit(head) ? "Boom!" : "Game over"); return; }
    snake.unshift(head);
    if (samePoint(head, food)) { score += 10; scoreElement.textContent = String(score); food = freePoint(); } else snake.pop();
    moveEnemies(now);
    if (isExplosionHit(head)) { draw(now); endGame("Boom!"); return; }
    draw(now);
  }

  function startGame() { if (timerId) return; if (gameState === "ready" || gameState === "over") resetGame(); gameState = "playing"; statusElement.textContent = "PLAYING"; overlay.classList.add("hidden"); pauseButton.disabled = false; timerId = setInterval(tick, tickMs); }
  function togglePause() { if (gameState === "playing") { clearInterval(timerId); timerId = null; gameState = "paused"; statusElement.textContent = "PAUSED"; overlayTitle.textContent = "Paused"; overlayMessage.textContent = "Press Pause again to continue."; overlay.classList.remove("hidden"); } else if (gameState === "paused") { gameState = "playing"; statusElement.textContent = "PLAYING"; overlay.classList.add("hidden"); timerId = setInterval(tick, tickMs); } }
  function restartGame() { clearInterval(timerId); timerId = null; gameState = "ready"; resetGame(); }

  document.addEventListener("keydown", (event) => { const keys = { ArrowUp:{ x:0,y:-1 }, w:{ x:0,y:-1 }, ArrowDown:{ x:0,y:1 }, s:{ x:0,y:1 }, ArrowLeft:{ x:-1,y:0 }, a:{ x:-1,y:0 }, ArrowRight:{ x:1,y:0 }, d:{ x:1,y:0 } }; if (keys[event.key]) { event.preventDefault(); setDirection(keys[event.key]); if (gameState === "ready") startGame(); } if (event.key.toLowerCase() === "p") togglePause(); });
  document.querySelectorAll("[data-direction]").forEach((button) => button.addEventListener("click", () => { const dirs = { up:{ x:0,y:-1 }, down:{ x:0,y:1 }, left:{ x:-1,y:0 }, right:{ x:1,y:0 } }; setDirection(dirs[button.dataset.direction]); if (gameState === "ready") startGame(); }));
  startButton.addEventListener("click", startGame); pauseButton.addEventListener("click", togglePause); restartButton.addEventListener("click", restartGame);
  resetGame(); draw();
}
