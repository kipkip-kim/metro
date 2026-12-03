# WORK_LOG

## 2026-12-03
- Next.js + TypeScript + Tailwind 기반 지하철 도착정보 PWA 목업 생성
- 서울 실시간 도착정보 API 프록시 연결 구조 추가 (`SUBWAY_API_KEY` 있을 때 실시간, 없으면 목업)
- TAGO 시간표 보조 연결 구조 추가 (`TAGO_API_KEY` 있을 때 빈칸 `시간표 기준` 보조)
- 역 검색, 주변 역 선택, 30초 자동 새로고침, PWA manifest 추가

> **NEXT**: Vercel에 배포하고 환경변수(`SUBWAY_API_KEY`, `TAGO_API_KEY`) 설정 후 실제 모바일에서 동작 확인
