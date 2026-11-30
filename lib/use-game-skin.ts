"use client";

import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_SKIN, isSkinId, type SkinId } from "@/lib/engines/skins";

// Preferencia de skin por juego en localStorage["av-skin:<gameId>"].
// useSyncExternalStore: el servidor (y la hidratación) ven DEFAULT_SKIN y el
// cliente pasa al valor guardado tras hidratar, sin mismatch.

const storageKey = (gameId: string) => `av-skin:${gameId}`;
const listeners = new Set<() => void>();
/** Elección de esta sesión; respaldo si localStorage no está disponible. */
const memory = new Map<string, SkinId>();

function subscribe(onChange: () => void) {
  // Otra pestaña cambió la skin: olvida la elección local para releer storage.
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith("av-skin:")) memory.delete(e.key.slice("av-skin:".length));
    onChange();
  };
  listeners.add(onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function readSkin(gameId: string): SkinId {
  const chosen = memory.get(gameId);
  if (chosen) return chosen;
  try {
    const v = window.localStorage.getItem(storageKey(gameId));
    return isSkinId(v) ? v : DEFAULT_SKIN;
  } catch {
    return DEFAULT_SKIN;
  }
}

/** Skin elegida para un juego + setter que la persiste. */
export function useGameSkin(gameId: string): [SkinId, (id: SkinId) => void] {
  const skin = useSyncExternalStore(
    subscribe,
    () => readSkin(gameId),
    () => DEFAULT_SKIN,
  );

  const setSkin = useCallback(
    (id: SkinId) => {
      memory.set(gameId, id);
      try {
        window.localStorage.setItem(storageKey(gameId), id);
      } catch {
        // almacenamiento no disponible: la skin no persiste, pero no rompe nada
      }
      listeners.forEach((l) => l());
    },
    [gameId],
  );

  return [skin, setSkin];
}
