/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { describe, expect, it } from 'vitest';
import { MAX_SCORE, scoreAnswer } from '../src/game/scoring';

describe('scoreAnswer', () => {
  it('risposta giusta: 100 + bonus fino a 50', () => {
    expect(scoreAnswer(true, 10)).toBe(150);
    expect(scoreAnswer(true, 5)).toBe(125);
    expect(scoreAnswer(true, 0)).toBe(100);
    expect(scoreAnswer(true, 0.4)).toBe(102);
  });
  it('sbagliata o scaduta = 0', () => {
    expect(scoreAnswer(false, 10)).toBe(0);
    expect(scoreAnswer(false, 0)).toBe(0);
  });
  it('limita i secondi fuori range e valori non finiti', () => {
    expect(scoreAnswer(true, 99)).toBe(150);
    expect(scoreAnswer(true, -3)).toBe(100);
    expect(scoreAnswer(true, NaN)).toBe(100);
  });
  it('punteggio massimo partita', () => expect(MAX_SCORE).toBe(1500));
});
