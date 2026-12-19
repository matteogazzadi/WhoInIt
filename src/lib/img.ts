/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
const TMDB = 'https://image.tmdb.org/t/p';

/** w185 per schermi molto piccoli, altrimenti w342 (formato dei dati). */
export function pickWidth(): 185 | 342 {
  if (typeof window === 'undefined') return 342;
  const px = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2);
  return px <= 330 ? 185 : 342;
}

export function imgUrl(path: string): string {
  if (path.startsWith('sample:')) return `${import.meta.env.BASE_URL}sample/${path.slice(7)}.svg`;
  return `${TMDB}/w${pickWidth()}${path}`;
}

const cache = new Map<string, Promise<void>>();
/** Precarica e decodifica. Risolve sempre (anche su errore/timeout) per non bloccare la partita. */
export function preload(url: string, timeoutMs = 6000): Promise<void> {
  let p = cache.get(url);
  if (!p) {
    p = new Promise<void>((resolve) => {
      const img = new Image();
      const done = () => resolve();
      const timer = setTimeout(done, timeoutMs);
      img.onload = () => {
        clearTimeout(timer);
        (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(done);
      };
      img.onerror = () => {
        clearTimeout(timer);
        done();
      };
      img.decoding = 'async';
      img.src = url;
    });
    cache.set(url, p);
    if (cache.size > 40) cache.delete(cache.keys().next().value as string);
  }
  return p;
}
