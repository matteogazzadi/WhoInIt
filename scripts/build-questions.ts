/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
/**
 * Genera il pool di domande da TMDB (SOLO in locale, mai nel browser).
 *   npm run build:questions -- --target 2400 --pool-pages 60 --titles 700
 * Richiede TMDB_API_KEY in .env (escluso da git).
 */
import 'dotenv/config';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createClient, type TmdbClient } from './lib/tmdb';
import { normalizeTitle, pickDistractors, type TitleInfo } from './lib/distractors';
import { hashString, mulberry32, shuffle } from '../src/game/prng';
import type { Difficulty, Question } from '../src/types';

const args = new Map<string, string>();
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i]!;
  if (a.startsWith('--')) args.set(a.slice(2), process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? 'true' : process.argv[++i]!);
}
const TARGET = Number(args.get('target') ?? 2400);
const POOL_PAGES = Number(args.get('pool-pages') ?? 60); // 20 titoli a pagina, per film e per serie
const SEED_TITLES = Number(args.get('titles') ?? 900); // titoli da cui pescare il cast
const CHUNK_SIZE = Number(args.get('chunk-size') ?? 400);
const MAX_PER_PERSON = 2;
const OUT = path.resolve('public/data');

const key = process.env.TMDB_API_KEY?.trim();
if (!key) {
  console.error('Manca TMDB_API_KEY. Copia .env.example in .env e inserisci la tua chiave.');
  process.exit(1);
}
const tmdb: TmdbClient = createClient(key, { useCache: args.get('no-cache') !== 'true' });

type Kind = 'movie' | 'tv';
interface RawTitle {
  id: number; title?: string; name?: string; original_title?: string; original_name?: string;
  original_language?: string; genre_ids?: number[]; release_date?: string; first_air_date?: string; vote_count?: number;
}
interface Credit extends RawTitle { media_type: Kind; order?: number; character?: string }
interface Tagged { file_path: string; image_type?: string; width: number; height: number; media_type: Kind; media: { id: number } }
interface Person {
  id: number; profile_path: string | null; adult?: boolean;
  combined_credits: { cast: Credit[]; crew: Credit[] };
  tagged_images?: { results: Tagged[] };
}

const yearOf = (t: RawTitle) => Number((t.release_date || t.first_air_date || '0').slice(0, 4)) || 0;
const keyOf = (kind: Kind, id: number) => `${kind}:${id}`;
const bad = (s?: string) => !s || !s.trim();

/** Italiano se disponibile; altrimenti inglese; altrimenti titolo originale. */
function resolveTitle(it: RawTitle | undefined, en: RawTitle | undefined): string {
  const pick = (t?: RawTitle) => (t?.title ?? t?.name ?? '').trim();
  const orig = (t?: RawTitle) => (t?.original_title ?? t?.original_name ?? '').trim();
  const itT = pick(it);
  const enT = pick(en);
  // con language=it-IT, TMDB senza traduzione restituisce spesso il titolo originale: preferisci l'inglese se l'originale non è latino/inglese
  if (itT && !(orig(it) === itT && it?.original_language !== 'it' && it?.original_language !== 'en' && enT)) return itT;
  return enT || itT || orig(it) || orig(en);
}

function difficultyOf(order: number): { diff: Difficulty; tier: Question['tier'] } {
  if (order <= 1) return { diff: 1, tier: 'lead' };
  if (order <= 3) return { diff: 2, tier: 'lead' };
  if (order <= 9) return { diff: 3, tier: 'support' };
  if (order <= 19) return { diff: 4, tier: 'minor' };
  return { diff: 5, tier: 'minor' };
}

const NON_ACTING_GENRES = new Set([99, 10763, 10764, 10767]); // doc, news, reality, talk
function isActingCredit(c: Credit): boolean {
  if (typeof c.order !== 'number') return false;
  if ((c.genre_ids ?? []).some((g) => NON_ACTING_GENRES.has(g))) return false;
  if (/\b(self|himself|herself|themselves|archive|uncredited)\b/i.test(c.character ?? '')) return false;
  return (c.vote_count ?? 0) >= 40;
}

