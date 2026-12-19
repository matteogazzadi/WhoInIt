/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import type { Question } from '../types';
import { shuffle, type Rng } from './prng';

/** Curva di difficoltà: protagonisti all'inizio, secondari e comparse alla fine. */
export const CURVE = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5] as const;

/**
 * Sceglie 10 domande seguendo la curva. Deterministico: ordina il pool per id e
 * consuma l'rng in modo fisso, quindi (pool, rng) uguali => stesse domande.
 */
export function pickGame(pool: Question[], rng: Rng, avoid: ReadonlySet<string> = new Set()): Question[] {
  const sorted = pool.slice().sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const buckets = new Map<number, Question[]>();
  for (let d = 1; d <= 5; d++) buckets.set(d, []);
  for (const q of sorted) buckets.get(q.diff)!.push(q);
  for (let d = 1; d <= 5; d++) buckets.set(d, shuffle(buckets.get(d)!, rng));

  const used = new Set<string>();
  const people = new Set<number>();
  const out: Question[] = [];

  const take = (diff: number, strict: boolean): Question | undefined => {
    for (const q of buckets.get(diff) ?? []) {
      if (used.has(q.id) || people.has(q.p)) continue;
      if (strict && avoid.has(q.id)) continue;
      return q;
    }
    return undefined;
  };

  for (const target of CURVE) {
    let q = take(target, true);
    if (!q) {
      // Pool povero: prima ignora "già viste", poi cerca la difficoltà più vicina.
      for (let dist = 0; dist <= 4 && !q; dist++) {
        q = take(target - dist, false) ?? take(target + dist, false);
      }
    }
    if (q) {
      used.add(q.id);
      people.add(q.p);
      out.push(q);
    }
  }
  return out;
}
