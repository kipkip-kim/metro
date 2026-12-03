import { getTagoApiKey } from "./env";
import { getLineMeta } from "./stations";
import type { Arrival, DirectionArrivals, Station } from "./types";

const BASE_URL = "http://apis.data.go.kr/1613000/SubwayInfoService";

type DailyTypeCode = "01" | "02" | "03"; // 평일/토/일(공휴일)
type UpDownTypeCode = "U" | "D";

interface TagoStationItem {
  subwayStationId?: string;
  subwayStationName?: string;
  subwayRouteName?: string;
}

interface TagoTimetableItem {
  arrTime?: string;
  depTime?: string;
  endSubwayStationNm?: string;
  upDownTypeCode?: string;
  dailyTypeCode?: string;
  subwayRouteId?: string;
}

interface TagoResponse<T> {
  response?: {
    header?: { resultCode?: string; resultMsg?: string };
    body?: {
      items?: { item?: T[] | T } | "";
      totalCount?: number;
      pageNo?: number;
      numOfRows?: number;
    };
  };
}

const stationIdCache = new Map<string, string[]>();

function asArray<T>(value: T[] | T | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function getDailyTypeCode(date: Date): DailyTypeCode {
  const day = date.getDay(); // 0 Sun ... 6 Sat
  if (day === 6) return "02";
  if (day === 0) return "03";
  // 공휴일은 1차 MVP에서 일요일 코드로 완전 처리하지 못할 수 있음
  return "01";
}

function parseHHMMSS(value: string | undefined): Date | null {
  if (!value) return null;
  const v = value.trim();
  if (!/^\d{6}$/.test(v)) return null;
  const hh = Number(v.slice(0, 2));
  const mm = Number(v.slice(2, 4));
  const ss = Number(v.slice(4, 6));
  if ([hh, mm, ss].some((n) => Number.isNaN(n))) return null;
  const d = new Date();
  d.setHours(hh === 24 ? 0 : hh, mm, ss, 0);
  return d;
}

function minutesUntil(now: Date, target: Date): number {
  const diffMs = target.getTime() - now.getTime();
  return Math.ceil(diffMs / 60000);
}

function normalizeName(name: string): string {
  return name.replace(/\(.*?\)/g, "").replace(/\s+/g, "").replace(/역$/, "").trim();
}

async function tagoGet<T>(path: string, params: Record<string, string>): Promise<T[]> {
  const apiKey = getTagoApiKey();
  if (!apiKey) return [];

  const url = new URL(`${BASE_URL}${path}`);
  url.searchParams.set("serviceKey", apiKey);
  url.searchParams.set("_type", "json");
  url.searchParams.set("numOfRows", "200");
  url.searchParams.set("pageNo", "1");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) throw new Error(`TAGO API 요청 실패 (${res.status})`);
  const data = (await res.json()) as TagoResponse<T>;
  const code = data.response?.header?.resultCode;
  if (code && code !== "00") {
    throw new Error(data.response?.header?.resultMsg || "TAGO API 오류");
  }
  const items = data.response?.body?.items;
  if (!items) return [];
  return asArray(items.item);
}

async function findStationIdsByName(stationName: string): Promise<string[]> {
  const key = normalizeName(stationName);
  if (stationIdCache.has(key)) return stationIdCache.get(key)!;

  const candidates = [stationName, stationName.replace(/역$/, ""), stationName.replace(/\(.*?\)/g, "").trim()]
    .filter((v, i, arr) => v && arr.indexOf(v) === i);

  const ids = new Set<string>();
  for (const name of candidates) {
    try {
      const items = await tagoGet<TagoStationItem>("/getKwrdFndSubwaySttnList", { subwayStationName: name });
      for (const item of items) {
        if (item.subwayStationId) ids.add(item.subwayStationId);
      }
    } catch {
      // 후보 하나 실패는 무시하고 다음 후보 시도
    }
  }
  const result = [...ids];
  stationIdCache.set(key, result);
  return result;
}

function mapUpDownToTago(upDown: string | undefined, direction: string): UpDownTypeCode[] {
  const s = `${upDown ?? ""} ${direction}`.toLowerCase();
  if (s.includes("상행") || s.includes("내선")) return ["U"];
  if (s.includes("하행") || s.includes("외선")) return ["D"];
  return ["U", "D"];
}

function matchesDirection(direction: DirectionArrivals, item: TagoTimetableItem): boolean {
  const endName = normalizeName(item.endSubwayStationNm ?? "");
  const dir = normalizeName(direction.direction);
  const dest = normalizeName(direction.first.destination);
  if (!endName) return false;
  if (dir.includes(endName) || endName.includes(dir)) return true;
  if (dest.includes(endName) || endName.includes(dest)) return true;
  return false;
}

