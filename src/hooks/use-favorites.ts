"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "metro:favorites";

function readFavorites(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is string => typeof v === "string");
  } catch {
    return [];
  }
}

function writeFavorites(ids: string[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}

export function useFavorites() {
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  useEffect(() => {
    setFavoriteIds(readFavorites());
  }, []);

  const isFavorite = useCallback((stationId: string) => favoriteIds.includes(stationId), [favoriteIds]);

  const toggleFavorite = useCallback((stationId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(stationId) ? prev.filter((id) => id !== stationId) : [...prev, stationId];
      writeFavorites(next);
      return next;
    });
  }, []);

  const removeFavorite = useCallback((stationId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.filter((id) => id !== stationId);
      writeFavorites(next);
      return next;
    });
  }, []);

  return { favoriteIds, isFavorite, toggleFavorite, removeFavorite };
}
