import { legacyMedia } from './legacyMedia.js';
const files = new Map(legacyMedia);

export function productImage(src) {
  if (!src) return '/logo.png';
  const path = String(src).split(/[?#]/)[0];
  const filename = path.split(/\/|%2F/i).pop();
  const upload = filename.match(/^(\d{13})_(?:packaged|plated)_/);
  const local = files.get(upload ? upload[1] : filename);
  if (local === '') return '/logo.png';
  return local ? '/yemekler/' + encodeURIComponent(local) : src;
}

export function imageError(event) {
  const image = event.currentTarget;
  if (image.getAttribute('src') !== '/logo.png') image.setAttribute('src', '/logo.png');
}
