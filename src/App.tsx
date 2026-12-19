/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Spinner } from './components/ui';
import { dailyKey } from './game/daily';
import { ratingDelta } from './game/rating';
import type { GameRecord } from './game/progress';
import { t, useLang } from './i18n';
import { getState, recordGame, update, useSave } from './storage/store';
import Home, { Onboarding } from './screens/Home';
import type { GameOutcome } from './screens/Game';
import type { Mode } from './types';

const Game = lazy(() => import('./screens/Game'));
const Result = lazy(() => import('./screens/Result'));
const Profile = lazy(() => import('./screens/Profile'));
const History = lazy(() => import('./screens/History'));
const Settings = lazy(() => import('./screens/Settings'));

type Screen =
  | { n: 'home' }
  | { n: 'game'; mode: Mode; k: number }
  | { n: 'result'; rec: GameRecord }
  | { n: 'profile' }
  | { n: 'edit' }
  | { n: 'history' }
  | { n: 'settings' };

export default function App() {
  useLang();
  const save = useSave();
  const [screen, setScreen] = useState<Screen>({ n: 'home' });

  const go = useCallback((s: Screen) => {
    history.pushState(null, '');
    setScreen(s);
  }, []);
  const home = useCallback(() => setScreen({ n: 'home' }), []);
  useEffect(() => {
    const f = () => setScreen({ n: 'home' });
    window.addEventListener('popstate', f);
    return () => window.removeEventListener('popstate', f);
  }, []);

  const finish = useCallback((o: GameOutcome, mode: Mode) => {
    const st = getState();
    const a = o.answers;
    const correct = a.filter((x) => x.ok).length;
    const rec: GameRecord = {
      id: `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      ts: Date.now(),
      mode,
      score: a.reduce((s, x) => s + x.points, 0),
      correct,
      total: a.length,
      avgMs: a.length ? Math.round(a.reduce((s, x) => s + x.ms, 0) / a.length) : 0,
      marks: a.map((x) => (x.ok ? 'c' : x.timeout ? 't' : 'w')).join(''),
      season: st.season,
      dailyKey: mode === 'daily' ? dailyKey() : undefined,
      delta: mode === 'ranked' ? ratingDelta(st.rating, a.map((x) => ({ diff: x.diff, correct: x.ok }))) : undefined,
    };
    const saved = recordGame(rec, o.questions.map((q) => q.id));
    setScreen({ n: 'result', rec: saved });
  }, []);

  if (!save.profile || screen.n === 'edit') {
    return (
      <Onboarding
        initial={save.profile}
        onCancel={save.profile ? home : undefined}
        onDone={(p) => {
          update((s) => ({ ...s, profile: p }));
          home();
        }}
      />
    );
  }

  return (
    <Suspense fallback={<Spinner label={t('loading')} />}>
      {screen.n === 'home' && (
        <Home
          onPlay={(m) => {
            if (m === 'daily' && save.daily[dailyKey()]) return;
            go({ n: 'game', mode: m, k: Date.now() });
          }}
          onNav={(n) => go({ n })}
          onDailyResult={() => {
            const rec = save.daily[dailyKey()];
            if (rec) go({ n: 'result', rec });
          }}
        />
      )}
      {screen.n === 'game' && <Game key={screen.k} mode={screen.mode} onDone={(o) => finish(o, (screen as { mode: Mode }).mode)} onQuit={home} />}
      {screen.n === 'result' && <Result rec={screen.rec} onHome={home} onAgain={(m) => go({ n: 'game', mode: m, k: Date.now() })} />}
      {screen.n === 'profile' && <Profile onBack={home} onEdit={() => go({ n: 'edit' })} />}
      {screen.n === 'history' && <History onBack={home} />}
      {screen.n === 'settings' && <Settings onBack={home} />}
    </Suspense>
  );
}
