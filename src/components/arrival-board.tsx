import type { Arrival, DirectionArrivals } from "@/lib/types";

function ArrivalRow({ label, arrival }: { label: string; arrival: Arrival }) {
  const noData = arrival.status === "ENDED" || arrival.status === "UNKNOWN";
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="w-14 shrink-0 text-sm text-zinc-500">{label}</span>
      <span className={`min-w-20 text-base font-semibold ${noData ? "text-zinc-500" : "text-zinc-900"}`}>
        {arrival.label}
      </span>
      <span className="flex-1 text-right text-sm text-zinc-600">
        {noData ? (
          ""
        ) : (
          <>
            {arrival.destination}
            {arrival.trainType ? ` · ${arrival.trainType}` : ""}
            {arrival.note ? <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">{arrival.note}</span> : null}
          </>
        )}
      </span>
    </div>
  );
}

function DirectionCard({ direction }: { direction: DirectionArrivals }) {
  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="mb-3">
        <div className="flex items-center gap-2">
          <span
            className="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold text-white"
            style={{ backgroundColor: direction.lineColor }}
          >
            {direction.lineName}
          </span>
          <h2 className="text-sm font-semibold text-zinc-800">{direction.direction}</h2>
        </div>
        <p className="mt-1 text-xs text-zinc-500">다음 역: {direction.nextStation}</p>
      </div>
      <div className="divide-y divide-zinc-100">
        <ArrivalRow label="이번" arrival={direction.first} />
        <ArrivalRow label="다음" arrival={direction.second} />
      </div>
    </article>
  );
}

interface ArrivalBoardProps {
  directions: DirectionArrivals[];
}

export function ArrivalBoard({ directions }: ArrivalBoardProps) {
  if (directions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center text-sm text-zinc-600">
        표시할 도착 정보가 없습니다.
      </div>
    );
  }

  return (
    <section aria-label="도착 정보" className="space-y-3">
      {directions.map((direction) => (
        <DirectionCard key={`${direction.lineId}-${direction.direction}`} direction={direction} />
      ))}
    </section>
  );
}
