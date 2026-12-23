import { realpathSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { root } from './config.mjs';

// Même contrôle lors de la validation et du tirage : une référence vers un
// fichier extérieur, y compris via un lien symbolique, n'est jamais jouable.
export function isLocalContentFile(url, baseRoot = root) {
  if (typeof url !== 'string' || !url.startsWith('/assets/') || /[?#\\\x00-\x1f\x7f]/.test(url)) return false;
  try {
    const decoded = decodeURIComponent(url);
    if (/[\\\x00-\x1f\x7f]/.test(decoded) || decoded.split('/').some(part => part === '.' || part === '..')) return false;
    const file = resolve(baseRoot, '.' + decoded);
    const actual = realpathSync(file);
    const path = relative(join(realpathSync(baseRoot), 'assets'), actual);
    return !isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep) && statSync(actual).isFile();
  } catch { return false; }
}
