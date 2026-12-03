import { getLineMeta } from "./stations";
import type { Arrival, ArrivalResponse, DirectionArrivals, Station } from "./types";

const DESTINATIONS: Record<string, [string, string]> = {
  "1": ["소요산 방면", "인천/신창 방면"],
  "2": ["외선(시계) 방면", "내선(반시계) 방면"],
  "3": ["대화 방면", "오금 방면"],
  "4": ["당고개 방면", "오이도 방면"],
  "5": ["방화 방면", "하남검단산/마천 방면"],
  "7": ["장암 방면", "석남 방면"],
  "8": ["암사 방면", "모란 방면"],
  "9": ["개화 방면", "중앙보훈병원 방면"],
  arex: ["서울역 방면", "인천공항2터미널 방면"],
  "gyeongui-jungang": ["문산 방면", "지평 방면"],
  "suin-bundang": ["왕십리 방면", "인천 방면"],
  sinbundang: ["신사 방면", "광교 방면"],
  sillim: ["샛강 방면", "관악산 방면"],
  "gimpo-gold": ["김포공항 방면", "양촌 방면"],
  seohae: ["일산 방면", "원시 방면"],
  gyeonggang: ["판교 방면", "여주 방면"],
};

// 목업용 다음 역 정보: 키는 "역ID:노선ID:방향(0|1)"
const NEXT_STATIONS: Record<string, string> = {
  "gangnam:2:0": "역삼",
  "gangnam:2:1": "교대",
  "gangnam:sinbundang:0": "신논현",
  "gangnam:sinbundang:1": "양재",
  "yeoksam:2:0": "선릉",
  "yeoksam:2:1": "강남",
  "seolleung:2:0": "삼성",
  "seolleung:2:1": "역삼",
  "seolleung:suin-bundang:0": "선정릉",
  "seolleung:suin-bundang:1": "한티",
  "samsung:2:0": "종합운동장",
  "samsung:2:1": "선릉",
  "gyodae:2:0": "서초",
  "gyodae:2:1": "강남",
  "gyodae:3:0": "고속터미널",
  "gyodae:3:1": "남부터미널",
  "sinnonhyeon:9:0": "사평",
  "sinnonhyeon:9:1": "언주",
  "sinnonhyeon:sinbundang:0": "논현",
  "sinnonhyeon:sinbundang:1": "강남",
  "hongdae:2:0": "합정",
  "hongdae:2:1": "신촌",
  "hongdae:arex:0": "공덕",
  "hongdae:arex:1": "디지털미디어시티",
  "hongdae:gyeongui-jungang:0": "서강대",
  "hongdae:gyeongui-jungang:1": "공덕",
  "seoul-station:1:0": "시청",
  "seoul-station:1:1": "남영",
  "seoul-station:4:0": "회현",
  "seoul-station:4:1": "숙대입구",
  "seoul-station:arex:0": "종착역",
  "seoul-station:arex:1": "공덕",
  "seoul-station:gyeongui-jungang:0": "신촌",
  "seoul-station:gyeongui-jungang:1": "용산",
  "city-hall:1:0": "종각",
  "city-hall:1:1": "서울역",
  "city-hall:2:0": "을지로입구",
  "city-hall:2:1": "충정로",
  "jongno3ga:1:0": "종로5가",
  "jongno3ga:1:1": "종각",
  "jongno3ga:3:0": "안국",
  "jongno3ga:3:1": "을지로3가",
  "jongno3ga:5:0": "광화문",
  "jongno3ga:5:1": "을지로4가",
  "jamsil:2:0": "잠실나루",
  "jamsil:2:1": "잠실새내",
  "jamsil:8:0": "몽촌토성",
  "jamsil:8:1": "석촌",
  "sillim:2:0": "신대방",
  "sillim:2:1": "봉천",
  "sillim:sillim:0": "당곡",
  "sillim:sillim:1": "서원",
  "sadang:2:0": "방배",
  "sadang:2:1": "낙성대",
  "sadang:4:0": "총신대입구(이수)",
  "sadang:4:1": "남태령",
  "wangsimni:2:0": "한양대",
  "wangsimni:2:1": "상왕십리",
  "wangsimni:5:0": "행당",
  "wangsimni:5:1": "마장",
  "wangsimni:gyeongui-jungang:0": "응봉",
  "wangsimni:gyeongui-jungang:1": "청량리",
  "wangsimni:suin-bundang:0": "청량리",
  "wangsimni:suin-bundang:1": "서울숲",
  "yeouido:5:0": "여의나루",
  "yeouido:5:1": "신길",
  "yeouido:9:0": "국회의사당",
  "yeouido:9:1": "샛강",
  "gwanghwamun:5:0": "서대문",
  "gwanghwamun:5:1": "종로3가",
  "pangyo:sinbundang:0": "청계산입구",
  "pangyo:sinbundang:1": "정자",
  "pangyo:gyeonggang:0": "성남",
  "pangyo:gyeonggang:1": "이매",
  "gimpo-airport:5:0": "개화산",
  "gimpo-airport:5:1": "송정",
  "gimpo-airport:9:0": "개화",
  "gimpo-airport:9:1": "공항시장",
  "gimpo-airport:arex:0": "마곡나루",
  "gimpo-airport:arex:1": "계양",
  "gimpo-airport:gimpo-gold:0": "종착역",
  "gimpo-airport:gimpo-gold:1": "고촌",
  "gimpo-airport:seohae:0": "능곡",
  "gimpo-airport:seohae:1": "검단오류",
  "konkuk:2:0": "구의",
  "konkuk:2:1": "성수",
  "konkuk:7:0": "어린이대공원",
  "konkuk:7:1": "뚝섬유원지",
  "nowon:4:0": "상계",
  "nowon:4:1": "창동",
  "nowon:7:0": "마들",
  "nowon:7:1": "중계",
};

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function makeArrival(minutes: number | null, destination: string, ended = false): Arrival {
  if (ended || minutes === null) {
    return {
      destination,
      minutes: null,
      label: "운행 종료",
      status: "ENDED",
    };
  }

  const label = minutes <= 0 ? "곧 도착" : `${minutes}분 후`;
  return {
    destination,
    minutes,
    label,
    trainType: "일반",
    status: minutes <= 0 ? "ARRIVING" : minutes <= 2 ? "APPROACHING" : "SCHEDULED",
  };
}

