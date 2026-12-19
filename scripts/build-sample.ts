/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
/**
 * Dataset di ESEMPIO (offline, senza TMDB) per sviluppo e test dell'interfaccia.
 * Le immagini sono SVG segnaposto che mostrano la risposta: NON è un dataset reale.
 */
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pickDistractors, type TitleInfo } from './lib/distractors';
import { hashString, mulberry32, shuffle } from '../src/game/prng';
import type { Difficulty, Question } from '../src/types';

// [titolo, anno, generi, tipo]
const T: [string, number, number[], 'movie' | 'tv'][] = [
  ['Titanic', 1997, [18, 10749], 'movie'], ['Il Padrino', 1972, [18, 80], 'movie'], ['Matrix', 1999, [28, 878], 'movie'],
  ['Pulp Fiction', 1994, [80, 53], 'movie'], ['Forrest Gump', 1994, [35, 18], 'movie'], ['Gladiatore', 1999, [28, 18], 'movie'],
  ['Inception', 2010, [28, 878], 'movie'], ['Il Cavaliere Oscuro', 2008, [28, 80], 'movie'], ['Fight Club', 1999, [18, 53], 'movie'],
  ['Jurassic Park', 1993, [12, 878], 'movie'], ['Il Signore degli Anelli', 2001, [12, 14], 'movie'], ['Avatar', 2009, [12, 878], 'movie'],
  ['Parasite', 2019, [53, 18], 'movie'], ['La La Land', 2016, [35, 10749], 'movie'], ['Joker', 2019, [80, 18], 'movie'],
  ['Interstellar', 2014, [12, 878], 'movie'], ['Shining', 1980, [27, 53], 'movie'], ['Alien', 1979, [27, 878], 'movie'],
  ['Blade Runner', 1982, [878, 53], 'movie'], ['Ritorno al Futuro', 1985, [12, 35], 'movie'], ['Il Silenzio degli Innocenti', 1991, [80, 53], 'movie'],
  ['Braveheart', 1995, [28, 18], 'movie'], ['Seven', 1995, [80, 53], 'movie'], ['Heat', 1995, [28, 80], 'movie'],
  ['Casablanca', 1942, [18, 10749], 'movie'], ['Quarto Potere', 1941, [18], 'movie'], ['Taxi Driver', 1976, [80, 18], 'movie'],
  ['Scarface', 1983, [80, 18], 'movie'], ['Rocky', 1976, [18], 'movie'], ['Ghostbusters', 1984, [35, 14], 'movie'],
  ['Breaking Bad', 2008, [18, 80], 'tv'], ['Il Trono di Spade', 2011, [10765, 18], 'tv'], ['Friends', 1994, [35], 'tv'],
  ['The Office', 2005, [35], 'tv'], ['Stranger Things', 2016, [10765, 18], 'tv'], ['The Crown', 2016, [18], 'tv'],
  ['Succession', 2018, [18], 'tv'], ['The Sopranos', 1999, [18, 80], 'tv'], ['Lost', 2004, [18, 9648], 'tv'],
  ['Dark', 2017, [9648, 10765], 'tv'], ['Chernobyl', 2019, [18], 'tv'], ['The Wire', 2002, [18, 80], 'tv'],
  ['Black Mirror', 2011, [18, 10765], 'tv'], ['Fargo', 1996, [80, 53], 'movie'], ['Gomorra', 2014, [18, 80], 'tv'],
  ['Dr. House', 2004, [18, 9648], 'tv'], ['Mad Men', 2007, [18], 'tv'], ['Narcos', 2015, [18, 80], 'tv'],
  ['Il Gattopardo', 1963, [18], 'movie'], ['La Vita è Bella', 1997, [35, 18], 'movie'], ['Nuovo Cinema Paradiso', 1988, [18], 'movie'],
  ['Skyfall', 2012, [28, 12], 'movie'], ['Top Gun', 1986, [28, 18], 'movie'], ['Terminator', 1984, [28, 878], 'movie'],
  ['Mamma Mia!', 2008, [35, 10749], 'movie'], ['Notting Hill', 1999, [35, 10749], 'movie'], ['Shrek', 2001, [16, 35], 'movie'],
  ['Toy Story', 1995, [16, 35], 'movie'], ['Il Re Leone', 1994, [16, 18], 'movie'], ['Dune', 2021, [878, 12], 'movie'],
  ['Oppenheimer', 2023, [18, 36], 'movie'], ['Barbie', 2023, [35, 12], 'movie'], ['Il Gladiatore II', 2024, [28, 18], 'movie'],
];

const OUT = path.resolve('public/data');
const SAMPLE = path.resolve('public/sample');
const infos: TitleInfo[] = T.map(([title, year, genres, type], i) => ({ key: `${type}:${i}`, type, title, genres, year }));
const tiers: [Difficulty, Question['tier']][] = [[1, 'lead'], [2, 'lead'], [3, 'support'], [4, 'minor'], [5, 'minor']];
const hue = (s: string) => hashString(s) % 360;

const svg = (title: string, n: number, diff: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 342 400">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue(title)} 60% 38%)"/><stop offset="1" stop-color="hsl(${(hue(title) + 70) % 360} 60% 18%)"/></linearGradient></defs>
<rect width="342" height="400" fill="url(#g)"/><circle cx="171" cy="150" r="62" fill="#ffffff22"/><path d="M61 400c0-86 49-132 110-132s110 46 110 132z" fill="#ffffff22"/>
<text x="171" y="330" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#fff" opacity=".85">DATI DI ESEMPIO · diff ${diff}</text>
<text x="171" y="358" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="700" fill="#fff">${title.replace(/&/g, '&amp;')}</text>
<text x="171" y="380" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#fff" opacity=".7">#${n}</text></svg>`;

await mkdir(OUT, { recursive: true });
await mkdir(SAMPLE, { recursive: true });
for (const f of await readdir(OUT)) if (/^questions-\d+\.json$/.test(f)) await rm(path.join(OUT, f));
for (const f of await readdir(SAMPLE)) await rm(path.join(SAMPLE, f));

const qs: Question[] = [];
for (let r = 0; r < 2; r++) {
  infos.forEach((info, i) => {
    const rng = mulberry32(hashString(`sample:${i}:${r}`));
    const wrong = pickDistractors(info, infos, { excludedKeys: new Set([info.key]), rng })!;
    const answers = shuffle([info.title, ...wrong.map((w) => w.title)], rng);
    const [diff, tier] = tiers[(i + r * 2) % 5]!;
    const n = r * T.length + i;
    qs.push({
      id: `s${String(n).padStart(3, '0')}`, p: 9000 + n, img: `sample:${n}`, imgKind: 'still',
      answers: answers as Question['answers'], correct: answers.indexOf(info.title) as 0 | 1 | 2 | 3,
      diff, tier, era: Math.floor(info.year / 10) * 10, type: info.type,
    });
  });
}
await Promise.all(qs.map((q, n) => writeFile(path.join(SAMPLE, `${n}.svg`), svg(answersTitle(q), n, q.diff))));
function answersTitle(q: Question) {
  return q.answers[q.correct];
}
await writeFile(path.join(OUT, 'questions-000.json'), JSON.stringify(qs));
await writeFile(
  path.join(OUT, 'manifest.json'),
  JSON.stringify({ version: 1, generatedAt: new Date().toISOString().slice(0, 10), total: qs.length, chunkSize: 400, chunks: ['questions-000.json'], sample: true }, null, 2),
);
console.log(`✓ ${qs.length} domande di esempio`);
