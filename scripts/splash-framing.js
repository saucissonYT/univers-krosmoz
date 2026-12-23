// Même rendu dans le jeu et dans l'atelier. Les originaux ne sont jamais modifiés.
export const SPLASH_LEVEL_COUNT = 10;
export const validSplashLevels = levels => Array.isArray(levels) && levels.length === SPLASH_LEVEL_COUNT && levels.every(level =>
  level && Number.isFinite(level.x) && level.x >= 0 && level.x <= 100 &&
  Number.isFinite(level.y) && level.y >= 0 && level.y <= 100 &&
  Number.isFinite(level.zoom) && level.zoom >= 1 && level.zoom <= 20);

export function defaultSplashLevels(entry = {}) {
  const x = Number.isFinite(entry.focusX) ? entry.focusX : 50;
  const y = Number.isFinite(entry.focusY) ? entry.focusY : 50;
  return Array.from({ length: SPLASH_LEVEL_COUNT }, (_, index) => ({ x, y, zoom: 10 - index }));
}

export function splashImageSource(entry, step = 0) {
  return validSplashLevels(entry?.levels) ? entry.image : entry?.levelImages?.[step] || entry?.image || "";
}

export function applySplashFrame(image, entry, step = 0) {
  const custom = validSplashLevels(entry?.levels);
  const level = custom ? entry.levels[step] : { x: 50, y: 50, zoom: 1 };
  image.style.objectFit = "cover";
  image.style.objectPosition = `${level.x}% ${level.y}%`;
  image.style.transformOrigin = `${level.x}% ${level.y}%`;
  image.style.transform = `scale(${level.zoom})`;
  image.src = splashImageSource(entry, step);
}
