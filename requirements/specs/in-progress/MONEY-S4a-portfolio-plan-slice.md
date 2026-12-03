---
id: SLICE-MONEY-S4A-PORTFOLIO-PLAN
title: 루트 > 서버 > 밴드 적립 portfolio 이전 슬라이스
priority: medium
labels: [슬라이스, 루트]
created: 2026-11-26
status: in-progress
revised: 2026-12-03
---

## Summary

밴드 적립(`plan`)을 Kotlin portfolio 서비스로 옮기는 슬라이스를 정의한다.

경로, 응답, 오류 코드, 금액은 옛 Express 와 같다. 코치 대화의 주간 계획은 BFF 가 읽어 서버에 사실로 싣는다 (SRV-REQ-049).

---

## 범위

### 영역

| 영역 | 내용 |
|---|---|
| 서버 | `services/portfolio` 의 `/api/plan` 5개 경로. 옛 `src/plan` 삭제 (SRV-REQ-049) |
| DB | `plan_settings`, `weekly_plan_executions` 를 Flyway `portfolio.V1__baseline` 로. 옛 표 삭제, `svc_portfolio`, 예측 밴드 뷰 SELECT (DB-REQ-036) |
| 서버 | 코치 답 재료 `weeklyPlan` 은 `X-Salt-Weekly-Plan` 헤더로 받는다 (SRV-REQ-028, SRV-REQ-029) |
| BFF | 답 스트림 전에 `GET /plan/weekly` (BFF-REQ-027). `/plan`, `/portfolio/me/data`, `/portfolio/me/data-classification` 라우팅 (BFF-REQ-045). 내 데이터 서비스에 `portfolio` (BFF-REQ-046) |
| 프론트 | 서비스 이름표 `투자 적립` (FE-REQ-055) |

### 동작

| 항목 | 값 |
|---|---|
| 주간 계획 헤더 | 자산, 금액, 굳음만 담은 JSON 한 줄. 예산 400ms |
| 헤더를 못 만듦 | 싣지 않고 서버가 그 문장만 `불러올 수 없어요` |
| 예측 뷰 권한 | Prisma 마이그레이션이 준다. 뷰를 다시 만들면 권한을 다시 준다 |
| 쓰기 2개 경로 제한 | 사용자당 분당 30회 |
| 반올림 | `divide(…, 0, HALF_UP)` 한 번. 1,000원 단위 |
| 검증 | 도메인 사례 50개와 응답 키, 순서, 오류 코드 종단 시험. 그림자 실행은 하지 않는다 |

### 제외

| 대상 | 내용 |
|---|---|
| 보유, 거래, 평가, 리스크 | Express 에 남는다 |
| `TransactionRecorded` 발행 | 거래 쓰기가 Express 다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: SRV-REQ-049 FR-1(밴드 적립)·7 이 파일
- **2026-11-26**: 신규
