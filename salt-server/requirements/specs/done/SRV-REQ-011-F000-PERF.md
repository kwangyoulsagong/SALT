---
id: SRV-REQ-011
feature: F000
area: srv
kind: PERF
title: "투자 · 뉴스 > 정리·편집 > 응답 시간 예산 성능 정의"
priority: medium
labels: [성능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

정리와 편집 범위의 서버 요청별 응답 시간 상한을 정의한다.

새 계산 기능이 없으므로 기존 요청이 아래 시간 안에 끝나면 된다.

---

## Requirements

### 예산

| 요청 | 상한 |
|---|---|
| `GET /api/investment/market/overview`(`limit=100`) | 300ms |
| `GET /api/investment/watchlist` | 150ms(현재가 포함) |
| `GET /api/investment/crypto/:symbol/chart?period=minute` | 200ms(5분봉 30개) |
| `GET /api/news?symbol=&limit=5` | 100ms |
| `GET /api/portfolio/summary` | 200ms |
| `GET /api/investment-notifications` | 100ms |
| 닫은 기능의 410 응답 | 10ms |
| `GET /api/investment/search` | 150ms(검색 쿼리 30ms + 관심 · 보유 목록 한 번씩) |
| `POST /api/investment/watchlist` | 150ms(상한 판정 포함) |
| `GET /api/news`(북마크 여부 포함) | 120ms |
| `GET /api/news/bookmarks` | 100ms |
| 북마크 추가 · 해제 | 100ms |
| `GET /api/goals`(수량 진행률 포함) | 150ms |

- 초대, 로그인, 알림은 Kotlin 서비스가 맡는다(`SRV-REQ-048`).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3 · 4 · 30 · 31 SRV-REQ-011-02 · FR-52 · 60~63 SRV-REQ-011-03 · 예산 표 이 파일 · 나머지 FR(1 · 2 · 5 · 10~14 · 20~23 · 32 · 33 · 40~42 · 50 · 51)은 대체
- **2026-11-19**: FR 대조 뒤 done(`WEB-perf-req-close-slice.md`). 정리 전후 비교 FR 은 기준값이 없어 대체, 초대 · 알림은 Kotlin 으로 대체. 남은 규칙은 `performance-database.md`
- **2026-11-06**: 옛 3단계 온보딩 은퇴(`SRV-REQ-048` · `BFF-REQ-046` · `FE-REQ-055`)
- **2026-10-30**: 검색 실측, 서버 시세 작업 유지로 정정(`SRV-REQ-007`, `F000-asset-search-slice`)
- **2026-09-21**: 검색 · 북마크 · 목표 수량 예산 추가
- **2026-09-09**: 처음 씀(`SRV-REQ-008`~`010` · `DB-REQ-004`)
- 참조: `DB-REQ-003`, `MONEY-S3a-identity-shell-slice`, `FEATURE-015`
