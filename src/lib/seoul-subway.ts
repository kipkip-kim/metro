import { getLineMeta } from "./stations";
import type { Arrival, ArrivalResponse, DirectionArrivals, Station } from "./types";

interface SeoulArrivalRow {
  subwayId?: string;
  updnLine?: string;
  trainLineNm?: string;
  statnNm?: string;
  bstatnNm?: string;
  arvlMsg2?: string;
  arvlMsg3?: string;
  arvlCd?: string;
  barvlDt?: string;
  btrainSttus?: string;
}

interface SeoulApiResponse {
  realtimeArrivalList?: SeoulArrivalRow[];
  errorMessage?: { status?: number; code?: string; message?: string; total?: number };
  code?: string;
  message?: string;
}

const SUBWAY_ID_TO_LINE_ID: Record<string, string> = {
  "1001": "1",
  "1002": "2",
  "1003": "3",
  "1004": "4",
  "1005": "5",
  "1006": "6",
  "1007": "7",
  "1008": "8",
  "1009": "9",
  "1063": "gyeongui-jungang",
  "1065": "arex",
  "1067": "gyeongchun",
  "1075": "suin-bundang",
  "1077": "sinbundang",
  "1092": "ui-sinseol",
  "1093": "seohae",
  "1081": "gyeonggang",
  "1094": "sillim", // 신림선(확인 필요)
  "1032": "gtx-a", // GTX-A(확인 필요)
  // 일부 시스템에서 다른 코드가 올 수 있어 방어적으로 처리
};

// 실시간 API가 기대하는 역명과 우리 데이터 역명이 다를 때 보정
const STATION_NAME_OVERRIDES: Record<string, string> = {
  "어린이대공원": "어린이대공원(세종대)",
  "총신대입구": "총신대입구(이수)",
  "이수": "총신대입구(이수)",
  "신촌(지하)": "신촌",
  "올림픽공원": "올림픽공원(한국체대)",
  "군자": "군자(능동)",
  "몽촌토성": "몽촌토성(평화의문)",
  "굽은다리": "굽은다리(강동구민회관앞)",
  "응암": "응암순환(상선)",
  "새절": "새절(신사)",
  "증산": "증산(명지대앞)",
  "월드컵경기장": "월드컵경기장(성산)",
  "대흥": "대흥(서강대앞)",
  "상도": "상도",
};

function parseMinutes(row: SeoulArrivalRow): { minutes: number | null; label: string; ended: boolean } {
  const msg = (row.arvlMsg2 ?? "").trim();
  const secondsRaw = row.barvlDt?.trim();
  const seconds = secondsRaw ? Number(secondsRaw) : NaN;
  const arvlCd = row.arvlCd?.trim();

  if (/운행종료|운행 종료|종료/.test(msg)) {
    return { minutes: null, label: "운행 종료", ended: true };
  }

  // 0:진입, 1:도착, 4:전역진입, 5:전역도착은 곧 도착으로 표시
  if (arvlCd === "0" || arvlCd === "1" || arvlCd === "4" || arvlCd === "5") {
    return { minutes: 0, label: arvlCd === "1" ? "도착" : "곧 도착", ended: false };
  }

  if (!Number.isNaN(seconds) && seconds > 0) {
    const minutes = Math.max(0, Math.ceil(seconds / 60));
    return { minutes, label: minutes <= 0 ? "곧 도착" : `${minutes}분 후`, ended: false };
  }

  if (/곧 도착|전역\s*도착|전역\s*진입|진입/.test(msg)) {
    return { minutes: 0, label: "곧 도착", ended: false };
  }

  const minuteMatch = msg.match(/(\d+)\s*분/);
  if (minuteMatch) {
    const minutes = Number(minuteMatch[1]);
    return { minutes, label: `${minutes}분 후`, ended: false };
  }

  if (msg) {
    return { minutes: null, label: msg, ended: false };
  }

  return { minutes: null, label: "정보 없음", ended: false };
}

function toArrival(row: SeoulArrivalRow): Arrival {
  const { minutes, label, ended } = parseMinutes(row);
  const destination = (row.bstatnNm?.trim() || row.trainLineNm?.split("-")[0]?.replace("행", "").trim() || "행선지 정보 없음") + (row.bstatnNm ? "행" : "");
  const trainType = row.btrainSttus?.trim() || undefined;

  if (ended) {
    return { destination: row.bstatnNm?.trim() ? `${row.bstatnNm.trim()}행` : "정보 없음", minutes: null, label: "운행 종료", status: "ENDED" };
  }

  return {
    destination: row.bstatnNm?.trim() ? `${row.bstatnNm.trim()}행` : destination,
    minutes,
    label,
    trainType,
    status: minutes === 0 ? "ARRIVING" : minutes !== null && minutes <= 2 ? "APPROACHING" : "SCHEDULED",
  };
}

