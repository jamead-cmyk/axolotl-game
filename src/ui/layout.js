// layout.js: small helpers for a game that fills screens of any shape.
// The game's visible size (this.scale.width and height) changes with the
// device and when a phone is turned, so screens place things from the
// edges or the middle, and move them again when the size changes.

// Keep a container in the middle of the screen, now and after every resize.
export function keepCentered(scene, container) {
  const place = () => container.setPosition(scene.scale.width / 2, scene.scale.height / 2);
  place();
  onResize(scene, place);
}

// Call fn(width, height) whenever the visible size changes, until the scene stops.
export function onResize(scene, fn) {
  const handler = (gameSize) => fn(gameSize.width, gameSize.height);
  scene.scale.on('resize', handler);
  scene.events.once('shutdown', () => scene.scale.off('resize', handler));
}