async function collectPool(): Promise<Map<string, TitleInfo & { votes: number }>> {
  console.log(`› Pool titoli (${POOL_PAGES} pagine x film/serie x it+en)…`);
  const pool = new Map<string, TitleInfo & { votes: number }>();
  for (const kind of ['movie', 'tv'] as Kind[]) {
    const pages = Array.from({ length: POOL_PAGES }, (_, i) => i + 1);
    const res = await Promise.all(
      pages.map(async (page) => {
        const base = { sort_by: 'vote_count.desc', include_adult: false, page, 'vote_count.gte': 300 };
        const [it, en] = await Promise.all([
          tmdb.get<{ results: RawTitle[] }>(`/discover/${kind}`, { ...base, language: 'it-IT' }).catch(() => ({ results: [] })),
          tmdb.get<{ results: RawTitle[] }>(`/discover/${kind}`, { ...base, language: 'en-US' }).catch(() => ({ results: [] })),
        ]);
        return it.results.map((r) => ({ r, en: en.results.find((x) => x.id === r.id) }));
      }),
    );
    for (const { r, en } of res.flat()) {
      const title = resolveTitle(r, en);
      if (bad(title)) continue;
      pool.set(keyOf(kind, r.id), { key: keyOf(kind, r.id), type: kind, title, genres: r.genre_ids ?? [], year: yearOf(r), votes: r.vote_count ?? 0 });
    }
  }
  console.log(`  ${pool.size} titoli nel pool`);
  return pool;
}

interface Seed { personId: number; kind: Kind; mediaId: number; order: number }

async function collectSeeds(pool: Map<string, TitleInfo & { votes: number }>): Promise<Seed[]> {
  const titles = [...pool.values()].sort((a, b) => b.votes - a.votes).slice(0, SEED_TITLES);
  console.log(`› Cast di ${titles.length} titoli…`);
  const rng = mulberry32(hashString('seeds'));
  const seeds: Seed[] = [];
  await Promise.all(
    titles.map(async (t) => {
      const id = Number(t.key.split(':')[1]);
      const url = t.type === 'movie' ? `/movie/${id}/credits` : `/tv/${id}/aggregate_credits`;
      const data = await tmdb.get<{ cast: { id: number; profile_path: string | null; order?: number; roles?: { order?: number }[] }[] }>(url).catch(() => null);
      if (!data) return;
      const withPhoto = data.cast
        .filter((c) => c.profile_path)
        .map((c) => ({ id: c.id, order: c.order ?? c.roles?.[0]?.order }))
        .filter((c): c is { id: number; order: number } => typeof c.order === 'number');
      // un paio di persone per fascia, per bilanciare le difficoltà
      const bands: [number, number][] = [[0, 3], [4, 9], [10, 19], [20, 60]];
      for (const [lo, hi] of bands) {
        const inBand = shuffle(withPhoto.filter((c) => c.order >= lo && c.order <= hi), rng).slice(0, 1);
        for (const c of inBand) seeds.push({ personId: c.id, kind: t.type, mediaId: id, order: c.order });
      }
    }),
  );
  console.log(`  ${seeds.length} candidati (persona, titolo)`);
  return seeds;
}

async function main() {
  const pool = await collectPool();
  const poolList = [...pool.values()];
  const seeds = shuffle(await collectSeeds(pool), mulberry32(hashString('order')));

  const perPerson = new Map<number, number>();
  const questions: Question[] = [];
  const diffCount = [0, 0, 0, 0, 0, 0];
  const perDiffCap = Math.ceil((TARGET / 5) * 1.15);
  let done = 0;

  console.log('› Persone e domande…');
  for (let i = 0; i < seeds.length && questions.length < TARGET; i += 12) {
    const batch = seeds.slice(i, i + 12).filter((s) => (perPerson.get(s.personId) ?? 0) < MAX_PER_PERSON);
    const built = await Promise.all(batch.map((s) => buildQuestion(s, poolList)));
    for (let j = 0; j < batch.length; j++) {
      const q = built[j];
      const s = batch[j]!;
      if (!q || questions.length >= TARGET) continue;
      if ((perPerson.get(s.personId) ?? 0) >= MAX_PER_PERSON) continue;
      if (diffCount[q.diff]! >= perDiffCap) continue;
      if (questions.some((x) => x.id === q.id)) continue;
      perPerson.set(s.personId, (perPerson.get(s.personId) ?? 0) + 1);
      diffCount[q.diff]!++;
      questions.push(q);
    }
    done = i + batch.length;
    process.stdout.write(`\r  ${questions.length}/${TARGET} domande (${done}/${seeds.length} candidati)`);
  }
  process.stdout.write('\n');

  if (questions.length < 2000) console.warn(`⚠ Solo ${questions.length} domande: aumenta --titles / --pool-pages.`);
  await write(shuffle(questions, mulberry32(hashString('final'))));
  console.log(`✓ ${questions.length} domande. Distribuzione difficoltà: ${diffCount.slice(1).join(' / ')}`);
}

