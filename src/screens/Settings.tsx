/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { useRef, useState } from 'react';
import { Header } from '../components/ui';
import { exportJson, parseImport } from '../game/progress';
import { setLang, t, useLang } from '../i18n';
import { promptInstall, useCanInstall } from '../lib/install';
import { getState, resetAll, setState, update, useSave } from '../storage/store';

export default function Settings({ onBack }: { onBack: () => void }) {
  useLang();
  const s = useSave();
  const canInstall = useCanInstall();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');

  const doExport = () => {
    const blob = new Blob([exportJson(getState())], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `cast-clash-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const doImport = async (f: File | undefined) => {
    if (!f) return;
    const data = parseImport(await f.text());
    if (!data) return setMsg(t('importFail'));
    if (!window.confirm(t('importConfirm'))) return;
    setState(data);
    setLang(data.settings.lang);
    setMsg(t('importOk'));
  };

  return (
    <main className="screen gap-4">
      <Header title={t('settings')} onBack={onBack} />
      <section className="card divide-y divide-slate-200 dark:divide-slate-700">
        <label className="flex min-h-14 items-center justify-between px-4">
          <span className="font-semibold">{t('vibration')}</span>
          <input
            type="checkbox"
            className="h-6 w-6 accent-violet-500"
            checked={s.settings.vibrate}
            onChange={(e) => update((x) => ({ ...x, settings: { ...x.settings, vibrate: e.target.checked } }))}
          />
        </label>
        <label className="flex min-h-14 items-center justify-between px-4">
          <span className="font-semibold">{t('language')}</span>
          <select
            className="rounded-lg bg-slate-200 px-3 py-2 dark:bg-slate-700"
            value={s.settings.lang}
            onChange={(e) => {
              const lang = e.target.value as 'auto' | 'it' | 'en';
              update((x) => ({ ...x, settings: { ...x.settings, lang } }));
              setLang(lang);
            }}
          >
            <option value="auto">{t('auto')}</option>
            <option value="it">Italiano</option>
            <option value="en">English</option>
          </select>
        </label>
      </section>

      <section className="grid gap-3">
        <button className="btn btn-ghost" onClick={doExport}>⬇️ {t('export')}</button>
        <button className="btn btn-ghost" onClick={() => file.current?.click()}>⬆️ {t('import')}</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { void doImport(e.target.files?.[0]); e.target.value = ''; }} />
        {canInstall && <button className="btn btn-ghost" onClick={() => void promptInstall()}>📲 {t('install')}</button>}
        <button
          className="btn !bg-red-600/15 !text-red-600 dark:!text-red-400"
          onClick={() => window.confirm(t('resetConfirm')) && resetAll()}
        >
          🗑️ {t('reset')}
        </button>
        <p role="status" className="muted h-5 text-center text-sm">{msg}</p>
      </section>

      <section className="muted mt-auto text-xs leading-relaxed">
        <h2 className="mb-1 text-sm font-bold">{t('credits')}</h2>
        <p>{t('tmdb')}</p>
        <p className="mt-1">{t('offline')} · © 2026 Matteo Gazzadi Poggioli. All rights reserved.</p>
      </section>
    </main>
  );
}
