/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import type { Question } from '../types';
import { hashString, mulberry32 } from './prng';
import { pickGame } from './picker';

/** Chiave del giorno in UTC ("YYYY-MM-DD"): stessa Daily per tutti, ovunque. */
export function dailyKey(d: Date = new Date()): string {
  return d.toISOString().slice(0, 10);
}

export function dailySeed(key: string): number {
  return hashString(`cast-clash-daily:${key}`);
}

/** Le 10 domande della Daily: dipendono solo da data e pool (ordinato per id). */
export function pickDaily(pool: Question[], key: string): Question[] {
  return pickGame(pool, mulberry32(dailySeed(key)));
}

export function msToNextDaily(now: Date = new Date()): number {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return next - now.getTime();
}

export function dayDiff(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}
