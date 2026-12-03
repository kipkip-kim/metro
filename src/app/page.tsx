"use client";

import { ArrivalBoard } from "@/components/arrival-board";
import { Favorites } from "@/components/favorites";
import { NearbyStations } from "@/components/nearby-stations";
import { StationHeader } from "@/components/station-header";
import { StationSearch } from "@/components/station-search";
import { StatusPanel } from "@/components/status-panel";
import { useFavorites } from "@/hooks/use-favorites";
import { useStationArrivals } from "@/hooks/use-station-arrivals";

export default function Home() {
  const {
    state,
    error,
    locationDenied,
    selectedStation,
    nearbyStations,
    arrivals,
    refresh,
    selectStation,
    requestLocation,
  } = useStationArrivals();
  const { favoriteIds, isFavorite, toggleFavorite, removeFavorite } = useFavorites();

  const loading = state === "locating" || state === "loading-arrivals";

  return (
    <div className="min-h-screen bg-zinc-100 px-4 py-6 text-zinc-900 sm:py-10">
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 pb-24">
        <StationHeader
          station={selectedStation}
          updatedAt={arrivals?.updatedAt ?? null}
          loading={loading}
          source={arrivals?.source ?? null}
          isFavorite={selectedStation ? isFavorite(selectedStation.id) : false}
          onRefresh={() => void refresh()}
          onToggleFavorite={() => {
            if (selectedStation) toggleFavorite(selectedStation.id);
          }}
        />

        {state === "locating" ? (
          <StatusPanel
            title="내 위치를 확인하고 있어요"
            description="가장 가까운 지하철역을 찾는 중입니다. 잠시만 기다려 주세요."
          />
        ) : null}

        {state === "loading-arrivals" ? (
          <StatusPanel
            title="도착 정보를 불러오고 있어요"
            description="선택한 역의 이번 열차와 다음 열차 정보를 확인하는 중입니다."
          />
        ) : null}

        {state === "error" ? (
          <StatusPanel
            title={locationDenied ? "위치 권한이 필요해요" : "정보를 불러오지 못했어요"}
            description={error ?? "다시 시도해 주세요."}
            actionLabel={locationDenied ? "위치 다시 확인" : "다시 시도"}
            onAction={() => (locationDenied ? requestLocation() : void refresh())}
          />
        ) : null}

        {state === "ready" && arrivals ? <ArrivalBoard directions={arrivals.directions} /> : null}

        <Favorites
          favoriteIds={favoriteIds}
          selectedStationId={selectedStation?.id ?? null}
          onSelect={(stationId) => void selectStation(stationId)}
          onRemove={removeFavorite}
        />

        <NearbyStations
          stations={nearbyStations}
          selectedStationId={selectedStation?.id ?? null}
          onSelect={(stationId) => void selectStation(stationId)}
        />

        <StationSearch onSelect={(stationId) => void selectStation(stationId)} />

        <p className="px-1 text-center text-xs leading-5 text-zinc-500">
          {arrivals?.source === "live"
            ? "실시간 공공데이터를 서버 캐시를 통해 표시하고 있습니다. 실제 운행 상황과 차이가 있을 수 있습니다."
            : "현재는 목업 버전입니다. .env.local에 SUBWAY_API_KEY를 설정하면 실시간 도착정보로 전환됩니다."}
        </p>
      </main>

      {selectedStation ? (
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
          className="fixed bottom-5 right-5 inline-flex h-14 w-14 items-center justify-center rounded-full bg-zinc-900 text-white shadow-lg transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60"
          aria-label="도착 정보 새로고침"
          title="새로고침"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <path d="M21 3v6h-6" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}
