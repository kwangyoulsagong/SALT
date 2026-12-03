---
id: SLICE-F000-API-ERROR-NORMALIZE
title: 루트 > 웹 API 에러 처리 슬라이스
priority: medium
labels: [슬라이스, 프론트]
created: 2026-10-28
revised: 2026-12-03
---

## Summary

웹의 API 에러 처리와 차트 기간 값의 슬라이스를 정의한다.

웹의 모든 요청 실패는 `ApiError { status, code, retriable }` 한 가지 모양이 되고, 다시 부를지는 `retriable` 로 판정한다. 코인 차트 기간은 `minute` 와 `day` 두 값이다.

---

## 범위

### 영역

| 영역 | 내용 |
|---|---|
| 프론트 | `ApiError` 정의를 공용 코어에 두고 웹은 다시 내보내 쓴다 (FE-REQ-007) |
| 프론트 | 코인 차트 기간은 시세 도메인의 열거 값 `minute`, `day` 다 (FE-REQ-012) |
| 서버 | 모르는 코인의 차트 요청은 404 `MARKET_SYMBOL_NOT_FOUND` 다 (SRV-REQ-009) |
| BFF | 지원하지 않는 차트 주기는 422 `MARKET_CHART_PERIOD_UNSUPPORTED` 다. 실패 본문에 `code` 가 붙는다 (BFF-REQ-025, BFF-REQ-007) |

### 결정

| 항목 | 값 |
|---|---|
| 화면별 에러 클래스 | 두지 않는다. 화면은 `status` 와 `code` 만 본다 |
| 초대 거부 에러 | 도메인 사유 코드를 가지므로 따로 둔다 |
| 본문 읽기 | `code` 만 읽는다. 서버의 `message` 원문은 화면에 보이지 않는다 |
| 410 응답 | 개발 환경에서 경고를 남긴다 |
| 계약 변경 | 추가만 한다 |

### 다시 부르기

| 실패 | 다시 부르기 |
|---|---|
| 5xx, 408 | 한다 |
| 429 | 하지 않는다. 다시 부를 시각은 서버의 `Retry-After` 를 따른다 |
| 그 밖의 4xx | 하지 않는다 |
| 소유자가 아닌 요청의 404 | 하지 않고 소유자 아님으로 판정한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FE-REQ-012 A FR-2, E FR-41~44, F FR-51 일부(`period` 열거), FR-40(재수출로 갈음) · FE-REQ-007 FR-32 · BFF-REQ-007 FR-52 이 파일
- **2026-10-28**: 처음 작성. 서버 차트 500 과 BFF `code` 누락 수정(`f74c34f`, `3f38160`), `ApiError` 를 공용 코어로 옮김(`2ff2ae6`)
