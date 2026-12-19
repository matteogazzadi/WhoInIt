/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
export type Mode = 'ranked' | 'casual' | 'daily';
export type Difficulty = 1 | 2 | 3 | 4 | 5;

export interface Question {
  id: string;
  /** Persona (id TMDB): evita lo stesso attore due volte nella stessa partita. */
  p: number;
  /** Percorso immagine TMDB (es. "/abc.jpg") oppure "sample:N" per i dati di esempio. */
  img: string;
  imgKind: 'still' | 'portrait';
  answers: [string, string, string, string];
  correct: 0 | 1 | 2 | 3;
  diff: Difficulty;
  tier: 'lead' | 'support' | 'minor';
  era: number;
  type: 'movie' | 'tv';
}

export interface DataManifest {
  version: number;
  generatedAt: string;
  total: number;
  chunkSize: number;
  chunks: string[];
  sample?: boolean;
}

export interface AnswerResult {
  qid: string;
  diff: Difficulty;
  ok: boolean;
  timeout: boolean;
  ms: number;
  points: number;
  chosen: number;
}
