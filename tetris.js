(() => {
  const canvas = document.querySelector("#tetris-canvas");
  const context = canvas?.getContext("2d");
  if (!canvas || !context) return;

  const columns = 10;
  const rows = 20;
  const cell = canvas.width / columns;
  const colors = ["#2997ff", "#ffcc00", "#a855f7", "#22c55e", "#ef4444", "#f97316", "#38bdf8"];
  const shapes = [
    [[1, 1, 1, 1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1]],
    [[0, 1, 1], [1, 1, 0]], [[1, 1, 0], [0, 1, 1]],
    [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]]
  ];
  const status = document.querySelector("#tetris-status");
  const scoreElement = document.querySelector("#tetris-score");
  const bestElement = document.querySelector("#tetris-best");
  const overlay = document.querySelector("#tetris-overlay");
  const overlayTitle = document.querySelector("#tetris-overlay-title");
  const overlayMessage = document.querySelector("#tetris-overlay-message");
  const startButton = document.querySelector("#tetris-start");
  const pauseButton = document.querySelector("#tetris-pause");
  const restartButton = document.querySelector("#tetris-restart");
  const bestKey = "tetris-best-score";
  let board;
  let piece;
  let timerId = null;
  let gameState = "ready";
  let score = 0;
  let best = Number(localStorage.getItem(bestKey) || 0);
  bestElement.textContent = best;

  const makeBoard = () => Array.from({ length: rows }, () => Array(columns).fill(0));
  const makePiece = () => { const shape = shapes[Math.floor(Math.random() * shapes.length)].map((line) => [...line]); return { shape, x: Math.floor((columns - shape[0].length) / 2), y: 0, color: colors[Math.floor(Math.random() * colors.length)] }; };
  const collides = (candidate) => candidate.shape.some((line, y) => line.some((value, x) => value && (candidate.x + x < 0 || candidate.x + x >= columns || candidate.y + y >= rows || board[candidate.y + y]?.[candidate.x + x])));
  const rotate = (shape) => shape[0].map((_, x) => shape.map((line) => line[x]).reverse());
  const drawCell = (x, y, color) => { context.fillStyle = color; context.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2); };
  function draw() { context.fillStyle = "#070b1d"; context.fillRect(0, 0, canvas.width, canvas.height); board.forEach((line, y) => line.forEach((color, x) => color && drawCell(x, y, color))); if (piece) piece.shape.forEach((line, y) => line.forEach((value, x) => value && drawCell(piece.x + x, piece.y + y, piece.color))); }
  function merge() { piece.shape.forEach((line, y) => line.forEach((value, x) => { if (value) board[piece.y + y][piece.x + x] = piece.color; })); }
  function clearLines() { let cleared = 0; board = board.filter((line) => { const full = line.every(Boolean); if (full) cleared += 1; return !full; }); while (board.length < rows) board.unshift(Array(columns).fill(0)); if (cleared) { score += [0, 100, 300, 500, 800][cleared]; scoreElement.textContent = score; if (score > best) { best = score; bestElement.textContent = best; localStorage.setItem(bestKey, String(best)); } } }
  function spawn() { piece = makePiece(); if (collides(piece)) endGame(); }
  function drop() { const next = { ...piece, y: piece.y + 1 }; if (!collides(next)) { piece = next; return true; } merge(); clearLines(); spawn(); return false; }
  function tick() { if (gameState === "playing") { drop(); draw(); } }
  function reset() { clearInterval(timerId); timerId = null; board = makeBoard(); score = 0; scoreElement.textContent = "0"; gameState = "ready"; spawn(); draw(); status.textContent = "READY"; pauseButton.disabled = true; overlayTitle.textContent = "Ready?"; overlayMessage.textContent = "Start the game when you are ready."; overlay.classList.remove("hidden"); }
  function start() { if (gameState === "over") reset(); if (gameState === "ready") { gameState = "playing"; status.textContent = "PLAYING"; overlay.classList.add("hidden"); pauseButton.disabled = false; timerId = setInterval(tick, 600); } }
  function togglePause() { if (gameState === "playing") { clearInterval(timerId); timerId = null; gameState = "paused"; status.textContent = "PAUSED"; overlayTitle.textContent = "Paused"; overlayMessage.textContent = "Press Pause again to continue."; overlay.classList.remove("hidden"); } else if (gameState === "paused") { gameState = "playing"; status.textContent = "PLAYING"; overlay.classList.add("hidden"); timerId = setInterval(tick, 600); } }
  function endGame() { clearInterval(timerId); timerId = null; gameState = "over"; status.textContent = "GAME OVER"; overlayTitle.textContent = "Game over"; overlayMessage.textContent = "Press Restart to try again."; overlay.classList.remove("hidden"); }
  function move(dx) { const next = { ...piece, x: piece.x + dx }; if (gameState === "playing" && !collides(next)) { piece = next; draw(); } }
  function hardDrop() { if (gameState !== "playing") return; while (drop()) {} draw(); }
  function handle(action) { if (action === "left") move(-1); if (action === "right") move(1); if (action === "down") drop(); if (action === "rotate" && gameState === "playing") { const next = { ...piece, shape: rotate(piece.shape) }; if (!collides(next)) piece = next; draw(); } if (action === "drop") hardDrop(); }
  document.addEventListener("keydown", (event) => { const key = event.key.toLowerCase(); if (["arrowleft", "arrowright", "arrowdown", "arrowup", " "].includes(key)) event.preventDefault(); if (key === "arrowleft" || key === "a") handle("left"); else if (key === "arrowright" || key === "d") handle("right"); else if (key === "arrowdown" || key === "s") handle("down"); else if (key === "arrowup" || key === "w") handle("rotate"); else if (key === " ") handle("drop"); else if (key === "p") togglePause(); });
  document.querySelectorAll("[data-tetris-action]").forEach((button) => button.addEventListener("click", () => handle(button.dataset.tetrisAction)));
  startButton.addEventListener("click", start); pauseButton.addEventListener("click", togglePause); restartButton.addEventListener("click", reset); reset();
})();
