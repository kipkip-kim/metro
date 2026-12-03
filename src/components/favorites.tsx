"use client";

import { getStationById } from "@/lib/stations";

interface FavoritesProps {
  favoriteIds: string[];
  selectedStationId: string | null;
  onSelect: (stationId: string) => void;
  onRemove: (stationId: string) => void;
}

export function Favorites({ favoriteIds, selectedStationId, onSelect, onRemove }: FavoritesProps) {
  if (favoriteIds.length === 0) {
    return (
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-zinc-900">즐겨찾기</h2>
        <p className="mt-2 text-sm text-zinc-500">자주 보는 역을 즐겨찾기에 추가하면 여기서 바로 열 수 있습니다.</p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-zinc-900">즐겨찾기</h2>
      <ul className="mt-3 space-y-2">
        {favoriteIds.map((id) => {
          const station = getStationById(id);
          const name = station?.name ?? id;
          const selected = id === selectedStationId;
          return (
            <li key={id} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelect(id)}
                className={`flex min-w-0 flex-1 items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                  selected
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-zinc-50 text-zinc-900 hover:bg-zinc-100"
                }`}
              >
                <span className="truncate font-medium">{name}</span>
                <span className={`ml-3 shrink-0 text-sm ${selected ? "text-zinc-200" : "text-zinc-500"}`}>
                  {selected ? "현재 선택" : "보기"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onRemove(id)}
                className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-zinc-200 px-3 text-sm text-zinc-600 hover:bg-zinc-100"
                aria-label={`${name} 즐겨찾기 삭제`}
              >
                삭제
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
