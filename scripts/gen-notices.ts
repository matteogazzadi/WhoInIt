/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const pkg = JSON.parse(await readFile('package.json', 'utf8')) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
const lock = JSON.parse(await readFile('package-lock.json', 'utf8')) as { packages: Record<string, { version?: string; license?: string; dev?: boolean }> };
const STRONG = /(^|[^L])GPL|AGPL|SSPL|EUPL|CC-BY-SA/; // vietate
const WEAK = /LGPL|MPL/; // copyleft debole: ammesso solo in tool di build, mai nel bundle

const rows: string[] = [];
const bad: string[] = [];
const weak: string[] = [];
for (const [p, info] of Object.entries(lock.packages)) {
  if (!p.startsWith('node_modules/')) continue;
  const name = p.replace(/^.*node_modules\//, '');
  let lic = info.license;
  if (!lic) {
    try {
      const j = JSON.parse(await readFile(path.join(p, 'package.json'), 'utf8')) as { license?: string };
      lic = j.license;
    } catch { /* ignora */ }
  }
  lic ||= 'UNKNOWN';
  rows.push(`${name}@${info.version ?? '?'}\t${lic}\t${info.dev ? 'dev' : 'prod'}`);
  if (STRONG.test(lic)) bad.push(`${name} (${lic})`);
  else if (WEAK.test(lic)) weak.push(`${name} (${lic}, ${info.dev ? 'dev' : 'PROD'})`);
  if (WEAK.test(lic) && !info.dev) bad.push(`${name} (${lic}) è in produzione`);
}
rows.sort();
const direct = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})]);
const text = [
  'THIRD PARTY NOTICES — Cast Clash',
  'Generato da scripts/gen-notices.ts (npm run notices). Cast Clash stesso è software proprietario (vedi LICENSE).',
  '',
  'Dipendenze dirette: ' + [...direct].sort().join(', '),
  '',
  'Servizi e contenuti di terze parti:',
  '- TMDB: "This product uses the TMDB API but is not endorsed or certified by TMDB." Le immagini sono servite da image.tmdb.org e restano di proprietà dei rispettivi titolari.',
  '',
  weak.length ? 'Copyleft debole (solo strumenti di build, NON inclusi nel bundle): ' + weak.join(', ') : 'Nessuna licenza copyleft.',
  '',
  'Elenco completo (pacchetto@versione <TAB> licenza <TAB> prod|dev):',
  ...rows,
  '',
].join('\n');
await writeFile('THIRD_PARTY_NOTICES', text);
console.log(`✓ ${rows.length} pacchetti elencati`);
if (bad.length) {
  console.error('⚠ Licenze copyleft trovate:\n' + bad.join('\n'));
  process.exit(1);
}
