import { formatDistance } from "@/lib/geo";
import type { StationWithDistance } from "@/lib/types";

interface StationHeaderProps {
  station: StationWithDistance | null;
  updatedAt: string | null;
  loading: boolean;
  source: "mock" | "live" | null;
  onRefresh: () => void;
}

function formatUpdatedAt(value: string | null): string {
  if (!value) return "갱신 전";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "갱신 전";
  return date.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function StationHeader({ station, updatedAt, loading, source, onRefresh }: StationHeaderProps) {
  return (
    <header className="rounded-2xl bg-zinc-900 p-4 text-white shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-zinc-300">내 주변 지하철</p>
          <h1 className="mt-1 text-xl font-bold tracking-tight">
            {station ? station.name : "가까운 역 찾는 중"}
          </h1>
          <p className="mt-1 text-sm text-zinc-300">
            {station
              ? station.distanceMeters < 0
                ? "직접 선택한 역"
                : `현재 위치에서 약 ${formatDistance(station.distanceMeters)}`
              : "위치를 확인하고 있습니다"}
          </p>
          <p className="mt-1 text-xs text-zinc-400">갱신: {formatUpdatedAt(updatedAt)}</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-white px-4 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-60"
          aria-label="도착 정보 새로고침"
        >
          {loading ? "확인 중..." : "새로고침"}
        </button>
      </div>
      <p className="mt-2 text-[11px] leading-4 text-zinc-400">
        {source === "live"
          ? "실시간 도착정보를 표시 중입니다."
          : "목업 데이터로 표시 중입니다. API 키를 설정하면 실시간 정보로 전환됩니다."}
      </p>
    </header>
  );
}
