/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import type { Difficulty, Question } from '../src/types';

export function makePool(n: number): Question[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `q${String(i).padStart(4, '0')}`,
    p: 1000 + i,
    img: '/x.jpg',
    imgKind: 'still' as const,
    answers: ['a', 'b', 'c', 'd'] as Question['answers'],
    correct: 0 as const,
    diff: ((i % 5) + 1) as Difficulty,
    tier: 'lead' as const,
    era: 2000,
    type: 'movie' as const,
  }));
}