function directionFromRow(row: SeoulArrivalRow): string {
  const trainLineNm = row.trainLineNm?.trim() ?? "";
  const parts = trainLineNm.split(" - ");
  if (parts.length >= 2) return parts.slice(1).join(" - ").trim();
  if (row.updnLine) return `${row.updnLine} 방면`;
  return "방면 정보 없음";
}

function nextStationFromRow(_row: SeoulArrivalRow): string {
  // 실시간 API의 다음 역 필드는 응답 스키마 확인 후 매핑한다.
  return "정보 없음";
}

function lineIdFromRow(row: SeoulArrivalRow): string {
  const subwayId = row.subwayId?.trim() ?? "";
  if (SUBWAY_ID_TO_LINE_ID[subwayId]) return SUBWAY_ID_TO_LINE_ID[subwayId];
  return subwayId || "unknown";
}

function groupKey(row: SeoulArrivalRow): string {
  return `${lineIdFromRow(row)}|${row.updnLine ?? ""}|${directionFromRow(row)}`;
}

async function requestRealtime(stationName: string, apiKey: string): Promise<SeoulArrivalRow[]> {
  const url = `http://swopenapi.seoul.go.kr/api/subway/${apiKey}/json/realtimeStationArrival/0/20/${encodeURIComponent(stationName)}`;
  const response = await fetch(url, {
    next: { revalidate: 20 },
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`실시간 API 요청에 실패했습니다. (${response.status})`);
  }

  const data = (await response.json()) as SeoulApiResponse;

  if (data.errorMessage && data.errorMessage.code && data.errorMessage.code !== "INFO-000") {
    const msg = data.errorMessage.message || "실시간 API 오류";
    const err = new Error(msg) as Error & { code?: string };
    err.code = data.errorMessage.code;
    throw err;
  }
  if (data.code && data.code !== "INFO-000" && !data.realtimeArrivalList) {
    const err = new Error(data.message || "실시간 API 오류") as Error & { code?: string };
    err.code = data.code;
    throw err;
  }

  return data.realtimeArrivalList ?? [];
}

export async function fetchSeoulArrivals(station: Station, apiKey: string): Promise<ArrivalResponse> {
  const baseName = station.name.replace(/역$/, "");
  const candidates = [
    STATION_NAME_OVERRIDES[station.name],
    STATION_NAME_OVERRIDES[baseName],
    baseName,
    station.name,
  ].filter((v, i, arr): v is string => Boolean(v) && arr.indexOf(v) === i);

  let rows: SeoulArrivalRow[] = [];
  let lastError: unknown = null;

  for (const candidate of candidates) {
    try {
      rows = await requestRealtime(candidate, apiKey);
      if (rows.length > 0) break;
      // 빈 배열이면 다음 후보도 시도
    } catch (error) {
      lastError = error;
      const code = (error as Error & { code?: string }).code;
      if (code === "INFO-200") {
        // 해당 역명 데이터 없음 - 다른 후보 시도
        continue;
      }
      throw error;
    }
  }

  // 현재 역에서 이미 출발한 열차(arvlCd=2)는 제외
  const filteredRows = rows.filter((row) => row.arvlCd?.trim() !== "2");

  if (filteredRows.length === 0) {
    if (lastError) throw lastError;
    throw new Error("해당 역의 실시간 도착 정보가 없습니다.");
  }

  const grouped = new Map<string, SeoulArrivalRow[]>();
  for (const row of filteredRows) {
    const key = groupKey(row);
    const arr = grouped.get(key) ?? [];
    arr.push(row);
    grouped.set(key, arr);
  }

  const directions: DirectionArrivals[] = [...grouped.entries()].map(([, items]) => {
    const firstRow = items[0];
    const lineId = lineIdFromRow(firstRow);
    const meta = getLineMeta(lineId);
    const sorted = [...items].sort((a, b) => {
      const sa = Number(a.barvlDt ?? Number.MAX_SAFE_INTEGER);
      const sb = Number(b.barvlDt ?? Number.MAX_SAFE_INTEGER);
      if (Number.isNaN(sa) && Number.isNaN(sb)) return 0;
      if (Number.isNaN(sa)) return 1;
      if (Number.isNaN(sb)) return -1;
      return sa - sb;
    });
    const first = toArrival(sorted[0]);
    const second = sorted[1]
      ? toArrival(sorted[1])
      : { destination: first.destination, minutes: null, label: "정보 없음", status: "UNKNOWN" as const };

    return {
      direction: directionFromRow(firstRow),
      nextStation: nextStationFromRow(firstRow),
      lineId,
      lineName: meta.name !== lineId ? meta.name : firstRow.subwayId ? `노선 ${firstRow.subwayId}` : lineId,
      lineColor: meta.color,
      upDown: firstRow.updnLine,
      first,
      second,
    };
  });

  directions.sort((a, b) => {
    const l = a.lineName.localeCompare(b.lineName, "ko");
    if (l !== 0) return l;
    return a.direction.localeCompare(b.direction, "ko");
  });

  return {
    stationId: station.id,
    stationName: station.name,
    updatedAt: new Date().toISOString(),
    directions,
    source: "live",
  };
}
