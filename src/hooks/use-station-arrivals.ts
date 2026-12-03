"use client";

import { useCallback, useEffect, useState } from "react";
import { getNearestStations } from "@/lib/geo";
import { STATIONS, getStationById } from "@/lib/stations";
import type { ArrivalResponse, StationWithDistance } from "@/lib/types";

type LoadState = "idle" | "locating" | "loading-arrivals" | "ready" | "error";

interface UseStationArrivalsResult {
  state: LoadState;
  error: string | null;
  locationDenied: boolean;
  selectedStation: StationWithDistance | null;
  nearbyStations: StationWithDistance[];
  arrivals: ArrivalResponse | null;
  refresh: () => Promise<void>;
  selectStation: (stationId: string) => Promise<void>;
  requestLocation: () => void;
}

async function fetchArrivals(stationId: string): Promise<ArrivalResponse> {
  const response = await fetch(`/api/arrivals?stationId=${encodeURIComponent(stationId)}`, {
    cache: "no-store",
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error || "도착 정보를 불러오지 못했습니다.");
  }
  return (await response.json()) as ArrivalResponse;
}

export function useStationArrivals(): UseStationArrivalsResult {
  const [state, setState] = useState<LoadState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [locationDenied, setLocationDenied] = useState(false);
  const [selectedStation, setSelectedStation] = useState<StationWithDistance | null>(null);
  const [nearbyStations, setNearbyStations] = useState<StationWithDistance[]>([]);
  const [arrivals, setArrivals] = useState<ArrivalResponse | null>(null);

  const loadArrivalsForStation = useCallback(async (station: StationWithDistance) => {
    setState("loading-arrivals");
    setError(null);
    try {
      const data = await fetchArrivals(station.id);
      setSelectedStation(station);
      setArrivals(data);
      setState("ready");
    } catch (e) {
      setError(e instanceof Error ? e.message : "알 수 없는 오류가 발생했습니다.");
      setState("error");
    }
  }, []);

  const locateAndLoad = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setLocationDenied(true);
      setError("이 브라우저에서는 위치 기능을 사용할 수 없습니다. 주변 역 목록에서 선택해 주세요.");
      setNearbyStations(getNearestStations(37.5665, 126.978, STATIONS, 5));
      setState("error");
      return;
    }

    setState("locating");
    setError(null);
    setLocationDenied(false);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const nearest = getNearestStations(
          position.coords.latitude,
          position.coords.longitude,
          STATIONS,
          5,
        );
        setNearbyStations(nearest);
        if (nearest.length === 0) {
          setError("주변 역을 찾지 못했습니다.");
          setState("error");
          return;
        }
        await loadArrivalsForStation(nearest[0]);
      },
      (geoError) => {
        const denied = geoError.code === geoError.PERMISSION_DENIED;
        setLocationDenied(denied);
        setError(
          denied
            ? "위치 권한이 거부되었습니다. 아래에서 주변 역을 선택해 주세요."
            : "현재 위치를 확인하지 못했습니다. 아래에서 주변 역을 선택해 주세요.",
        );
        // 위치 실패 시 기본 샘플 역 목록 제공
        setNearbyStations(getNearestStations(37.4979, 127.0276, STATIONS, 5));
        setState("error");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }, [loadArrivalsForStation]);

  useEffect(() => {
    locateAndLoad();
  }, [locateAndLoad]);

  useEffect(() => {
    if (!selectedStation || state !== "ready") return;
    const timer = setInterval(() => {
      void loadArrivalsForStation(selectedStation);
    }, 30000);
    return () => clearInterval(timer);
  }, [loadArrivalsForStation, selectedStation, state]);

  const refresh = useCallback(async () => {
    if (selectedStation) {
      await loadArrivalsForStation(selectedStation);
      return;
    }
    locateAndLoad();
  }, [loadArrivalsForStation, locateAndLoad, selectedStation]);

  const selectStation = useCallback(
    async (stationId: string) => {
      const station = getStationById(stationId);
      if (!station) return;
      const existing = nearbyStations.find((s) => s.id === stationId);
      const stationWithDistance: StationWithDistance =
        existing ?? { ...station, distanceMeters: -1 };
      await loadArrivalsForStation(stationWithDistance);
    },
    [loadArrivalsForStation, nearbyStations],
  );

  return {
    state,
    error,
    locationDenied,
    selectedStation,
    nearbyStations,
    arrivals,
    refresh,
    selectStation,
    requestLocation: locateAndLoad,
  };
}
