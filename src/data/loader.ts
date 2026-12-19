/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import type { DataManifest, Question } from '../types';

export interface Pool {
  questions: Question[];
  sample: boolean;
}
let cached: Promise<Pool> | null = null;

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return (await r.json()) as T;
}

/** Carica manifest e chunk (in parallelo). Sono precache dal service worker: funziona offline. */
export function loadPool(): Promise<Pool> {
  if (!cached) {
    const base = `${import.meta.env.BASE_URL}data/`;
    cached = (async () => {
      const m = await getJson<DataManifest>(`${base}manifest.json`);
      const chunks = await Promise.all(m.chunks.map((c) => getJson<Question[]>(`${base}${c}`)));
      return { questions: chunks.flat(), sample: !!m.sample };
    })();
    cached.catch(() => (cached = null));
  }
  return cached;
}
