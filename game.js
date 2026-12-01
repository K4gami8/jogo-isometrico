(() => {
  "use strict";
  const { MAP_SIZE, createPlayer, screenToWorld, destination, moveTo } = IsoMovement;
  const canvas = document.getElementById("game");
  const context = canvas.getContext("2d");
  const coordinates = document.getElementById("coordinates");
  let player = createPlayer();
  let target = null;
  let width = 0, height = 0, tileWidth = 0, tileHeight = 0;
  let previousTime = null;

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    tileWidth = Math.min((width - 40) / MAP_SIZE, (height - 110) * 2 / MAP_SIZE, 76);
    tileHeight = tileWidth / 2;
  }

  function project(x, y) {
    return { x: width / 2 + (x - y) * tileWidth / 2, y: height / 2 + 16 + (x + y - MAP_SIZE) * tileHeight / 2 };
  }

  function polygon(points, fill, stroke) {
    context.beginPath();
    points.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
    context.closePath();
    if (fill) { context.fillStyle = fill; context.fill(); }
    if (stroke) { context.strokeStyle = stroke; context.stroke(); }
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    const a = project(0, 0), b = project(MAP_SIZE, 0), c = project(MAP_SIZE, MAP_SIZE), d = project(0, MAP_SIZE);
    const lower = p => ({ x: p.x, y: p.y + 10 });
    polygon([b, c, lower(c), lower(b)], "#263b31");
    polygon([d, c, lower(c), lower(d)], "#203129");
    for (let x = 0; x < MAP_SIZE; x++) {
      for (let y = 0; y < MAP_SIZE; y++) {
        polygon([project(x, y), project(x + 1, y), project(x + 1, y + 1), project(x, y + 1)], (x + y) % 2 ? "#34493b" : "#384e3e", "#425a48");
      }
    }
    context.lineWidth = 1.5;
    polygon([a, b, c, d], null, "#839b74");
    context.lineWidth = 1;

    const position = project(player.x, player.y);
    if (target) {
      const goal = project(target.x, target.y);
      context.strokeStyle = "#e9c78680";
      context.setLineDash([3, 5]);
      context.beginPath(); context.moveTo(position.x, position.y); context.lineTo(goal.x, goal.y); context.stroke();
      context.setLineDash([]);
      context.beginPath(); context.ellipse(goal.x, goal.y, tileWidth * .15, tileHeight * .15, 0, 0, Math.PI * 2);
      context.strokeStyle = "#f5d79f"; context.stroke();
    }
    const scale = Math.min(1.25, tileWidth / 56);
    const bodyWidth = 18 * scale, bodyHeight = 36 * scale;
    context.fillStyle = "#0d191967";
    context.beginPath();
    context.ellipse(position.x, position.y + 1, bodyWidth * .85, bodyWidth * .35, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#e9c786";
    context.fillRect(position.x - bodyWidth / 2, position.y - bodyHeight, bodyWidth, bodyHeight);
    context.strokeStyle = "#fff1c2";
    context.strokeRect(position.x - bodyWidth / 2 + .5, position.y - bodyHeight + .5, bodyWidth - 1, bodyHeight - 1);
    coordinates.textContent = `X ${player.x.toFixed(1)} / Y ${player.y.toFixed(1)}`;
  }

  function frame(time) {
    const seconds = previousTime === null ? 0 : (time - previousTime) / 1000;
    previousTime = time;
    if (moveTo(player, target, seconds)) target = null;
    draw();
    requestAnimationFrame(frame);
  }

  window.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === "r" || key === "escape") event.preventDefault();
    if (key === "r") { player = createPlayer(); target = null; }
    if (key === "escape") target = null;
  });
  document.addEventListener("visibilitychange", () => { previousTime = null; });
  canvas.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    canvas.focus();
    const bounds = canvas.getBoundingClientRect();
    const nextTarget = destination(screenToWorld(event.clientX - bounds.left, event.clientY - bounds.top, width, height, tileWidth));
    if (nextTarget) target = nextTarget;
  });
  new ResizeObserver(resize).observe(canvas);
  resize();
  requestAnimationFrame(frame);
  if ("serviceWorker" in navigator && window.isSecureContext && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").catch(error => console.warn("Modo offline indisponível:", error));
  }
})();
