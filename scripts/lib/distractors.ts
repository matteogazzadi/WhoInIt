/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import type { Rng } from '../../src/game/prng';

export interface TitleInfo {
  key: string; // "movie:123" | "tv:456"
  type: 'movie' | 'tv';
  title: string;
  genres: number[];
  year: number;
}

export function normalizeTitle(t: string): string {
  return t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tooSimilar(a: string, b: string): boolean {
  const x = normalizeTitle(a);
  const y = normalizeTitle(b);
  if (!x || !y) return true;
  if (x === y) return true;
  const [s, l] = x.length <= y.length ? [x, y] : [y, x];
  // "Alien" vs "Alien 3", "Il Padrino" vs "Il Padrino Parte II"
  return s.length >= 4 && (l.startsWith(s + ' ') || l.endsWith(' ' + s));
}

/** Più alto = distrattore più credibile (stesso genere, tipo ed epoca). */
export function similarity(correct: TitleInfo, c: TitleInfo): number {
  const shared = c.genres.filter((g) => correct.genres.includes(g)).length;
  const dy = Math.abs(correct.year - c.year);
  const era = dy <= 5 ? 3 : dy <= 10 ? 2 : dy <= 20 ? 1 : 0;
  return shared * 3 + (correct.type === c.type ? 1 : 0) + era;
}

export interface DistractorOptions {
  /** Chiavi ("movie:1") di TUTTI i crediti della persona (cast e crew). */
  excludedKeys: ReadonlySet<string>;
  /** Titoli normalizzati dei crediti (intercetta remake/omonimi con id diverso). */
  excludedTitles?: ReadonlySet<string>;
  rng: Rng;
  count?: number;
}

/** Sceglie i distrattori: mai titoli in cui la persona compare, mai doppioni o titoli troppo simili. */
export function pickDistractors(correct: TitleInfo, pool: readonly TitleInfo[], o: DistractorOptions): TitleInfo[] | null {
  const count = o.count ?? 3;
  const ranked = pool
    .filter((c) => c.key !== correct.key && !o.excludedKeys.has(c.key))
    .filter((c) => !o.excludedTitles?.has(normalizeTitle(c.title)))
    .filter((c) => c.title.trim().length > 0 && !tooSimilar(correct.title, c.title))
    .map((c) => ({ c, s: similarity(correct, c) + o.rng() * 2.5 }))
    .sort((a, b) => b.s - a.s);

  const out: TitleInfo[] = [];
  for (const { c } of ranked) {
    if (out.some((x) => tooSimilar(x.title, c.title))) continue;
    out.push(c);
    if (out.length === count) return out;
  }
  return null;
}
