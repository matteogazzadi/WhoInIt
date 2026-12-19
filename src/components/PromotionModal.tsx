/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { useEffect, useRef } from 'react';
import { DivisionBadge, DIV_STYLE } from './ui';
import { t } from '../i18n';
import { divisionChange, type Division } from '../game/rating';

export function PromotionModal({ from, to, onClose }: { from: Division; to: Division; onClose: () => void }) {
  const up = divisionChange(from, to) === 'up';
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => btn.current?.focus(), []);
  const color = DIV_STYLE[to].color;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-6" role="dialog" aria-modal="true" aria-labelledby="promo-title">
      <div className="card animate-pop w-full max-w-sm p-6 text-center" style={{ ['--glow' as string]: color + '88' }}>
        <div className={`mx-auto grid h-28 w-28 place-items-center rounded-full text-6xl ${up ? 'animate-glow' : ''}`} style={{ background: color + '22' }}>
          <span className={up ? 'animate-rise' : 'grayscale animate-rise'} aria-hidden>
            {up ? DIV_STYLE[to].emoji : '⬇️'}
          </span>
        </div>
        <h2 id="promo-title" className="mt-4 text-3xl font-black">
          {up ? t('promoted') : t('demoted')}
        </h2>
        <p className="muted mt-1">{up ? t('promotedTo') : t('demotedTo')}</p>
        <div className="mt-3 flex items-center justify-center gap-2">
          <DivisionBadge division={from} />
          <span aria-hidden>→</span>
          <DivisionBadge division={to} size="lg" />
        </div>
        <button ref={btn} className="btn btn-primary mt-6 w-full" onClick={onClose}>
          {t('continue')}
        </button>
      </div>
    </div>
  );
}
