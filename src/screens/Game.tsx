/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { BlurImage } from '../components/ui';
import { loadPool } from '../data/loader';
import { dailyKey, pickDaily } from '../game/daily';
import { pickGame } from '../game/picker';
import { QUESTIONS_PER_GAME, TIME_LIMIT, scoreAnswer } from '../game/scoring';
import { t, useLang } from '../i18n';
import { HAPTIC_KO, HAPTIC_OK, vibrate } from '../lib/haptics';
import { imgUrl, preload } from '../lib/img';
import { getState } from '../storage/store';
import type { AnswerResult, Mode, Question } from '../types';

export interface GameOutcome {
  answers: AnswerResult[];
  questions: Question[];
  sample: boolean;
}
const REVEAL_MS = 1400;

export default function Game({ mode, onDone, onQuit }: { mode: Mode; onDone: (o: GameOutcome) => void; onQuit: () => void }) {
  useLang();
  const [st, setSt] = useState<{ s: 'loading' } | { s: 'error' } | { s: 'ready'; qs: Question[]; sample: boolean }>({ s: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let off = false;
    setSt({ s: 'loading' });
    loadPool()
      .then(async (pool) => {
        const qs = mode === 'daily' ? pickDaily(pool.questions, dailyKey()) : pickGame(pool.questions, Math.random, new Set(getState().seen));
        if (qs.length === 0) throw new Error('empty');
        await preload(imgUrl(qs[0]!.img)); // il timer parte solo a foto caricata
        if (!off) setSt({ s: 'ready', qs, sample: pool.sample });
      })
      .catch(() => !off && setSt({ s: 'error' }));
    return () => {
      off = true;
    };
  }, [mode, attempt]);

  if (st.s === 'loading')
    return (
      <main className="screen items-center justify-center" role="status">
        <p className="muted animate-shimmer">{t('loading')}</p>
      </main>
    );
  if (st.s === 'error')
    return (
      <main className="screen items-center justify-center gap-4 text-center">
        <p>{t('loadError')}</p>
        <button className="btn btn-primary" onClick={() => setAttempt((a) => a + 1)}>{t('retry')}</button>
        <button className="btn btn-ghost" onClick={onQuit}>{t('home')}</button>
      </main>
    );
  return <Play qs={st.qs} sample={st.sample} onDone={onDone} onQuit={onQuit} />;
}

