/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
export const START_RATING = 1000;
export const K_FACTOR = 24;
export const MAX_DELTA = 60;
export const DEMOTE_BUFFER = 10;
export const SEASON_KEEP = 0.5;

export type Division = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
export const DIVISIONS: { id: Division; min: number }[] = [
  { id: 'bronze', min: 0 },
  { id: 'silver', min: 1000 },
  { id: 'gold', min: 1200 },
  { id: 'platinum', min: 1400 },
  { id: 'diamond', min: 1600 },
];
const order = (d: Division) => DIVISIONS.findIndex((x) => x.id === d);

/** Rating "della domanda": diff 1 = 800 ... diff 5 = 1600. */
export function questionRating(diff: number): number {
  return 600 + 200 * diff;
}

export function expectedScore(rating: number, qRating: number): number {
  return 1 / (1 + Math.pow(10, (qRating - rating) / 400));
}

export interface Outcome {
  diff: number;
  correct: boolean;
}

/** Variazione Elo di una partita: somma K*(S-E) sulle domande, arrotondata e limitata a ±MAX_DELTA. */
export function ratingDelta(rating: number, outcomes: Outcome[]): number {
  let sum = 0;
  for (const o of outcomes) {
    sum += K_FACTOR * ((o.correct ? 1 : 0) - expectedScore(rating, questionRating(o.diff)));
  }
  return Math.max(-MAX_DELTA, Math.min(MAX_DELTA, Math.round(sum)));
}

export function applyDelta(rating: number, delta: number): number {
  return Math.max(0, rating + delta);
}

/** Divisione per rating. Con `current` applica l'isteresi sulla retrocessione. */
export function divisionFor(rating: number, current?: Division): Division {
  let raw: Division = 'bronze';
  for (const d of DIVISIONS) if (rating >= d.min) raw = d.id;
  if (!current || order(raw) >= order(current)) return raw;
  const keepFloor = DIVISIONS[order(current)]!.min - DEMOTE_BUFFER;
  return rating >= keepFloor ? current : raw;
}

export function divisionProgress(rating: number, division: Division) {
  const i = order(division);
  const cur = DIVISIONS[i]!;
  const next = DIVISIONS[i + 1];
  if (!next) return { next: null as Division | null, pct: 100, toNext: 0 };
  const pct = Math.max(0, Math.min(100, ((rating - cur.min) / (next.min - cur.min)) * 100));
  return { next: next.id, pct, toNext: Math.max(0, next.min - rating) };
}

export function divisionChange(before: Division, after: Division): 'up' | 'down' | null {
  const a = order(before);
  const b = order(after);
  return b > a ? 'up' : b < a ? 'down' : null;
}

/** Stagione = mese di calendario del dispositivo ("YYYY-MM"). */
export function seasonKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function daysLeftInSeason(d: Date): number {
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000));
}

/** Reset morbido: metà della distanza da 1000 viene mantenuta. */
export function softReset(rating: number): number {
  return Math.max(0, Math.round(START_RATING + (rating - START_RATING) * SEASON_KEEP));
}
