/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { describe, expect, it } from 'vitest';
import { dailyKey, dailySeed, dayDiff, msToNextDaily, pickDaily } from '../src/game/daily';
import { CURVE, pickGame } from '../src/game/picker';
import { hashString, mulberry32, shuffle } from '../src/game/prng';
import { makePool } from './helpers';

describe('PRNG', () => {
  it('mulberry32 è deterministico e in [0,1)', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 50; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
  it('hashString stabile', () => expect(hashString('a')).toBe(hashString('a')));
  it('shuffle non muta l\'input e mantiene gli elementi', () => {
    const src = [1, 2, 3, 4, 5];
    const out = shuffle(src, mulberry32(1));
    expect(src).toEqual([1, 2, 3, 4, 5]);
    expect([...out].sort()).toEqual(src);
  });
});

describe('Daily Challenge', () => {
  const pool = makePool(200);
  it('chiave giorno in UTC', () => {
    expect(dailyKey(new Date('2026-12-19T23:59:59Z'))).toBe('2026-12-19');
    expect(dailyKey(new Date('2026-12-20T00:00:00Z'))).toBe('2026-12-20');
  });
  it('stesso giorno => stesse domande (anche con pool in ordine diverso)', () => {
    const a = pickDaily(pool, '2026-12-19').map((q) => q.id);
    const b = pickDaily(shuffle(pool, mulberry32(9)), '2026-12-19').map((q) => q.id);
    expect(a).toEqual(b);
  });
  it('giorni diversi => domande diverse', () => {
    expect(pickDaily(pool, '2026-12-19').map((q) => q.id)).not.toEqual(pickDaily(pool, '2026-12-20').map((q) => q.id));
  });
  it('seed dipende dalla data', () => expect(dailySeed('2026-12-19')).not.toBe(dailySeed('2026-12-20')));
  it('10 domande uniche, curva di difficoltà crescente, attori distinti', () => {
    const g = pickDaily(pool, '2026-12-19');
    expect(g).toHaveLength(10);
    expect(new Set(g.map((q) => q.id)).size).toBe(10);
    expect(new Set(g.map((q) => q.p)).size).toBe(10);
    expect(g.map((q) => q.diff)).toEqual([...CURVE]);
  });
  it('pickGame evita le domande già viste quando possibile', () => {
    const first = pickGame(pool, mulberry32(3));
    const next = pickGame(pool, mulberry32(3), new Set(first.map((q) => q.id)));
    expect(next.some((q) => first.some((f) => f.id === q.id))).toBe(false);
  });
  it('pool povero: restituisce comunque domande, senza duplicati', () => {
    const g = pickGame(makePool(4), mulberry32(1));
    expect(new Set(g.map((q) => q.id)).size).toBe(g.length);
    expect(g.length).toBeGreaterThan(0);
  });
  it('conto alla rovescia e differenza giorni', () => {
    expect(msToNextDaily(new Date('2026-12-19T23:00:00Z'))).toBe(3600_000);
    expect(dayDiff('2026-12-18', '2026-12-19')).toBe(1);
  });
});
