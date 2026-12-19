/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const API = 'https://api.themoviedb.org/3';
const CACHE_DIR = path.resolve('.cache/tmdb');

export interface TmdbClient {
  get<T>(endpoint: string, params?: Record<string, string | number | boolean>): Promise<T>;
}

/** Client minimale: concorrenza limitata, retry su 429/5xx, cache su disco (.cache/, in .gitignore). */
export function createClient(apiKey: string, opts: { concurrency?: number; useCache?: boolean } = {}): TmdbClient {
  const isBearer = apiKey.length > 40;
  const concurrency = opts.concurrency ?? 8;
  const useCache = opts.useCache ?? true;
  let active = 0;
  const queue: (() => void)[] = [];

  const acquire = () =>
    new Promise<void>((res) => {
      const go = () => (active++, res());
      active < concurrency ? go() : queue.push(go);
    });
  const release = () => {
    active--;
    queue.shift()?.();
  };

  async function get<T>(endpoint: string, params: Record<string, string | number | boolean> = {}): Promise<T> {
    const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
    qs.sort();
    const cacheKey = createHash('sha1').update(`${endpoint}?${qs}`).digest('hex');
    const file = path.join(CACHE_DIR, `${cacheKey}.json`);
    if (useCache) {
      try {
        return JSON.parse(await readFile(file, 'utf8')) as T;
      } catch {
        /* cache miss */
      }
    }
    if (!isBearer) qs.set('api_key', apiKey);
    const url = `${API}${endpoint}?${qs}`;
    const headers: Record<string, string> = isBearer ? { Authorization: `Bearer ${apiKey}` } : {};

    await acquire();
    try {
      for (let attempt = 0; ; attempt++) {
        let res: Response | null = null;
        try {
          res = await fetch(url, { headers });
        } catch (e) {
          if (attempt >= 5) throw e;
        }
        if (res?.ok) {
          const text = await res.text();
          if (useCache) {
            await mkdir(CACHE_DIR, { recursive: true });
            await writeFile(file, text);
          }
          return JSON.parse(text) as T;
        }
        if (res && res.status !== 429 && res.status < 500) {
          throw new Error(`TMDB ${res.status} su ${endpoint}`);
        }
        if (attempt >= 5) throw new Error(`TMDB: troppi tentativi su ${endpoint}`);
        const retryAfter = Number(res?.headers.get('retry-after')) || 0;
        await new Promise((r) => setTimeout(r, Math.max(retryAfter * 1000, 500 * 2 ** attempt)));
      }
    } finally {
      release();
    }
  }
  return { get };
}
