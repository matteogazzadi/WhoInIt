/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { describe, expect, it } from 'vitest';
import { normalizeTitle, pickDistractors, similarity, type TitleInfo } from '../scripts/lib/distractors';
import { mulberry32 } from '../src/game/prng';

const T = (id: number, title: string, genres: number[], year: number, type: 'movie' | 'tv' = 'movie'): TitleInfo => ({
  key: `${type}:${id}`, type, title, genres, year,
});
const correct = T(1, 'Heat', [28, 80], 1995);
const pool = [
  T(2, 'Casino', [80, 18], 1995), T(3, 'Seven', [80, 53], 1995), T(4, 'Scarface', [80, 18], 1983),
  T(5, 'Frozen', [16, 10751], 2013), T(6, 'Alien', [27, 878], 1979), T(7, 'Fargo', [80, 53], 1996),
  T(8, 'Barbie', [35], 2023), T(9, 'Friends', [35], 1994, 'tv'), T(1, 'Heat', [28, 80], 1995),
];
const rng = () => mulberry32(5);

describe('pickDistractors', () => {
  it('restituisce 3 titoli distinti, mai quello corretto', () => {
    const d = pickDistractors(correct, pool, { excludedKeys: new Set(), rng: rng() })!;
    expect(d).toHaveLength(3);
    expect(new Set(d.map((x) => x.key)).size).toBe(3);
    expect(d.some((x) => x.key === correct.key)).toBe(false);
  });
  it('NON include titoli in cui la persona compare (crediti cast/crew)', () => {
    const excludedKeys = new Set(['movie:2', 'movie:3', 'movie:7']);
    for (let seed = 0; seed < 40; seed++) {
      const d = pickDistractors(correct, pool, { excludedKeys, rng: mulberry32(seed) })!;
      expect(d.every((x) => !excludedKeys.has(x.key))).toBe(true);
    }
  });
  it('esclude per titolo anche con id diverso (remake/omonimi)', () => {
    const d = pickDistractors(correct, [...pool, T(99, 'Casino', [80], 1995)], {
      excludedKeys: new Set(), excludedTitles: new Set([normalizeTitle('Casino')]), rng: rng(),
    })!;
    expect(d.map((x) => normalizeTitle(x.title))).not.toContain('casino');
  });
  it('preferisce stesso genere ed epoca', () => {
    const d = pickDistractors(correct, pool, { excludedKeys: new Set(), rng: rng() })!;
    const titles = d.map((x) => x.title);
    expect(titles).not.toContain('Frozen');
    expect(titles).not.toContain('Barbie');
    expect(similarity(correct, pool[1]!)).toBeGreaterThan(similarity(correct, pool[4]!));
  });
  it('scarta titoli troppo simili tra loro o al corretto', () => {
    const p = [T(10, 'Heat 2', [28], 1995), T(11, 'Alien', [28], 1995), T(12, 'Alien 3', [28], 1995), T(13, 'Casino', [28], 1995), T(14, 'Fargo', [28], 1995)];
    const d = pickDistractors(correct, p, { excludedKeys: new Set(), rng: rng() })!;
    const names = d.map((x) => x.title);
    expect(names).not.toContain('Heat 2');
    expect(names.filter((n) => n.startsWith('Alien'))).toHaveLength(1);
  });
  it('fallback: usa altri generi se mancano candidati simili', () => {
    const d = pickDistractors(correct, pool.filter((x) => x.genres.includes(16) || x.genres.includes(35) || x.key === 'movie:6'), {
      excludedKeys: new Set(), rng: rng(),
    });
    expect(d).toHaveLength(3);
  });
  it('null se il pool non basta', () => {
    expect(pickDistractors(correct, pool.slice(0, 2), { excludedKeys: new Set(), rng: rng() })).toBeNull();
  });
  it('normalizeTitle ignora accenti e punteggiatura', () => {
    expect(normalizeTitle('Il Cavaliere Oscuro — Il Ritorno!')).toBe('il cavaliere oscuro il ritorno');
    expect(normalizeTitle('Amélie')).toBe('amelie');
  });
});
