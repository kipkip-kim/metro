import { NextResponse } from "next/server";
import { getArrivalsForStation } from "@/lib/arrivals";
import { getStationById } from "@/lib/stations";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const stationId = searchParams.get("stationId");

  if (!stationId) {
    return NextResponse.json({ error: "stationId가 필요합니다." }, { status: 400 });
  }

  const station = getStationById(stationId);
  if (!station) {
    return NextResponse.json({ error: "역을 찾을 수 없습니다." }, { status: 404 });
  }

  try {
    const data = await getArrivalsForStation(station);
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=20, stale-while-revalidate=20",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "도착 정보를 불러오지 못했습니다.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
