import stationsData from "@/data/stations.json";
import type { Station } from "./types";

export const STATIONS: Station[] = stationsData;

const LINE_META: Record<string, { name: string; color: string }> = {
  "1": { name: "1호선", color: "#0052A4" },
  "2": { name: "2호선", color: "#00A84D" },
  "3": { name: "3호선", color: "#EF7C1C" },
  "4": { name: "4호선", color: "#00A5DE" },
  "5": { name: "5호선", color: "#996CAC" },
  "6": { name: "6호선", color: "#CD7C2F" },
  "7": { name: "7호선", color: "#747F00" },
  "8": { name: "8호선", color: "#E6186C" },
  "9": { name: "9호선", color: "#BDB092" },
  "gtx-a": { name: "GTX-A", color: "#9A6292" },
  arex: { name: "공항철도", color: "#0090D2" },
  "gyeongui-jungang": { name: "경의중앙선", color: "#77C4A3" },
  gyeongchun: { name: "경춘선", color: "#0C8E72" },
  "suin-bundang": { name: "수인분당선", color: "#F5A200" },
  sinbundang: { name: "신분당선", color: "#D4003B" },
  sillim: { name: "신림선", color: "#6789CA" },
  "gimpo-gold": { name: "김포골드라인", color: "#A17800" },
  seohae: { name: "서해선", color: "#81A914" },
  gyeonggang: { name: "경강선", color: "#003DA5" },
  everline: { name: "용인에버라인", color: "#6FB245" },
  "ui-sinseol": { name: "우이신설선", color: "#B0CE18" },
  uijeongbu: { name: "의정부경전철", color: "#FDA600" },
  incheon1: { name: "인천1호선", color: "#7CA8D5" },
  incheon2: { name: "인천2호선", color: "#ED8B00" },
};

export function getLineMeta(lineId: string): { name: string; color: string } {
  return LINE_META[lineId] ?? { name: lineId, color: "#4B5563" };
}

export function getStationById(id: string): Station | undefined {
  return STATIONS.find((station) => station.id === id);
}

export function searchStations(query: string, limit = 8): Station[] {
  const normalized = query.trim().toLocaleLowerCase("ko-KR");
  if (!normalized) return [];
  return STATIONS.filter((station) => station.name.toLocaleLowerCase("ko-KR").includes(normalized)).slice(
    0,
    limit,
  );
}
