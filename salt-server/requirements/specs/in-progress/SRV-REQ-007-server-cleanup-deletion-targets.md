---
id: SRV-REQ-007
area: srv
kind: ARCH
title: "공통 > 서버 정리 > 삭제 대상 구조 정의"
priority: high
labels: [구조 정의, 공통]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (A절 FR-1~5, B절 FR-10~14)
---

## Summary

서버에서 지우는 죽은 코드의 기준과 대상을 정의한다.

참조가 0건임을 확인한 것만 지우고, 원장 데이터는 한 행도 줄지 않는다.

---

## Requirements

### 삭제 대상

| 대상 | 확인 |
|---|---|
| `AIAnalysisSession`, `AIAnalysis`, `AnalysisStatus`, `PredictionType` | 서버와 BFF의 참조 0건. `User`의 `analysisSessions`, `aiAnalyses` 관계 없음 |
| 커밋된 빌드 산출물(`src/**/*.js`, `*.d.ts`, `*.js.map`) | `git ls-files` 0건, `.gitignore`에 `dist` |
| `ACCOUNT_SELECTED` 이벤트 | 코드에 0건 |
| 랭킹, 이달의 저축왕, 소셜 저축, 저축 게임 | `README.md`를 v1/v2 두 부분으로 나눠 v2로 내린다 |

- 서버 시세 갱신 작업 `market-price-update`는 남긴다. 서버는 `market_assets`를, BFF 워커는 관심 목록과 보유 가격을 써서 겹치지 않는다.

### 순서와 안전

| 항목 | 기준 |
|---|---|
| 순서 | 프론트, BFF, 서버, Prisma 순 |
| 모델 삭제 전 | `pg_dump -Fc` 스냅샷과 복원 시험 1회 |
| 원장 3종 | 전후 행 수 같음 |
| 빌드 | `npm run build` 통과 |

### 지키는 것

| 대상 | 이유 |
|---|---|
| 코치 점수 엔진, 해설, 성적표, 익절 계획, 주문 전 체크, 행동 분석 | 제품의 핵심 |
| 시장, 뉴스, 포트폴리오, 기술 지표와 그 워커 | 화면과 새 기능의 입력 |
| `PortfolioTransaction`, `PortfolioHolding`, `PriceHistory` | 원장 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~5 이 파일 · FR-10~14 `SRV-REQ-121` · FR-15(남은 `investment-insight`, `user` 모듈 이관, `SRV-REQ-006` FR-33) 남은 일
  - 관련: `ADR-002`, `ADR-006`, `BFF-REQ-009`, `DB-REQ-003`, `DB-REQ-017`, `DB-REQ-020`, `FE-REQ-013`, `SRV-REQ-008`, `SRV-REQ-009`, `SRV-REQ-057`, `SRV-REQ-069`
- **2026-12-02**: 코인 판단 입력 셋 짝
- **2026-11-19**: 피드백 결함 고침 짝
- **2026-11-17**: F008 슬라이스 24 2단계 확인 3회차
- **2026-11-11**: `feat/f017-s1c-collection`: `market.worker` 에 5분봉 따라잡기
- **2026-11-10**: `market-price-update`(매분 · `market_assets` 의 유일한 정기 쓰기)의 쓰기를 한 문장으로
- **2026-10-30**: FR-1 닫힘 · FR-2 정정
- **2026-10-29**: 전수 조사
- **2026-10-28**: FR-11 닫힘
- **2026-10-27**: 동면 FR-10 · 12 · 13 · 14 구현, `to-do` → `in-progress`