const personCache = new Map<number, Promise<Person | null>>();
function getPerson(id: number): Promise<Person | null> {
  let p = personCache.get(id);
  if (!p) {
    p = tmdb
      .get<Person>(`/person/${id}`, { language: 'it-IT', append_to_response: 'combined_credits,tagged_images' })
      .catch(() => null);
    personCache.set(id, p);
  }
  return p;
}

async function buildQuestion(seed: Seed, pool: (TitleInfo & { votes: number })[]): Promise<Question | null> {
  const person = await getPerson(seed.personId);
  if (!person || !person.profile_path || person.adult) return null;

  const cast = person.combined_credits.cast;
  const credit = cast.find((c) => c.media_type === seed.kind && c.id === seed.mediaId && isActingCredit(c));
  if (!credit) return null;

  const inPool = pool.find((p) => p.key === keyOf(seed.kind, seed.mediaId));
  const en = inPool ? undefined : await tmdb
    .get<RawTitle>(`/${seed.kind}/${seed.mediaId}`, { language: 'en-US' }).catch(() => undefined);
  const title = inPool?.title ?? resolveTitle(credit, en);
  if (bad(title)) return null;

  // foto di scena (tagged_images) se esiste per QUESTO titolo, altrimenti ritratto
  const still = (person.tagged_images?.results ?? []).find(
    (t) => t.media_type === seed.kind && t.media?.id === seed.mediaId && (t.image_type === 'still' || t.image_type === 'backdrop') && t.width >= 500,
  );
  const img = still?.file_path ?? person.profile_path;

  const correctInfo: TitleInfo = {
    key: keyOf(seed.kind, seed.mediaId), type: seed.kind, title, genres: credit.genre_ids ?? [], year: yearOf(credit),
  };
  // TUTTI i crediti della persona (cast + crew) sono vietati come distrattori
  const all = [...cast, ...person.combined_credits.crew];
  const excludedKeys = new Set(all.map((c) => keyOf(c.media_type, c.id)));
  const excludedTitles = new Set(
    all.flatMap((c) => [c.title, c.name, c.original_title, c.original_name]).filter((x): x is string => !!x).map(normalizeTitle),
  );
  const rng = mulberry32(hashString(`q:${seed.personId}:${correctInfo.key}`));
  const wrong = pickDistractors(correctInfo, pool, { excludedKeys, excludedTitles, rng });
  if (!wrong) return null;

  const answers = shuffle([title, ...wrong.map((w) => w.title)], rng);
  const correct = answers.indexOf(title) as 0 | 1 | 2 | 3;
  const { diff, tier } = difficultyOf(seed.order);
  return {
    id: `p${seed.personId}${seed.kind[0]}${seed.mediaId}`,
    p: seed.personId,
    img,
    imgKind: still ? 'still' : 'portrait',
    answers: answers as Question['answers'],
    correct,
    diff,
    tier,
    era: Math.floor((correctInfo.year || 2000) / 10) * 10,
    type: seed.kind,
  };
}

async function write(qs: Question[]) {
  await mkdir(OUT, { recursive: true });
  for (const f of await readdir(OUT)) if (/^questions-\d+\.json$/.test(f)) await rm(path.join(OUT, f));
  const chunks: string[] = [];
  for (let i = 0; i < qs.length; i += CHUNK_SIZE) {
    const name = `questions-${String(chunks.length).padStart(3, '0')}.json`;
    await writeFile(path.join(OUT, name), JSON.stringify(qs.slice(i, i + CHUNK_SIZE)));
    chunks.push(name);
  }
  await writeFile(
    path.join(OUT, 'manifest.json'),
    JSON.stringify({ version: 1, generatedAt: new Date().toISOString().slice(0, 10), total: qs.length, chunkSize: CHUNK_SIZE, chunks }, null, 2),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
