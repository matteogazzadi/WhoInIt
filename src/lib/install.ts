/* Copyright (c) 2026 Matteo Gazzadi Poggioli. All rights reserved. Proprietary and confidential. See LICENSE. */
import { useSyncExternalStore } from 'react';

interface BIPEvent extends Event {
  prompt(): Promise<void>;
}
let deferred: BIPEvent | null = null;
const subs = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BIPEvent;
    subs.forEach((f) => f());
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    subs.forEach((f) => f());
  });
}
export function useCanInstall(): boolean {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => deferred !== null,
    () => false,
  );
}
export async function promptInstall() {
  const d = deferred;
  if (!d) return;
  await d.prompt();
  deferred = null;
  subs.forEach((f) => f());
}
