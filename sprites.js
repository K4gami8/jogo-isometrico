/* Canvas renderer for bitmap timelines extracted from the local MC test assets. */
(function (root) {
  'use strict';
  const atlases = {};
  const reduceMotion = root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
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
  function drawBreathingIdle(context, image, frame, x, y, scale, lift) {
    const collar = Math.round(frame.h * .42);
    const knees = Math.round(frame.h * .76);
    const width = frame.w * scale;
    // Lift the head as one piece and stretch the torso above the fixed boots.
    context.drawImage(image, frame.x, frame.y, frame.w, collar,
      x, y - lift, width, collar * scale);
    context.drawImage(image, frame.x, frame.y + collar, frame.w, knees - collar,
      x, y + collar * scale - lift, width, (knees - collar) * scale + lift);
    context.drawImage(image, frame.x, frame.y + knees, frame.w, frame.h - knees,
      x, y + knees * scale, width, (frame.h - knees) * scale);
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
    const x = point.x + frame.offsetX * scale, y = point.y + frame.offsetY * scale;
    if (animationState === 0 && atlas.metadata.idleCycle && !reduceMotion) {
      const phase = progress ?? (time / atlas.metadata.idleCycle) % 1;
      const lift = Math.sin(phase * 2 * Math.PI) * 2.4 * scale;
      drawBreathingIdle(context, atlas.image, frame, x, y, scale, lift);
    } else {
      context.drawImage(atlas.image, frame.x, frame.y, frame.w, frame.h,
        x, y, frame.w * scale, frame.h * scale);
    }
    context.restore();
    return true;
  }
  const api = { direction, draw };
  root.MCSprites = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
