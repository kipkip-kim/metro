"use client";

import { useMemo, useState } from "react";
import { searchStations } from "@/lib/stations";

interface StationSearchProps {
  onSelect: (stationId: string) => void;
}

export function StationSearch({ onSelect }: StationSearchProps) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => searchStations(query, 8), [query]);

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-zinc-900">역 직접 찾기</h2>
      <p className="mt-1 text-xs text-zinc-500">역 이름을 입력하면 바로 선택할 수 있습니다.</p>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="예: 강남, 홍대입구"
        className="mt-3 w-full rounded-xl border border-zinc-300 px-4 py-3 text-sm outline-none ring-zinc-900 transition focus:ring-2"
        aria-label="역 이름 검색"
      />
      {query.trim() ? (
        <ul className="mt-3 space-y-2">
          {results.length === 0 ? (
            <li className="px-1 text-sm text-zinc-500">검색 결과가 없습니다.</li>
          ) : (
            results.map((station) => (
              <li key={station.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(station.id);
                    setQuery("");
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-left text-sm hover:bg-zinc-100"
                >
                  <span className="font-medium text-zinc-900">{station.name}</span>
                  <span className="text-xs text-zinc-500">{station.lines.length}개 노선</span>
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </section>
  );
}
