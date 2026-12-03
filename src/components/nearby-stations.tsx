"use client";

import { useState } from "react";
import { formatDistance } from "@/lib/geo";
import type { StationWithDistance } from "@/lib/types";

interface NearbyStationsProps {
  stations: StationWithDistance[];
  selectedStationId: string | null;
  onSelect: (stationId: string) => void;
}

export function NearbyStations({ stations, selectedStationId, onSelect }: NearbyStationsProps) {
  const [open, setOpen] = useState(false);

  if (stations.length === 0) return null;

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between text-left"
        aria-expanded={open}
      >
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">주변 역 보기</h2>
          <p className="mt-1 text-xs text-zinc-500">가장 가까운 역 외에 다른 역을 선택할 수 있습니다.</p>
        </div>
        <span className="text-sm font-medium text-zinc-700">{open ? "접기" : "열기"}</span>
      </button>

      {open ? (
        <ul className="mt-4 space-y-2">
          {stations.map((station) => {
            const selected = station.id === selectedStationId;
            return (
              <li key={station.id}>
                <button
                  type="button"
                  onClick={() => onSelect(station.id)}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                    selected
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-zinc-50 text-zinc-900 hover:bg-zinc-100"
                  }`}
                >
                  <span className="font-medium">{station.name}</span>
                  <span className={`text-sm ${selected ? "text-zinc-200" : "text-zinc-500"}`}>
                    {selected ? "현재 선택" : formatDistance(station.distanceMeters)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
