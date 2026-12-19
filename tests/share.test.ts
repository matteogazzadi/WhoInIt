/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { describe, expect, it } from 'vitest';
import { buildShareText, marksToEmoji } from '../src/game/share';

describe('share', () => {
  it('emoji in stile Wordle', () => expect(marksToEmoji('cwt')).toBe('🟩🟥⬛'));
  it('testo Daily con link', () => {
    const t = buildShareText({ mode: 'daily', marks: 'ccwcccwcct', score: 1000, dailyKey: '2026-12-19', url: 'https://x.test/' });
    expect(t).toContain('Cast Clash Daily 2026-12-19');
    expect(t).toContain('🟩🟩🟥🟩🟩🟩🟥🟩🟩⬛');
    expect(t).toContain('7/10');
    expect(t).toContain('1000 pt');
    expect(t.endsWith('https://x.test/')).toBe(true);
  });
});
