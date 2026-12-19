/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import type { Mode } from '../types';
import type { Division } from './rating';

export const MARKS = { c: '🟩', w: '🟥', t: '⬛' } as const;

export function marksToEmoji(marks: string): string {
  return [...marks].map((m) => MARKS[m as keyof typeof MARKS] ?? '⬜').join('');
}

export interface ShareInput {
  mode: Mode;
  marks: string;
  score: number;
  dailyKey?: string;
  division?: Division;
  rating?: number;
  url: string;
}

export function buildShareText(i: ShareInput): string {
  const title =
    i.mode === 'daily'
      ? `Cast Clash Daily ${i.dailyKey ?? ''}`.trim()
      : i.mode === 'ranked'
        ? `Cast Clash Ranked${i.rating !== undefined ? ` · ${i.rating}` : ''}`
        : 'Cast Clash';
  const correct = [...i.marks].filter((m) => m === 'c').length;
  return `${title}\n${marksToEmoji(i.marks)}  ${correct}/${i.marks.length} · ${i.score} pt\n${i.url}`;
}

export async function shareResult(text: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ text });
      return 'shared';
    }
  } catch (e) {
    if ((e as DOMException)?.name === 'AbortError') return 'failed';
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok ? 'copied' : 'failed';
    } catch {
      return 'failed';
    }
  }
}