async function getUpcomingByUpDown(stationId: string, dailyTypeCode: DailyTypeCode, upDown: UpDownTypeCode): Promise<TagoTimetableItem[]> {
  return tagoGet<TagoTimetableItem>("/getSubwaySttnAcctoSchdulList", {
    subwayStationId: stationId,
    dailyTypeCode,
    upDownTypeCode: upDown,
  });
}

export async function fillMissingWithTimetable(
  station: Station,
  directions: DirectionArrivals[],
  now = new Date(),
): Promise<DirectionArrivals[]> {
  const apiKey = getTagoApiKey();
  if (!apiKey) return directions;

  const needsFill = directions.some((d) => d.second.status === "UNKNOWN" || d.second.status === "ENDED" || d.first.status === "UNKNOWN");
  if (!needsFill) return directions;

  const stationIds = await findStationIdsByName(station.name);
  if (stationIds.length === 0) return directions;

  const dailyTypeCode = getDailyTypeCode(now);
  const timetableCache = new Map<string, TagoTimetableItem[]>();

  async function getItems(upDown: UpDownTypeCode): Promise<TagoTimetableItem[]> {
    const cacheKey = `${dailyTypeCode}:${upDown}`;
    if (timetableCache.has(cacheKey)) return timetableCache.get(cacheKey)!;
    const all: TagoTimetableItem[] = [];
    for (const stationId of stationIds) {
      try {
        const items = await getUpcomingByUpDown(stationId, dailyTypeCode, upDown);
        all.push(...items);
      } catch {
        // 개별 역ID 실패 무시
      }
    }
    timetableCache.set(cacheKey, all);
    return all;
  }

  const result: DirectionArrivals[] = [];
  for (const dir of directions) {
    const needsSecond = dir.second.status === "UNKNOWN" || dir.second.status === "ENDED";
    const needsFirst = dir.first.status === "UNKNOWN";
    if (!needsSecond && !needsFirst) {
      result.push(dir);
      continue;
    }

    const upDowns = mapUpDownToTago(dir.upDown, dir.direction);
    let candidates: TagoTimetableItem[] = [];
    for (const ud of upDowns) {
      const items = await getItems(ud);
      candidates.push(...items.filter((item) => matchesDirection(dir, item)));
    }

    // 방향 매칭이 안 되면 같은 up/down의 전체 후보에서 가장 가까운 시간 사용(보수적)
    if (candidates.length === 0) {
      for (const ud of upDowns) {
        candidates.push(...(await getItems(ud)));
      }
    }

    const upcoming = candidates
      .map((item) => {
        const t = parseHHMMSS(item.depTime || item.arrTime);
        if (!t) return null;
        const mins = minutesUntil(now, t);
        if (mins < 0) return null;
        return { item, mins };
      })
      .filter((v): v is { item: TagoTimetableItem; mins: number } => v !== null)
      .sort((a, b) => a.mins - b.mins);

    const toArrival = (mins: number, item: TagoTimetableItem): Arrival => ({
      destination: item.endSubwayStationNm ? `${item.endSubwayStationNm}행` : dir.first.destination,
      minutes: mins,
      label: mins <= 0 ? "곧 도착" : `${mins}분 후`,
      trainType: undefined,
      status: mins <= 0 ? "ARRIVING" : mins <= 2 ? "APPROACHING" : "SCHEDULED",
      note: "시간표 기준",
      source: "timetable",
    });

    const filled: DirectionArrivals = { ...dir };
    if (needsFirst && upcoming[0]) {
      filled.first = toArrival(upcoming[0].mins, upcoming[0].item);
    }
    const secondIndex = needsFirst ? 1 : 0;
    if (needsSecond && upcoming[secondIndex]) {
      filled.second = toArrival(upcoming[secondIndex].mins, upcoming[secondIndex].item);
    } else if (needsSecond && !needsFirst && upcoming[0]) {
      // first는 실시간, second만 비었을 때 첫 timetable 후보가 first와 너무 가까우면 다음 것 사용
      const firstMin = filled.first.minutes;
      const pick = upcoming.find((u) => firstMin == null || u.mins > firstMin) ?? upcoming[0];
      filled.second = toArrival(pick.mins, pick.item);
    }

    // line color/name 유지
    if (!filled.lineName) filled.lineName = getLineMeta(filled.lineId).name;
    result.push(filled);
  }

  return result;
}
