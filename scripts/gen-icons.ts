/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { mkdir, writeFile } from 'node:fs/promises';

const mark = (pad: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs>
<rect width="512" height="512" fill="#0b1020"/>
<g transform="translate(256 256) scale(${1 - pad}) translate(-256 -256)">
<rect x="56" y="56" width="400" height="400" rx="96" fill="url(#g)"/>
<circle cx="256" cy="210" r="78" fill="#fff" opacity=".95"/>
<path d="M112 420c0-82 63-134 144-134s144 52 144 134z" fill="#fff" opacity=".95"/>
<text x="256" y="262" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="120" fill="#7c3aed">?</text></g></svg>`;

await mkdir('public/icons', { recursive: true });
await writeFile('public/icons/favicon.svg', mark(0));

console.log('✓ favicon.svg scritto. I PNG in public/icons sono già versionati (render di questo stesso SVG).');
