/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
export const TIME_LIMIT = 10;
export const BASE_POINTS = 100;
export const MAX_SPEED_BONUS = 50;
export const QUESTIONS_PER_GAME = 10;
export const MAX_SCORE = QUESTIONS_PER_GAME * (BASE_POINTS + MAX_SPEED_BONUS);

/** Risposta giusta = 100 + bonus velocità (0..50, proporzionale ai secondi rimasti). Sbagliata/scaduta = 0. */
export function scoreAnswer(correct: boolean, secondsLeft: number): number {
  if (!correct) return 0;
  const s = Math.min(TIME_LIMIT, Math.max(0, Number.isFinite(secondsLeft) ? secondsLeft : 0));
  return BASE_POINTS + Math.round((MAX_SPEED_BONUS * s) / TIME_LIMIT);
}
