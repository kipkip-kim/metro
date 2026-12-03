# WORK_LOG

## 2026-12-03
- Next.js + TypeScript + Tailwind 기반 지하철 도착정보 PWA 목업 생성
- 서울 실시간 도착정보 API 프록시 연결 구조 추가 (`SUBWAY_API_KEY` 있을 때 실시간, 없으면 목업)
- TAGO 시간표 보조 연결 구조 추가 (`SUBWAY_API_KEY`, `TAGO_API_KEY` 있을 때 빈칸 `시간표 기준` 보조)
- 역 검색, 주변 역 선택, 30초 자동 새로고침, PWA manifest 추가
- 상단 역 정보 박스 컴팩트하게 조정, 모바일용 떠 있는 새로고침 버튼 추가
- PWA 아이콘/메타데이터 보강, 즐겨찾기(역 단위, localStorage) 추가

> **NEXT**: 배포된 앱에서 즐겨찾기 유지/실시간/시간표 보조 동작 확인하고 이상한 역 매핑 보정
