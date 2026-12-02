/* Canvas renderer for bitmap timelines extracted from the local MC test assets. */
(function (root) {
  'use strict';
  const atlases = {};
  for (const [name, metadata] of Object.entries(root.MCSpriteData || {})) {
    const image = new Image(), entry = { image, metadata, ready: false };
    image.onload = () => { entry.ready = true; };
    image.onerror = () => { entry.ready = false; console.warn('Sprite indisponível:', name); };
    image.src = 'assets/mc-test/' + metadata.image;
    atlases[name] = entry;
  }
  // Original labels rotate from down (0) toward down-right (1), right (2), etc.
  const directionIndices = [2, 1, 0, 7, 6, 5, 4, 3];
  function direction(dx, dy, fallback = 0) {
    if (Math.hypot(dx, dy) < .0001) return fallback;
    return directionIndices[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
  }
  function draw(context, model, point, options = {}) {
    const atlas = atlases[model];
    if (!atlas?.ready) return false;
    const { time = 0, state = 0, facing = 0, scale = 1, progress = null, hit = false } = options;
    const animationState = model === 'mushroom' && (state === 1 || state === 2) ? 0 : state;
    const sequence = atlas.metadata.animations[facing + '-' + animationState] || atlas.metadata.animations[facing + '-0'];
    if (!sequence?.length) return false;
    const index = progress === null ? Math.floor(time * atlas.metadata.fps) % sequence.length : Math.min(sequence.length - 1, Math.floor(Math.max(0, progress) * sequence.length));
    const frame = atlas.metadata.frames[sequence[index]];
    context.save();
    context.imageSmoothingEnabled = true;
    if (hit) context.filter = 'brightness(1.65)';
    context.drawImage(atlas.image, frame.x, frame.y, frame.w, frame.h,
      point.x + frame.offsetX * scale, point.y + frame.offsetY * scale, frame.w * scale, frame.h * scale);
    context.restore();
    return true;
  }
  const api = { direction, draw };
  root.MCSprites = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);