function Play({ qs, sample, onDone, onQuit }: { qs: Question[]; sample: boolean; onDone: (o: GameOutcome) => void; onQuit: () => void }) {
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<'wait' | 'play' | 'reveal'>('wait');
  const [chosen, setChosen] = useState(-1);
  const [score, setScore] = useState(0);
  const [lastPts, setLastPts] = useState(0);
  const results = useRef<AnswerResult[]>([]);
  const startAt = useRef(0);
  const lock = useRef(true);
  const bar = useRef<HTMLDivElement>(null);
  const secs = useRef<HTMLSpanElement>(null);
  const timers = useRef<number[]>([]);
  const q = qs[i]!;
  const url = imgUrl(q.img);

  // prepara la domanda: attende la foto, poi avvia il timer e precarica la successiva
  useEffect(() => {
    let off = false;
    lock.current = true;
    setPhase('wait');
    setChosen(-1);
    if (bar.current) {
      bar.current.style.transform = 'scaleX(1)';
      bar.current.dataset.low = '0';
    }
    void preload(url).then(() => {
      if (off) return;
      startAt.current = performance.now();
      lock.current = false;
      setPhase('play');
      const next = qs[i + 1];
      if (next) void preload(imgUrl(next.img));
    });
    return () => {
      off = true;
    };
  }, [i, url, qs]);

  const answer = useCallback(
    (idx: number) => {
      if (lock.current) return;
      lock.current = true;
      const ms = Math.min(TIME_LIMIT * 1000, performance.now() - startAt.current);
      const ok = idx === q.correct;
      const points = scoreAnswer(ok, (TIME_LIMIT * 1000 - ms) / 1000);
      results.current.push({ qid: q.id, diff: q.diff, ok, timeout: idx < 0, ms, points, chosen: idx });
      const enabled = getState().settings.vibrate;
      vibrate(ok ? HAPTIC_OK : HAPTIC_KO, enabled);
      setScore((s) => s + points);
      setLastPts(points);
      setChosen(idx);
      setPhase('reveal');
      timers.current.push(
        window.setTimeout(() => {
          if (i + 1 < qs.length) setI(i + 1);
          else onDone({ answers: results.current, questions: qs, sample });
        }, REVEAL_MS),
      );
    },
    [i, q, qs, onDone, sample],
  );
  const answerRef = useRef(answer);
  answerRef.current = answer;

  // timer a rAF: aggiorna barra e secondi senza ri-renderizzare React
  useEffect(() => {
    if (phase !== 'play') return;
    let raf = 0;
    const tick = () => {
      const left = Math.max(0, TIME_LIMIT - (performance.now() - startAt.current) / 1000);
      if (bar.current) {
        bar.current.style.transform = `scaleX(${left / TIME_LIMIT})`;
        bar.current.dataset.low = left <= 3 ? '1' : '0';
      }
      if (secs.current) secs.current.textContent = String(Math.ceil(left));
      if (left <= 0) return answerRef.current(-1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= 4) answerRef.current(n - 1);
    };
    window.addEventListener('keydown', onKey);
    const ts = timers.current;
    return () => {
      window.removeEventListener('keydown', onKey);
      ts.forEach(clearTimeout);
    };
  }, []);

  const revealed = phase === 'reveal';
  return (
    <main
      className="mx-auto flex h-dvh max-w-md flex-col gap-2 overflow-hidden px-3"
      style={{
        paddingTop: 'max(env(safe-area-inset-top), 0.5rem)',
        paddingBottom: 'max(env(safe-area-inset-bottom), 0.75rem)',
      }}
    >
      <header className="flex items-center gap-2">
        <button
          className="btn btn-ghost !min-h-11 !w-11 !p-0"
          onClick={() => window.confirm(t('quitConfirm')) && onQuit()}
          aria-label={t('quit')}
        >
          ✕
        </button>
        <p className="flex-1 text-center text-sm font-bold tabular-nums">
          {t('question')} {i + 1}/{QUESTIONS_PER_GAME}
        </p>
        <p className="min-w-16 text-right text-sm font-bold tabular-nums" aria-label={t('score')}>⭐ {score}</p>
      </header>

      <div className="flex items-center gap-2">
        <div
          className="h-3 flex-1 overflow-hidden rounded-full bg-slate-300/60 dark:bg-slate-700/70"
          role="progressbar"
          aria-label="Timer"
          aria-valuemin={0}
          aria-valuemax={TIME_LIMIT}
        >
          <div ref={bar} className="timer-bar h-full w-full rounded-full" />
        </div>
        <span ref={secs} className="w-6 text-right text-sm font-bold tabular-nums" aria-hidden>{TIME_LIMIT}</span>
      </div>

      <div className="relative min-h-0 flex-1">
        <BlurImage key={q.id} src={url} alt={t('photoAlt')} className="h-full w-full rounded-3xl" />
        {sample && <p className="absolute inset-x-2 top-2 rounded-lg bg-black/60 px-2 py-1 text-center text-[11px] text-white">{t('sampleBanner')}</p>}
        <div aria-live="assertive" className="absolute inset-x-0 bottom-3 flex justify-center">
          {revealed && (
            <p className={`animate-pop rounded-full px-5 py-2 text-base font-black text-white shadow-lg ${chosen === q.correct ? 'bg-green-600' : 'bg-red-600'}`}>
              {chosen < 0 ? t('timeUp') : chosen === q.correct ? `${t('right')} +${lastPts}` : t('wrong')}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-2" role="group" aria-label="Risposte">
        {q.answers.map((a, idx) => {
          const isCorrect = idx === q.correct;
          const isChosen = idx === chosen;
          const cls = !revealed
            ? 'bg-white text-slate-900 border-slate-300 active:bg-violet-100 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-600 dark:active:bg-slate-700'
            : isCorrect
              ? 'bg-green-600 text-white border-green-600'
              : isChosen
                ? 'bg-red-600 text-white border-red-600'
                : 'bg-white/60 text-slate-500 border-slate-200 dark:bg-slate-800/50 dark:text-slate-500 dark:border-slate-700';
          return (
            <button
              key={idx}
              disabled={phase !== 'play'}
              onClick={() => answer(idx)}
              className={`min-h-14 rounded-2xl border-2 px-4 py-2 text-left text-[15px] font-semibold leading-tight transition-colors ${cls}`}
              aria-label={`${idx + 1}. ${a}${revealed && isCorrect ? ' ✓' : ''}`}
            >
              <span className="line-clamp-2">{a}</span>
            </button>
          );
        })}
      </div>
    </main>
  );
}
