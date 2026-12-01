/* Lógica em coordenadas do terreno, independente do canvas. */
(function (root) {
  "use strict";
  const MAP_SIZE = 24;
  const PLAYER_RADIUS = 0.22;
  const SPEED = 3.5; // Unidades do terreno por segundo.

  function createPlayer() { return { x: MAP_SIZE / 2, y: MAP_SIZE / 2 }; }

  function clamp(value) { return Math.max(PLAYER_RADIUS, Math.min(MAP_SIZE - PLAYER_RADIUS, value)); }
  function screenToWorld(screenX, screenY, width, height, tileWidth, camera = { x: MAP_SIZE / 2, y: MAP_SIZE / 2 }) {
    const x = (screenX - width / 2) / (tileWidth / 2);
    const y = (screenY - height / 2 - 16) / (tileWidth / 4);
    return { x: camera.x + (x + y) / 2, y: camera.y + (y - x) / 2 };
  }
  function destination(point) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y) || point.x < 0 || point.y < 0 || point.x > MAP_SIZE || point.y > MAP_SIZE) return null;
    return { x: clamp(point.x), y: clamp(point.y) };
  }
  function moveTo(player, target, seconds) {
    if (!target) return true;
    const dx = target.x - player.x, dy = target.y - player.y;
    const length = Math.hypot(dx, dy);
    const distance = SPEED * Math.max(0, Math.min(seconds, 0.05));
    if (length <= distance) {
      player.x = clamp(target.x); player.y = clamp(target.y);
      return true;
    }
    player.x = clamp(player.x + dx / length * distance);
    player.y = clamp(player.y + dy / length * distance);
    return false;
  }

  const api = { MAP_SIZE, PLAYER_RADIUS, SPEED, createPlayer, screenToWorld, destination, moveTo };
  root.IsoMovement = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
