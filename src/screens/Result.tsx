/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { useEffect, useState } from 'react';
import { DivisionBadge, Stat } from '../components/ui';
import { PromotionModal } from '../components/PromotionModal';
import type { GameRecord } from '../game/progress';
import { MAX_SCORE } from '../game/scoring';
import { buildShareText, marksToEmoji, shareResult } from '../game/share';
import { t, useLang, type Key } from '../i18n';
import type { Mode } from '../types';

export default function Result({ rec, onAgain, onHome }: { rec: GameRecord; onAgain: (m: Mode) => void; onHome: () => void }) {
  useLang();
  const [modal, setModal] = useState(false);
  const [toast, setToast] = useState('');
  const changed = rec.divBefore && rec.divAfter && rec.divBefore !== rec.divAfter;
  useEffect(() => {
    if (!changed) return;
    const id = setTimeout(() => setModal(true), 900);
    return () => clearTimeout(id);
  }, [changed]);

  const url = location.origin + import.meta.env.BASE_URL;
  const share = async () => {
    const text = buildShareText({ mode: rec.mode, marks: rec.marks, score: rec.score, dailyKey: rec.dailyKey, rating: rec.rAfter, url });
    const r = await shareResult(text);
    setToast(r === 'copied' ? t('copied') : r === 'failed' ? t('shareFail') : '');
    if (r !== 'shared') setTimeout(() => setToast(''), 2500);
  };

  return (
    <main className="screen gap-4">
      <header className="pt-2 text-center">
        <p className="muted text-sm font-semibold uppercase tracking-wide">
          {t(rec.mode as Key)}{rec.dailyKey ? ` · ${rec.dailyKey}` : ''}
        </p>
        <p className="animate-pop mt-1 text-6xl font-black tabular-nums">{rec.score}</p>
        <p className="muted text-sm">/ {MAX_SCORE}</p>
        <p className="mt-3 text-2xl tracking-wider" aria-label={`${rec.correct}/${rec.total}`}>{marksToEmoji(rec.marks)}</p>
      </header>

      {rec.mode === 'ranked' && rec.rAfter !== undefined && (
        <section className="card animate-rise flex items-center justify-between p-4">
          <div>
            <p className="muted text-xs">{t('rating')}</p>
            <p className="text-3xl font-black tabular-nums">{rec.rAfter}</p>
          </div>
          <p className={`rounded-full px-4 py-1.5 text-xl font-black tabular-nums ${(rec.delta ?? 0) >= 0 ? 'bg-green-500/20 text-green-600 dark:text-green-400' : 'bg-red-500/20 text-red-600 dark:text-red-400'}`}>
            {(rec.delta ?? 0) >= 0 ? '+' : ''}{rec.delta}
          </p>
          {rec.divAfter && <DivisionBadge division={rec.divAfter} />}
        </section>
      )}
      {rec.mode !== 'ranked' && <p className="muted text-center text-sm">{t('noRatingChange')}</p>}

      <section className="grid grid-cols-2 gap-3">
        <Stat label={t('correctAnswers')} value={`${rec.correct}/${rec.total}`} />
        <Stat label={t('avgTime')} value={`${(rec.avgMs / 1000).toFixed(1)}s`} />
      </section>

      <div className="mt-auto grid gap-3">
        <button className="btn btn-primary" onClick={() => void share()}>📤 {t('share')}</button>
        {rec.mode !== 'daily' && <button className="btn btn-ghost" onClick={() => onAgain(rec.mode)}>🔁 {t('playAgain')}</button>}
        <button className="btn btn-ghost" onClick={onHome}>🏠 {t('home')}</button>
      </div>
      <p role="status" className="muted h-4 text-center text-sm">{toast}</p>
      {modal && rec.divBefore && rec.divAfter && <PromotionModal from={rec.divBefore} to={rec.divAfter} onClose={() => setModal(false)} />}
    </main>
  );
}
