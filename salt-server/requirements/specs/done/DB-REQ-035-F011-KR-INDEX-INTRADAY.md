---
id: DB-REQ-035
feature: F011
area: db
kind: DATA
title: "시장 > 국내 지수 장중 분 기록 스키마 정의"
priority: high
labels: [스키마 정의, 시장]
created: 2026-10-30
revised: 2026-12-03
status: done (2026-11-02)
source: salt-server/requirements/specs/done/SRV-REQ-042-F011-KR-MARKET-SUMMARY.md
---

## Summary

국내 지수의 장중 분 단위 값을 쌓는 `kr_index_ticks` 표와, 지수 최신값 표 `kr_index_quotes` 에 더한 고가 · 저가 · 거래대금 열을 정의한다. 요약 띠 스파크라인이 이 값을 읽는다.

`kr_index_quotes` 는 지수 코드당 최신 한 행이라(덮어쓰기) 장중 선을 그릴 수 없다. 매분 수집 회차가 이미 돌므로 그 값을 쌓는다.

## Data Definition

### kr_index_ticks — 지수 분 기록 (FR-1)

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `code` | 문자열 | 지수 코드 |
| `at` | 시각(UTC) | 분 단위로 내린 시각 |
| `value` | `Decimal(18,4)` | 그 분의 지수 값 |

- 기본키는 `PRIMARY KEY (code, at)`. 같은 분에 두 번 쓰면 1행이다(upsert).
- 쓸 때 `date_trunc('minute', …)` 로 분을 내리고 `ON CONFLICT DO UPDATE` 로 쓴다.
- 쓰는 곳은 지수 회차(`PollKrIndices`)의 정규장 · 종가 단일가 회차뿐이다. 장전 · 장후엔 지수가 안 움직인다.
- 마이그레이션은 1개이며 표 추가만 한다. 되돌리기는 표 삭제이고 원장과 무관하다(FR-4). 파일은 `20261102160000_kr_index_ticks`.

| 항목 | 내용 |
|---|---|
| 읽기 (FR-3) | `(code, at)` 기본키로 지수마다 마지막 기록의 KST 날짜 범위를 읽는다. 장 전 · 휴장엔 직전 거래일 선이 나온다 |
| 양 | 지수 2종 × 390분, 하루 약 780행 |
| 실행 계획 | `EXPLAIN` 결과 기본키 역순 1행 + 범위 스캔 0.18ms |
| 보존 (FR-2) | 달력 10일. 장 마감 뒤 15:50 KST 에 하루 한 번(`kr-index-ticks-prune`) 한 문장 `DELETE` 로 지운다 |
| 보존 이유 | 하루 약 780행이라 나눠 지울 크기가 아니다(`performance-database.md` §8 은 대량 정리 규칙). 달력 10일이면 긴 연휴에도 3거래일 이상이 남는다 |

### kr_index_quotes — 추가 열 (FR-5)

대표 칸 아래 줄에 쓸 값이다(`SRV-REQ-042` FR-2). KIS 지수 응답이 이미 주던 값을 버리고 있었다. 세 열 모두 nullable 이다.

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `high` | `Decimal(18,4)` | 고가(포인트). KIS `bstp_nmix_hgpr` |
| `low` | `Decimal(18,4)` | 저가(포인트). KIS `lwpr` |
| `trade_value` | `Decimal(38,10)` | 거래대금(원). KIS `acml_tr_pbmn`(백만 원)을 원으로 바꿔 저장 |

- 별도 마이그레이션(목적 하나씩). 파일은 `20261102160100_kr_index_quote_range`. 되돌리기는 열 삭제다.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. FR 표의 상태 열을 본문 정의로 풀었다
  - 구현: `feat/kr-market-summary` 브랜치, 로컬 DB 적용
  - 확인: 검증은 `salt-server/requirements/reports/checklists/DB-REQ-035.md`
  - 정정(2026-11-02): FR-2 보존을 "3거래일 — 정리는 기존 정리 워커에 나눠 지우기"에서 "달력 10일 · 15:50 KST 하루 한 번 한 문장 DELETE"로 옮겼다. FR-3 "오늘" 대신 "지수마다 마지막 기록의 KST 날짜"로 했다. FR-5 추가
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-server/src/market/application/__tests__/krSupplement.test.ts` — 테스트를 새 계약으로 — 비소유자 거절 단언을 "누구나 · 키 꺼짐만 숨김"으로
- **2026-11-02**: 구현 · done. FR-2 보존을 달력 10일 · 하루 한 번 정리로 정정, FR-3 "오늘" → 마지막 기록 날짜, FR-5(지수 고가 · 저가 · 거래대금 열) 추가. 원장 3종 무관
- **2026-10-30**: 신규(to-do)