function buildDirection(station: Station, lineId: string, directionIndex: 0 | 1): DirectionArrivals {
  const meta = getLineMeta(lineId);
  const [dirA, dirB] = DESTINATIONS[lineId] ?? ["상행 방면", "하행 방면"];
  const direction = directionIndex === 0 ? dirA : dirB;
  const seed = hashString(`${station.id}-${lineId}-${directionIndex}`);
  const ended = seed % 7 === 0; // 일부 방향은 운행 종료 예시

  const firstMinutes = ended ? null : (seed % 5) + 1;
  const secondMinutes = ended ? null : firstMinutes! + ((seed % 4) + 3);
  const destination = direction.replace(" 방면", "행");
  const nextStation = NEXT_STATIONS[`${station.id}:${lineId}:${directionIndex}`] ?? "정보 없음";

  return {
    direction,
    nextStation,
    lineId,
    lineName: meta.name,
    lineColor: meta.color,
    upDown: directionIndex === 0 ? "상행" : "하행",
    first: makeArrival(firstMinutes, destination, ended),
    second: makeArrival(secondMinutes, destination, ended),
  };
}

export function getMockArrivals(station: Station): ArrivalResponse {
  const directions = station.lines.flatMap((lineId) => [
    buildDirection(station, lineId, 0),
    buildDirection(station, lineId, 1),
  ]);

  return {
    stationId: station.id,
    stationName: station.name,
    updatedAt: new Date().toISOString(),
    directions,
    source: "mock",
  };
}
