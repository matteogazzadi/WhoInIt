/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { useSyncExternalStore } from 'react';
import { applyGame, emptySave, rollSeason, type GameRecord, type SaveData } from '../game/progress';

const KEY = 'castclash:v1';
let mem: string | null = null;

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return mem;
  }
}
function write(v: string) {
  mem = v;
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* storage pieno o disabilitato: resta in memoria */
  }
}

function load(): SaveData {
  const raw = read();
  if (raw) {
    try {
      const d = JSON.parse(raw) as SaveData;
      if (d && d.v === 1) return rollSeason({ ...emptySave(), ...d });
    } catch {
      /* dati corrotti: riparte da zero */
    }
  }
  return emptySave();
}

let state: SaveData = load();
const subs = new Set<() => void>();

export const getState = () => state;
export function setState(next: SaveData) {
  state = next;
  write(JSON.stringify(next));
  subs.forEach((f) => f());
}
export function update(fn: (s: SaveData) => SaveData) {
  setState(fn(rollSeason(state)));
}
export function recordGame(rec: GameRecord, ids: string[]): GameRecord {
  update((s) => applyGame(s, rec, ids));
  return state.history[0]!;
}
export function resetAll() {
  setState(emptySave());
}
export function useSave(): SaveData {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    getState,
    getState,
  );
}
