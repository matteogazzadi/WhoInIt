/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import type { Mode } from '../types';
import { applyDelta, divisionFor, seasonKey, softReset, START_RATING, type Division } from './rating';
import { dayDiff } from './daily';

export interface Profile {
  nickname: string;
  avatar: string;
}

export interface GameRecord {
  id: string;
  ts: number;
  mode: Mode;
  score: number;
  correct: number;
  total: number;
  avgMs: number;
  marks: string; // c = giusta, w = sbagliata, t = scaduta
  season: string;
  dailyKey?: string;
  rBefore?: number;
  rAfter?: number;
  delta?: number;
  divBefore?: Division;
  divAfter?: Division;
}

export interface SeasonSummary {
  season: string;
  rating: number;
  division: Division;
  games: number;
}

export interface Totals {
  games: number;
  answered: number;
  correct: number;
  timeMs: number;
  curStreak: number;
  bestStreak: number;
  bestScore: number;
  peakRating: number;
  dailyStreak: number;
  bestDailyStreak: number;
  lastDailyKey: string | null;
}

export interface Settings {
  vibrate: boolean;
  lang: 'auto' | 'it' | 'en';
}

export interface SaveData {
  v: 1;
  profile: Profile | null;
  rating: number;
  division: Division;
  season: string;
  seasonGames: number;
  seasons: SeasonSummary[];
  history: GameRecord[];
  daily: Record<string, GameRecord>;
  seen: string[];
  totals: Totals;
  settings: Settings;
}

export const HISTORY_CAP = 500;
export const SEEN_CAP = 400;

export function emptySave(now: Date = new Date()): SaveData {
  return {
    v: 1,
    profile: null,
    rating: START_RATING,
    division: divisionFor(START_RATING),
    season: seasonKey(now),
    seasonGames: 0,
    seasons: [],
    history: [],
    daily: {},
    seen: [],
    totals: {
      games: 0, answered: 0, correct: 0, timeMs: 0, curStreak: 0, bestStreak: 0, bestScore: 0,
      peakRating: START_RATING, dailyStreak: 0, bestDailyStreak: 0, lastDailyKey: null,
    },
    settings: { vibrate: true, lang: 'auto' },
  };
}

/** Se il mese è cambiato archivia la stagione e applica il reset morbido. */
export function rollSeason(s: SaveData, now: Date = new Date()): SaveData {
  const key = seasonKey(now);
  if (key <= s.season) return s;
  const summary: SeasonSummary = { season: s.season, rating: s.rating, division: s.division, games: s.seasonGames };
  const rating = softReset(s.rating);
  return {
    ...s,
    season: key,
    seasonGames: 0,
    seasons: [summary, ...s.seasons].slice(0, 24),
    rating,
    division: divisionFor(rating),
  };
}

/** Applica una partita conclusa (funzione pura). Il rating cambia solo in Ranked. */
export function applyGame(s0: SaveData, rec: GameRecord, questionIds: string[], now: Date = new Date()): SaveData {
  const s = rollSeason(s0, now);
  const t = { ...s.totals };
  const ranked = rec.mode === 'ranked';

  let rating = s.rating;
  let division = s.division;
  const full: GameRecord = { ...rec, season: s.season };
  if (ranked) {
    const delta = rec.delta ?? 0;
    rating = applyDelta(s.rating, delta);
    division = divisionFor(rating, s.division);
    full.rBefore = s.rating;
    full.rAfter = rating;
    full.delta = rating - s.rating;
    full.divBefore = s.division;
    full.divAfter = division;
    t.peakRating = Math.max(t.peakRating, rating);
  }

  t.games += 1;
  t.answered += rec.total;
  t.correct += rec.correct;
  t.timeMs += rec.avgMs * rec.total;
  t.bestScore = Math.max(t.bestScore, rec.score);
  for (const m of rec.marks) {
    if (m === 'c') {
      t.curStreak += 1;
      t.bestStreak = Math.max(t.bestStreak, t.curStreak);
    } else t.curStreak = 0;
  }

  const daily = { ...s.daily };
  if (rec.mode === 'daily' && rec.dailyKey) {
    daily[rec.dailyKey] = full;
    const gap = t.lastDailyKey ? dayDiff(t.lastDailyKey, rec.dailyKey) : null;
    t.dailyStreak = gap === 1 ? t.dailyStreak + 1 : 1;
    t.bestDailyStreak = Math.max(t.bestDailyStreak, t.dailyStreak);
    t.lastDailyKey = rec.dailyKey;
    const keys = Object.keys(daily).sort();
    for (const k of keys.slice(0, Math.max(0, keys.length - 90))) delete daily[k];
  }

  return {
    ...s,
    rating,
    division,
    seasonGames: s.seasonGames + (ranked ? 1 : 0),
    history: [full, ...s.history].slice(0, HISTORY_CAP),
    daily,
    seen: [...questionIds, ...s.seen.filter((id) => !questionIds.includes(id))].slice(0, SEEN_CAP),
    totals: t,
  };
}

/** Validazione minima del file importato; restituisce null se non valido. */
export function parseImport(text: string): SaveData | null {
  try {
    const j = JSON.parse(text) as { app?: string; data?: Partial<SaveData> };
    const d = j?.data;
    if (j?.app !== 'cast-clash' || !d || d.v !== 1) return null;
    if (typeof d.rating !== 'number' || !Array.isArray(d.history) || typeof d.season !== 'string') return null;
    if (d.profile && (typeof d.profile.nickname !== 'string' || typeof d.profile.avatar !== 'string')) return null;
    const base = emptySave();
    return {
      ...base,
      ...d,
      totals: { ...base.totals, ...(d.totals ?? {}) },
      settings: { ...base.settings, ...(d.settings ?? {}) },
      daily: d.daily && typeof d.daily === 'object' ? d.daily : {},
      seasons: Array.isArray(d.seasons) ? d.seasons : [],
      seen: Array.isArray(d.seen) ? d.seen : [],
      division: divisionFor(d.rating),
    } as SaveData;
  } catch {
    return null;
  }
}

export function exportJson(s: SaveData): string {
  return JSON.stringify({ app: 'cast-clash', exportedAt: new Date().toISOString(), data: s }, null, 2);
}
