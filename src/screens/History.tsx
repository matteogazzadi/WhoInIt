/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { Header } from '../components/ui';
import { marksToEmoji } from '../game/share';
import { t, useLang, type Key } from '../i18n';
import { useSave } from '../storage/store';

export default function History({ onBack }: { onBack: () => void }) {
  useLang();
  const s = useSave();
  return (
    <main className="screen">
      <Header title={t('history')} onBack={onBack} />
      {s.history.length === 0 ? (
        <p className="muted mt-10 text-center">{t('noGames')}</p>
      ) : (
        <ul className="grid gap-2">
          {s.history.slice(0, 100).map((g) => (
            <li key={g.id} className="card px-4 py-3">
              <div className="flex items-baseline justify-between">
                <span className="font-bold">{t(g.mode as Key)}{g.dailyKey ? ` · ${g.dailyKey}` : ''}</span>
                <span className="text-lg font-black tabular-nums">{g.score}</span>
              </div>
              <div className="muted mt-0.5 flex items-center justify-between text-xs">
                <time dateTime={new Date(g.ts).toISOString()}>{new Date(g.ts).toLocaleString()}</time>
                {g.delta !== undefined && (
                  <span className={`font-bold tabular-nums ${g.delta >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                    {g.delta >= 0 ? '+' : ''}{g.delta}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm" aria-label={`${g.correct}/${g.total}`}>{marksToEmoji(g.marks)}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
