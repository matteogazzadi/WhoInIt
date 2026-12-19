/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { useSyncExternalStore } from 'react';

export type Lang = 'it' | 'en';
const dict = {
  it: {
    tagline: 'Chi è in quel film?', play: 'Gioca', ranked: 'Ranked', rankedD: 'Scala la classifica', casual: 'Casual',
    casualD: 'Senza rating', daily: 'Daily Challenge', dailyD: 'Le stesse 10 domande per tutti', dailyDone: 'Completata oggi',
    nextIn: 'Prossima tra', profile: 'Profilo', history: 'Storico', settings: 'Impostazioni', back: 'Indietro',
    welcome: 'Benvenuto!', chooseName: 'Scegli un nickname e un avatar', nickname: 'Nickname', start: 'Inizia', avatar: 'Avatar',
    question: 'Domanda', score: 'Punti', loading: 'Carico le domande…', loadError: 'Impossibile caricare le domande.', retry: 'Riprova',
    quit: 'Esci', quitConfirm: 'Uscire dalla partita? Il progresso andrà perso.', photoAlt: 'Foto da riconoscere: in quale titolo compare?',
    timeUp: 'Tempo scaduto!', right: 'Giusto!', wrong: 'Sbagliato', answerWas: 'Risposta corretta',
    result: 'Risultato', correctAnswers: 'Risposte giuste', avgTime: 'Tempo medio', share: 'Condividi', copied: 'Copiato negli appunti!',
    shareFail: 'Condivisione non riuscita', playAgain: 'Rigioca', home: 'Home', rating: 'Rating', season: 'Stagione',
    daysLeft: 'giorni alla fine', promoted: 'Promozione!', demoted: 'Retrocessione', promotedTo: 'Sei salito in', demotedTo: 'Sei sceso in',
    continue: 'Continua', bronze: 'Bronzo', silver: 'Argento', gold: 'Oro', platinum: 'Platino', diamond: 'Diamante',
    toNext: 'punti al prossimo livello', stats: 'Statistiche', games: 'Partite', accuracy: 'Precisione', bestScore: 'Miglior punteggio',
    bestStreak: 'Miglior serie di risposte', dailyStreak: 'Serie Daily (giorni)', peakRating: 'Rating massimo', answered: 'Domande',
    pastSeasons: 'Stagioni passate', noGames: 'Nessuna partita ancora.', vibration: 'Vibrazione', language: 'Lingua',
    export: 'Esporta progressi', import: 'Importa progressi', importOk: 'Progressi importati.', importFail: 'File non valido.',
    importConfirm: 'Importare sostituirà i progressi attuali. Continuare?', reset: 'Cancella tutti i dati', resetConfirm: 'Cancellare tutti i progressi?',
    install: 'Installa app', credits: 'Crediti', tmdb: 'Questo prodotto usa l’API di TMDB ma non è approvato né certificato da TMDB.',
    sampleBanner: 'Dati di esempio: genera il dataset reale con npm run build:questions.', edit: 'Modifica profilo', save: 'Salva',
    offline: 'Funziona anche offline', auto: 'Automatica', mode: 'Modalità', noRatingChange: 'Il rating non cambia', dailyOnce: 'Una partita al giorno',
  },
  en: {
    tagline: 'Who’s in that movie?', play: 'Play', ranked: 'Ranked', rankedD: 'Climb the ladder', casual: 'Casual',
    casualD: 'No rating', daily: 'Daily Challenge', dailyD: 'Same 10 questions for everyone', dailyDone: 'Completed today',
    nextIn: 'Next in', profile: 'Profile', history: 'History', settings: 'Settings', back: 'Back',
    welcome: 'Welcome!', chooseName: 'Pick a nickname and an avatar', nickname: 'Nickname', start: 'Start', avatar: 'Avatar',
    question: 'Question', score: 'Score', loading: 'Loading questions…', loadError: 'Could not load questions.', retry: 'Retry',
    quit: 'Quit', quitConfirm: 'Quit the game? Progress will be lost.', photoAlt: 'Photo to recognise: which title are they in?',
    timeUp: 'Time’s up!', right: 'Correct!', wrong: 'Wrong', answerWas: 'Correct answer',
    result: 'Result', correctAnswers: 'Correct answers', avgTime: 'Average time', share: 'Share', copied: 'Copied to clipboard!',
    shareFail: 'Could not share', playAgain: 'Play again', home: 'Home', rating: 'Rating', season: 'Season',
    daysLeft: 'days left', promoted: 'Promotion!', demoted: 'Demotion', promotedTo: 'You moved up to', demotedTo: 'You dropped to',
    continue: 'Continue', bronze: 'Bronze', silver: 'Silver', gold: 'Gold', platinum: 'Platinum', diamond: 'Diamond',
    toNext: 'points to next tier', stats: 'Stats', games: 'Games', accuracy: 'Accuracy', bestScore: 'Best score',
    bestStreak: 'Best answer streak', dailyStreak: 'Daily streak (days)', peakRating: 'Peak rating', answered: 'Questions',
    pastSeasons: 'Past seasons', noGames: 'No games yet.', vibration: 'Vibration', language: 'Language',
    export: 'Export progress', import: 'Import progress', importOk: 'Progress imported.', importFail: 'Invalid file.',
    importConfirm: 'Importing will replace your current progress. Continue?', reset: 'Erase all data', resetConfirm: 'Erase all progress?',
    install: 'Install app', credits: 'Credits', tmdb: 'This product uses the TMDB API but is not endorsed or certified by TMDB.',
    sampleBanner: 'Sample data: generate the real dataset with npm run build:questions.', edit: 'Edit profile', save: 'Save',
    offline: 'Works offline too', auto: 'Automatic', mode: 'Mode', noRatingChange: 'Rating unchanged', dailyOnce: 'One game per day',
  },
} as const;

export type Key = keyof (typeof dict)['it'];

let lang: Lang = detect('auto');
const subs = new Set<() => void>();

export function detect(pref: 'auto' | Lang): Lang {
  if (pref !== 'auto') return pref;
  const n = typeof navigator !== 'undefined' ? navigator.language : 'it';
  return n.toLowerCase().startsWith('it') ? 'it' : 'en';
}
export function setLang(pref: 'auto' | Lang) {
  lang = detect(pref);
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
  subs.forEach((f) => f());
}
export function t(k: Key): string {
  return dict[lang][k] ?? dict.it[k];
}
/** Hook: ri-renderizza al cambio lingua. */
export function useLang(): Lang {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => lang,
    () => lang,
  );
}
