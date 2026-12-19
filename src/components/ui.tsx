/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { DIVISIONS, divisionProgress, type Division } from '../game/rating';
import { t, type Key } from '../i18n';

export const DIV_STYLE: Record<Division, { emoji: string; color: string }> = {
  bronze: { emoji: '🥉', color: '#cd7f32' },
  silver: { emoji: '🥈', color: '#b4bcc8' },
  gold: { emoji: '🥇', color: '#f5b82e' },
  platinum: { emoji: '💠', color: '#2dd4bf' },
  diamond: { emoji: '💎', color: '#60a5fa' },
};

export function DivisionBadge({ division, size = 'md' }: { division: Division; size?: 'md' | 'lg' }) {
  const s = DIV_STYLE[division];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full font-bold ${size === 'lg' ? 'px-4 py-2 text-xl' : 'px-3 py-1 text-sm'}`}
      style={{
        background: s.color + '26',
        color: `color-mix(in srgb, ${s.color} 55%, var(--badge-ink))`,
        border: `1px solid ${s.color}88`,
      }}
    >
      <span aria-hidden>{s.emoji}</span>
      {t(division as Key)}
    </span>
  );
}

export function DivisionBar({ rating, division }: { rating: number; division: Division }) {
  const p = divisionProgress(rating, division);
  const color = DIV_STYLE[division].color;
  return (
    <div>
      <div
        className="h-2.5 overflow-hidden rounded-full bg-slate-300/50 dark:bg-slate-700/60"
        role="progressbar"
        aria-valuenow={Math.round(p.pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={t('rating')}
      >
        <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${p.pct}%`, background: color }} />
      </div>
      <p className="muted mt-1 text-xs">
        {p.next ? `${p.toNext} ${t('toNext')} (${t(p.next as Key)})` : DIVISIONS[DIVISIONS.length - 1]!.id === division ? '👑' : ''}
      </p>
    </div>
  );
}

export function Header({ title, onBack, right }: { title: string; onBack: () => void; right?: ReactNode }) {
  return (
    <header className="mb-3 flex items-center gap-2">
      <button className="btn btn-ghost !min-h-12 !w-12 !p-0 text-xl" onClick={onBack} aria-label={t('back')}>
        ←
      </button>
      <h1 className="flex-1 truncate text-xl font-extrabold">{title}</h1>
      {right}
    </header>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="card p-3">
      <div className="text-2xl font-extrabold tabular-nums">{value}</div>
      <div className="muted text-xs">{label}</div>
    </div>
  );
}

/** Immagine con placeholder sfocato (gradiente + blur) e dissolvenza al caricamento. */
export function BlurImage({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const [ok, setOk] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    setOk(!!ref.current?.complete && ref.current.naturalWidth > 0);
  }, [src]);
  return (
    <div className={`relative overflow-hidden bg-slate-300 dark:bg-slate-800 ${className}`}>
      <div
        aria-hidden
        className={`absolute inset-0 scale-110 bg-gradient-to-br from-violet-500/40 via-slate-500/30 to-amber-400/40 blur-2xl transition-opacity duration-300 ${ok ? 'opacity-0' : 'animate-shimmer'}`}
      />
      <img
        ref={ref}
        src={src}
        alt={alt}
        decoding="async"
        draggable={false}
        referrerPolicy="no-referrer"
        onLoad={() => setOk(true)}
        onError={() => setOk(true)}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${ok ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}

export function Spinner({ label }: { label: string }) {
  return (
    <div className="grid min-h-dvh place-items-center" role="status">
      <p className="muted animate-shimmer text-sm">{label}</p>
    </div>
  );
}
