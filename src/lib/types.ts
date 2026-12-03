export type ArrivalStatus =
  | "ARRIVING"
  | "APPROACHING"
  | "DEPARTED"
  | "SCHEDULED"
  | "ENDED"
  | "UNKNOWN";

export interface Arrival {
  destination: string;
  minutes: number | null;
  label: string;
  trainType?: string;
  status: ArrivalStatus;
  note?: string; // 예: "시간표 기준"
  source?: "realtime" | "timetable" | "mock" | "unknown";
}

export interface DirectionArrivals {
  direction: string;
  nextStation: string;
  lineId: string;
  lineName: string;
  lineColor: string;
  upDown?: string;
  first: Arrival;
  second: Arrival;
}

export interface Station {
  id: string;
  name: string;
  lines: string[];
  lat: number;
  lng: number;
}

export interface StationWithDistance extends Station {
  distanceMeters: number;
}

export interface ArrivalResponse {
  stationId: string;
  stationName: string;
  updatedAt: string;
  directions: DirectionArrivals[];
  source: "mock" | "live";
}
