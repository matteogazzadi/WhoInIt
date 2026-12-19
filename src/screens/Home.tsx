/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { useEffect, useState } from 'react';
import { DivisionBadge } from '../components/ui';
import { dailyKey, msToNextDaily } from '../game/daily';
import { t, useLang } from '../i18n';
import { promptInstall, useCanInstall } from '../lib/install';
import { useSave } from '../storage/store';
import type { Mode } from '../types';

export const AVATARS = ['🎬', '🍿', '🎭', '⭐', '🦸', '🧙', '🤖', '👽', '🦊', '🐼', '🦁', '🐙', '🎩', '👻', '🐉', '🚀'];

function fmt(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

export default function Home({ onPlay, onNav, onDailyResult }: {
  onPlay: (m: Mode) => void;
  onNav: (s: 'profile' | 'history' | 'settings') => void;
  onDailyResult: () => void;
}) {
  useLang();
  const s = useSave();
  const canInstall = useCanInstall();
  const key = dailyKey();
  const played = !!s.daily[key];
  const [left, setLeft] = useState(msToNextDaily());
  useEffect(() => {
    if (!played) return;
    const id = setInterval(() => setLeft(msToNextDaily()), 1000);
    return () => clearInterval(id);
  }, [played]);

  return (
    <main className="screen">
      <header className="flex items-center gap-3">
        <button className="card flex min-h-14 flex-1 items-center gap-3 px-3 text-left" onClick={() => onNav('profile')}>
          <span className="text-3xl" aria-hidden>{s.profile?.avatar}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-bold">{s.profile?.nickname}</span>
            <span className="muted block truncate text-xs tabular-nums">{t('rating')} {s.rating}</span>
          </span>
          <DivisionBadge division={s.division} />
        </button>
        <button className="btn btn-ghost !w-14 !p-0 text-xl" onClick={() => onNav('settings')} aria-label={t('settings')}>⚙️</button>
      </header>

      <section className="my-6 text-center">
        <h1 className="bg-gradient-to-r from-violet-500 to-amber-400 bg-clip-text text-5xl font-black tracking-tight text-transparent">Cast Clash</h1>
        <p className="muted mt-1">{t('tagline')}</p>
      </section>

      <nav className="flex flex-1 flex-col gap-3" aria-label={t('mode')}>
        <button className="btn btn-primary !min-h-20 flex-col !items-start !gap-0 text-left !text-lg" onClick={() => onPlay('ranked')}>
          <span>🏆 {t('ranked')}</span>
          <span className="text-sm font-medium opacity-80">{t('rankedD')}</span>
        </button>
        {played ? (
          <button className="card flex min-h-20 flex-col justify-center px-5 text-left" onClick={onDailyResult}>
            <span className="text-lg font-bold">📅 {t('daily')} ✓</span>
            <span className="muted text-sm tabular-nums">{t('dailyDone')} · {t('nextIn')} {fmt(left)}</span>
          </button>
        ) : (
          <button className="btn !min-h-20 flex-col !items-start !gap-0 bg-gradient-to-br from-amber-400 to-orange-500 text-left !text-lg text-slate-900" onClick={() => onPlay('daily')}>
            <span>📅 {t('daily')}</span>
            <span className="text-sm font-medium opacity-80">{t('dailyD')}</span>
          </button>
        )}
        <button className="btn btn-ghost !min-h-16 flex-col !items-start !gap-0 text-left !text-lg" onClick={() => onPlay('casual')}>
          <span>🎮 {t('casual')}</span>
          <span className="muted text-sm font-medium">{t('casualD')}</span>
        </button>
        <div className="mt-1 grid grid-cols-2 gap-3">
          <button className="btn btn-ghost" onClick={() => onNav('profile')}>👤 {t('profile')}</button>
          <button className="btn btn-ghost" onClick={() => onNav('history')}>🕘 {t('history')}</button>
        </div>
        {canInstall && <button className="btn btn-ghost" onClick={() => void promptInstall()}>📲 {t('install')}</button>}
      </nav>

      <footer className="muted mt-6 text-center text-xs leading-relaxed">
        <p>{t('tmdb')}</p>
        <p className="mt-1">© 2026 Matteo Gazzadi Poggioli</p>
      </footer>
    </main>
  );
}

export function Onboarding({ initial, onDone, onCancel }: {
  initial?: { nickname: string; avatar: string } | null;
  onDone: (p: { nickname: string; avatar: string }) => void;
  onCancel?: () => void;
}) {
  useLang();
  const [name, setName] = useState(initial?.nickname ?? '');
  const [avatar, setAvatar] = useState(initial?.avatar ?? AVATARS[0]!);
  const ok = name.trim().length >= 2;
  return (
    <main className="screen justify-center gap-5">
      <div className="text-center">
        <div className="text-6xl" aria-hidden>{avatar}</div>
        <h1 className="mt-2 text-3xl font-black">{initial ? t('edit') : t('welcome')}</h1>
        <p className="muted">{t('chooseName')}</p>
      </div>
      <label className="block">
        <span className="muted text-sm font-semibold">{t('nickname')}</span>
        <input
          className="card mt-1 w-full px-4 py-3 text-lg"
          value={name}
          maxLength={16}
          autoComplete="nickname"
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <fieldset>
        <legend className="muted mb-2 text-sm font-semibold">{t('avatar')}</legend>
        <div className="grid grid-cols-8 gap-1.5">
          {AVATARS.map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={a === avatar}
              aria-label={a}
              onClick={() => setAvatar(a)}
              className={`grid aspect-square place-items-center rounded-xl text-2xl ${a === avatar ? 'bg-violet-500/30 ring-2 ring-violet-500' : 'card'}`}
            >
              {a}
            </button>
          ))}
        </div>
      </fieldset>
      <button className="btn btn-primary" disabled={!ok} onClick={() => onDone({ nickname: name.trim(), avatar })}>
        {initial ? t('save') : t('start')}
      </button>
      {onCancel && <button className="btn btn-ghost" onClick={onCancel}>{t('back')}</button>}
    </main>
  );
}
