# Cast Clash

Web game 100% statico (Vite + React + TypeScript + Tailwind): una foto di un attore/attrice, 4 titoli di film o serie TV, 10 secondi per rispondere. Nessun backend: tutto gira nel browser, i progressi stanno in `localStorage`.

> Software proprietario — © 2026 Matteo Gazzadi Poggioli. Tutti i diritti riservati (vedi `LICENSE`).

## Requisiti

- Node.js 20+ (testato con 22) e npm
- Una chiave API di [TMDB](https://www.themoviedb.org/settings/api) (solo per generare le domande)

## Avvio in locale

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # test (scoring, rating, daily seed, distrattori, ...)
npm run build        # build di produzione minificata in dist/
npm run preview      # serve dist/ (utile per provare PWA/offline)
```

Il repository contiene un **dataset di esempio** (126 domande con immagini segnaposto; `public/data/manifest.json` ha `"sample": true`) per sviluppare senza chiave TMDB. Si rigenera con `npm run build:sample`. L'app mostra un avviso finché usi i dati di esempio.

## Generare le domande reali (solo sul tuo computer)

```bash
cp .env.example .env         # poi incolla la tua TMDB_API_KEY (v3 o token v4)
npm run build:questions      # ~2400 domande, alcuni minuti la prima volta
git add public/data && git commit -m "Dataset domande"
```

`.env` è escluso da git e la chiave è letta solo da `scripts/build-questions.ts` (Node): non esiste nessuna variabile `VITE_*`, quindi non può finire nel bundle.

Opzioni: `npm run build:questions -- --target 2400 --titles 900 --pool-pages 60 --chunk-size 400 [--no-cache]`.
Le risposte HTTP sono messe in cache in `.cache/` (ignorata da git): una seconda esecuzione è quasi istantanea e riprende dopo un'interruzione.

### Come nascono le domande

1. **Pool titoli**: film e serie più votati (`discover`, in `it-IT` e `en-US`). Servono come candidati distrattori e per i titoli (italiano se disponibile, altrimenti inglese).
2. **Cast**: per ~900 titoli prende persone con foto in 4 fasce di cast order (0-3, 4-9, 10-19, 20+), così la difficoltà è bilanciata.
3. **Persona**: scarica `combined_credits` e `tagged_images`. Se esiste una foto di scena (`still`/`backdrop`) per **quel titolo** la usa, altrimenti il ritratto (`profile_path`). Solo persone con foto, max 2 domande per persona, niente documentari/talk/reality/"Self".
4. **Distrattori** (`scripts/lib/distractors.ts`): 3 titoli **mai presenti nei crediti della persona** (cast *e* crew; esclusi anche per titolo normalizzato, per remake e omonimi), preferendo stesso genere, tipo ed epoca; scartati doppioni e titoli troppo simili ("Alien" / "Alien 3").
5. **Difficoltà** dal cast order: 0-1 → 1, 2-3 → 2, 4-9 → 3, 10-19 → 4, 20+ → 5.

### Formato

`public/data/manifest.json`
```json
{ "version": 1, "generatedAt": "2026-12-19", "total": 2400, "chunkSize": 400, "chunks": ["questions-000.json"] }
```
`public/data/questions-000.json` (array)
```json
{ "id": "p287m597", "p": 287, "img": "/abc123.jpg", "imgKind": "still",
  "answers": ["Titanic", "Heat", "Casablanca", "Fargo"], "correct": 0,
  "diff": 1, "tier": "lead", "era": 1990, "type": "movie" }
```
L'URL finale è `https://image.tmdb.org/t/p/w342{img}` (`w185` su schermi molto piccoli).

## Come si gioca

- **Ranked**: rating Elo (parte da 1000) contro la difficoltà delle domande (800-1600), K=24, massimo ±60 a partita. Divisioni: Bronzo <1000, Argento 1000, Oro 1200, Platino 1400, Diamante 1600 (retrocessione con 10 punti di tolleranza). Animazione di promozione/retrocessione.
- **Stagioni**: mese di calendario del dispositivo; al cambio mese il rating mantiene metà della distanza da 1000.
- **Daily Challenge**: stesse 10 domande per tutti (seed = data UTC `YYYY-MM-DD`, PRNG mulberry32), una partita al giorno, non tocca il rating.
- **Casual**: non tocca il rating.
- Punteggio: 100 + bonus velocità fino a +50 (secondi rimasti su 10).
- Backup: Impostazioni → Esporta/Importa (file JSON).

> Limite inevitabile di un sito statico: data e orologio sono quelli del dispositivo, quindi Daily e stagioni non sono a prova di manomissione.

## Deploy su GitHub Pages

Il workflow `.github/workflows/deploy.yml` esegue test e build, poi pubblica `dist/` a ogni push su `main`.

1. Su GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Fai merge/push su `main`. L'URL sarà `https://<utente>.github.io/<repo>/`.
3. Il base path è impostato dal workflow con `BASE_PATH=/<nome-repo>/`. Per un dominio proprio o una user page usa `BASE_PATH=/` (build locale: `BASE_PATH=/WhoInIt/ npm run build`).

Note importanti:
- **Repo privato + Pages**: Pages da repository privati richiede un piano a pagamento (Pro/Team/Enterprise). Il **sito pubblicato è pubblico** (anche il JS minificato che serve), mentre il codice sorgente resta nel repo privato.
- Prima del deploy committa il dataset reale: il workflow emette un warning se trova quello di esempio.
- Le immagini TMDB già viste restano in cache (cache-first, max 500) e l'app funziona offline grazie al service worker.

## Struttura

```
scripts/        build-questions.ts (TMDB), build-sample.ts, gen-notices.ts, lib/{tmdb,distractors}.ts
src/game/       scoring, rating, daily, picker, prng, progress, share  (logica pura e testata)
src/screens/    Home, Game, Result, Profile, History, Settings
src/storage/    store su localStorage (useSyncExternalStore)
public/data/    manifest.json + questions-NNN.json
tests/          vitest
```

## Licenze

- Progetto proprietario (`LICENSE`, `"license": "UNLICENSED"`, `"private": true`).
- Dipendenze: `npm run notices` rigenera `THIRD_PARTY_NOTICES` e fallisce se trova GPL/AGPL (o copyleft debole in produzione). Nel bundle ci sono solo pacchetti MIT; tra gli strumenti di build c'è `lightningcss` (MPL-2.0, copyleft debole a livello di file, non incluso nel bundle).
- TMDB: l'attribuzione è nel footer della Home e nelle Impostazioni. Per rispettare le linee guida TMDB aggiungi anche il logo ufficiale (da scaricare dal loro sito: non è incluso).
- Le foto restano dei rispettivi titolari e sono servite direttamente da `image.tmdb.org`.

## Qualità

Lighthouse mobile (build locale, dati di esempio): Performance 100, Accessibilità 100, Best Practices 100, SEO 91 (il solo difetto era il `robots.txt` mancante, ora aggiunto). Layout verificato a 360×640 e 390×844: nessuno scroll in partita, risposte alte 56px. JS iniziale ≈ 79 kB gzip (React incluso), schermate in lazy loading.
