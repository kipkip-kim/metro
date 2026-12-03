import { getSubwayApiKey } from "./env";
import { getMockArrivals } from "./mock-arrivals";
import { fetchSeoulArrivals } from "./seoul-subway";
import { fillMissingWithTimetable } from "./tago-subway";
import type { ArrivalResponse, Station } from "./types";

export async function getArrivalsForStation(station: Station): Promise<ArrivalResponse> {
  const apiKey = getSubwayApiKey();
  if (!apiKey) {
    return getMockArrivals(station);
  }

  const live = await fetchSeoulArrivals(station, apiKey);
  try {
    const directions = await fillMissingWithTimetable(station, live.directions);
    return { ...live, directions };
  } catch {
    // 시간표 보조 실패 시 실시간 결과만 반환
    return live;
  }
}
