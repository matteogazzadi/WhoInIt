/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { DivisionBadge, DivisionBar, Header, Stat } from '../components/ui';
import { daysLeftInSeason } from '../game/rating';
import { t, useLang } from '../i18n';
import { useSave } from '../storage/store';

export default function Profile({ onBack, onEdit }: { onBack: () => void; onEdit: () => void }) {
  useLang();
  const s = useSave();
  const tt = s.totals;
  const acc = tt.answered ? Math.round((tt.correct / tt.answered) * 100) : 0;
  const avg = tt.answered ? (tt.timeMs / tt.answered / 1000).toFixed(1) : '–';
  return (
    <main className="screen gap-4">
      <Header title={t('profile')} onBack={onBack} />
      <section className="card flex items-center gap-4 p-4">
        <span className="text-5xl" aria-hidden>{s.profile?.avatar}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xl font-extrabold">{s.profile?.nickname}</p>
          <button className="text-sm font-semibold text-violet-500 underline" onClick={onEdit}>{t('edit')}</button>
        </div>
      </section>

      <section className="card p-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="muted text-xs">{t('rating')}</p>
            <p className="text-4xl font-black tabular-nums">{s.rating}</p>
          </div>
          <DivisionBadge division={s.division} size="lg" />
        </div>
        <div className="mt-3"><DivisionBar rating={s.rating} division={s.division} /></div>
        <p className="muted mt-2 text-xs">{t('season')} {s.season} · {daysLeftInSeason(new Date())} {t('daysLeft')}</p>
      </section>

      <section aria-label={t('stats')} className="grid grid-cols-2 gap-3">
        <Stat label={t('games')} value={tt.games} />
        <Stat label={t('accuracy')} value={`${acc}%`} />
        <Stat label={t('avgTime')} value={avg === '–' ? avg : `${avg}s`} />
        <Stat label={t('bestScore')} value={tt.bestScore} />
        <Stat label={t('bestStreak')} value={tt.bestStreak} />
        <Stat label={t('peakRating')} value={tt.peakRating} />
        <Stat label={t('dailyStreak')} value={`${tt.dailyStreak} (max ${tt.bestDailyStreak})`} />
        <Stat label={t('answered')} value={tt.answered} />
      </section>

      {s.seasons.length > 0 && (
        <section>
          <h2 className="mb-2 font-bold">{t('pastSeasons')}</h2>
          <ul className="grid gap-2">
            {s.seasons.map((x) => (
              <li key={x.season} className="card flex items-center justify-between px-4 py-2 text-sm">
                <span className="font-semibold">{x.season}</span>
                <span className="tabular-nums">{x.rating}</span>
                <DivisionBadge division={x.division} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
