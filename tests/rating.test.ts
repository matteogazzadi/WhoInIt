/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { describe, expect, it } from 'vitest';
import {
  DEMOTE_BUFFER, MAX_DELTA, applyDelta, daysLeftInSeason, divisionChange, divisionFor, expectedScore,
  questionRating, ratingDelta, seasonKey, softReset,
} from '../src/game/rating';
import { applyGame, emptySave, parseImport, exportJson, rollSeason, type GameRecord } from '../src/game/progress';

const all = (correct: boolean, diff = 3) => Array.from({ length: 10 }, () => ({ diff, correct }));

describe('Elo', () => {
  it('rating domanda 800..1600', () => {
    expect(questionRating(1)).toBe(800);
    expect(questionRating(5)).toBe(1600);
  });
  it('atteso 0.5 a parità', () => expect(expectedScore(1200, 1200)).toBeCloseTo(0.5));
  it('tutto giusto sale, tutto sbagliato scende', () => {
    expect(ratingDelta(1000, all(true))).toBeGreaterThan(0);
    expect(ratingDelta(1000, all(false))).toBeLessThan(0);
  });
  it('limita la variazione a ±MAX_DELTA', () => {
    expect(ratingDelta(1000, all(true, 5))).toBeLessThanOrEqual(MAX_DELTA);
    expect(ratingDelta(1800, all(false, 1))).toBeGreaterThanOrEqual(-MAX_DELTA);
  });
  it('battere domande difficili vale più che battere domande facili', () => {
    expect(ratingDelta(1000, all(true, 5))).toBeGreaterThan(ratingDelta(1000, all(true, 1)));
  });
  it('rating mai negativo', () => expect(applyDelta(10, -60)).toBe(0));
});

describe('divisioni', () => {
  it('soglie', () => {
    expect(divisionFor(999)).toBe('bronze');
    expect(divisionFor(1000)).toBe('silver');
    expect(divisionFor(1200)).toBe('gold');
    expect(divisionFor(1400)).toBe('platinum');
    expect(divisionFor(1600)).toBe('diamond');
  });
  it('isteresi: non retrocede subito sotto soglia', () => {
    expect(divisionFor(1195, 'gold')).toBe('gold');
    expect(divisionFor(1200 - DEMOTE_BUFFER - 1, 'gold')).toBe('silver');
    expect(divisionFor(1250, 'silver')).toBe('gold');
  });
  it('cambio divisione', () => {
    expect(divisionChange('silver', 'gold')).toBe('up');
    expect(divisionChange('gold', 'silver')).toBe('down');
    expect(divisionChange('gold', 'gold')).toBeNull();
  });
});

describe('stagioni', () => {
  it('chiave mensile e giorni rimasti', () => {
    expect(seasonKey(new Date(2026, 0, 31))).toBe('2026-01');
    expect(daysLeftInSeason(new Date(2026, 11, 19))).toBe(13);
    expect(daysLeftInSeason(new Date(2026, 11, 31))).toBe(1);
  });
  it('reset morbido: tiene metà della distanza da 1000', () => {
    expect(softReset(1400)).toBe(1200);
    expect(softReset(800)).toBe(900);
    expect(softReset(1000)).toBe(1000);
  });
  it('rollSeason archivia e resetta solo al cambio mese', () => {
    const s = { ...emptySave(new Date(2026, 10, 5)), rating: 1400, division: 'platinum' as const, seasonGames: 7 };
    expect(rollSeason(s, new Date(2026, 10, 28))).toBe(s);
    const n = rollSeason(s, new Date(2026, 11, 1));
    expect(n.season).toBe('2026-12');
    expect(n.rating).toBe(1200);
    expect(n.seasons[0]).toMatchObject({ season: '2026-11', rating: 1400, games: 7 });
  });
});

const rec = (over: Partial<GameRecord>): GameRecord => ({
  id: 'g', ts: 1, mode: 'ranked', score: 800, correct: 6, total: 10, avgMs: 4000, marks: 'cccwwcccct', season: '', ...over,
});

describe('applyGame', () => {
  const now = new Date(2026, 11, 19);
  it('Ranked cambia il rating, Casual no', () => {
    const s = emptySave(now);
    const r = applyGame(s, rec({ delta: 30 }), ['a'], now);
    expect(r.rating).toBe(1030);
    expect(r.history[0]!.delta).toBe(30);
    const c = applyGame(s, rec({ mode: 'casual', delta: 30 }), ['a'], now);
    expect(c.rating).toBe(1000);
  });
  it('serie di risposte giuste e statistiche', () => {
    const r = applyGame(emptySave(now), rec({}), ['a'], now);
    expect(r.totals.bestStreak).toBe(4);
    expect(r.totals.curStreak).toBe(0);
    expect(r.totals.correct).toBe(6);
  });
  it('serie Daily: consecutiva = +1, salto = riparte', () => {
    let s = emptySave(now);
    const d = (k: string) => rec({ mode: 'daily', dailyKey: k });
    s = applyGame(s, d('2026-12-17'), [], now);
    s = applyGame(s, d('2026-12-18'), [], now);
    expect(s.totals.dailyStreak).toBe(2);
    s = applyGame(s, d('2026-12-20'), [], now);
    expect(s.totals.dailyStreak).toBe(1);
    expect(s.totals.bestDailyStreak).toBe(2);
    expect(Object.keys(s.daily)).toHaveLength(3);
  });
});

describe('export/import', () => {
  it('round trip', () => {
    const s = applyGame(emptySave(), rec({ delta: 10 }), ['x']);
    const back = parseImport(exportJson(s));
    expect(back?.history).toHaveLength(1);
    expect(back?.rating).toBe(s.rating);
  });
  it('rifiuta file non validi', () => {
    expect(parseImport('non json')).toBeNull();
    expect(parseImport('{"app":"altro"}')).toBeNull();
    expect(parseImport(JSON.stringify({ app: 'cast-clash', data: { v: 2 } }))).toBeNull();
  });
});
