---
id: SRV-REQ-068
feature: F010
area: backend
kind: FIX
title: "코치 > 코인 판단 대상 고정 유니버스 스키마 정의 — 관심 · 보유가 비어도 판단 원장 코인 표본이 끊기지 않는다"
priority: high
labels: [스키마 정의, 코치]
created: 2026-12-02
revised: 2026-12-03
status: in-progress
source: "예측 운영 점검 `ledger:judgment_ledger missing` 7/7일 · 원장 코인 행 11-20 뒤 0 실측 → 사용자 \"베스트케이스로 · 고쳐야지\""
---

## Summary

코인 판단 대상을 사람의 관심 · 보유와 무관한 고정 유니버스로 정하는 규칙을 정의한다. `public.judgment_ledger` 코인 라이브 행이 2026-11-20 뒤로 0 이었다(라이브 IC `rule-ic@1` 의 표본 — 첫 보기 11-23). 코치 추적 자산(`TrackedAssetAdapter`)의 코인은 관심 ∪ 보유였고, 관심 6 이 전부 국내 · 코인 보유 0 이 되자 대상이 비었다.

국내는 이미 사람의 목록과 무관한 시세 유니버스(`krJudgmentUniverse`)를 쓴다. 코인도 같은 모양으로 거래대금 상위 N 중 일봉이 충분한 종목을 날마다 고정한다.

## Data Definition

### 서비스 · 단계 · 테이블 · BFF (msa §1)

| 질문 | 답 |
|---|---|
| ① 서비스 | `market`(유니버스) + `coach`(추적 자산 ACL) — 코치가 market 공개 API 로만 |
| ② 단계 | Express |
| ③ 테이블 | 표 변경 0 · 원장은 coach 주인 그대로 |
| ④ BFF | 무변경 |

### 유니버스 출처와 결정

`rule-ic@1` 사전등록(`salt-forecast/preregistration/2026-09-27-rule-ic.toml`)에 라이브 표본 유니버스는 따로 없다(`[live]` 는 "서버 judgment_ledger" 뿐). 그래서 같은 사전등록 안의 두 규칙을 잇는다.

| 근거 | 내용 |
|---|---|
| ① 표본 | "업비트 원화 마켓 · 상장 60일이 지난 종목"(`protocol.universe`, `rule_ic.py` `MIN_AGE_DAYS = 60`) |
| ② 체결 대리 유니버스 | "거래대금 상위 30"(`whale_proxy.universe`). IC 는 날짜당 20 종목 미만이면 그날을 뺀다 — 30 은 그 위 |
| 결정 | 거래대금 상위 N(`CRYPTO_JUDGMENT_UNIVERSE_TOP_N` 기본 30) 중 일봉 ≥ `CRYPTO_JUDGMENT_MIN_DAILY_BARS`(기본 60) · 그날(UTC — 원장 `as_of_date`) 첫 선택을 하루 내내 쓴다 |
| 스테이블코인 | 처음엔 빼지 않는다 — 사전등록 표본이 빼지 않았다(라이브와 과거 프로토콜을 같게). 이후 뺐다(Changelog 2026-12-02) |

### 규칙 `domain/policy/cryptoJudgmentUniverse` (FR-1)

- 거래대금 순서 · 일봉 문턱 · 앞 N · 대문자 · 중복 접기 · N=0 끔.

### `ResolveCryptoJudgmentUniverse` (FR-2)

| 항목 | 내용 |
|---|---|
| 후보 | N × 3 |
| 고정 | UTC 날짜마다 첫 선택 고정(프로세스 메모리) |
| 빈 선택 | 굳히지 않는다 |
| 실패 | 전날 목록을 쓴다. 전날도 없으면 던진다 |

### 설정 (FR-3)

| env | 범위 | 기본 |
|---|---|---|
| `CRYPTO_JUDGMENT_UNIVERSE_TOP_N` | 0~100 | 30 |
| `CRYPTO_JUDGMENT_MIN_DAILY_BARS` | 1~400 | 60 |

- 서버 `env` 로만 둔다. 코드 상수는 0 이다.

### 추적 자산 (FR-4)

- market 공개 API `cryptoJudgmentUniverse()` 를 둔다.
- 코치 추적 자산 = 관심 ∪ 보유 ∪ 코인 유니버스 ∪ 국내 유니버스.
- 유니버스 실패는 그 칸만 비운다(회차 전체를 세우지 않음).

### 같은 추적 목록을 쓰는 곳 (FR-5)

- 판단 원장(`PublishJudgmentLedger`) · 스냅샷(`SnapshotSymbolJudgments`) · 패널 칸 실측 · LLM 배치(회차 상한 그대로)가 같은 추적 목록을 쓴다 — 원장 코드 무변경.

### 대형 체결 수집 (FR-6)

- 대형 체결 수집이 유니버스를 더한다 — 일봉 문턱으로 상위 50 밖까지 내려간 종목의 재료(대형 체결)가 비지 않게.

### 지난 빈 날

- 2026-11-21 ~ 12-02 는 되살릴 수 없다 — 원장은 그날의 재료로만 쓰고 불변이다(UPDATE 차단 트리거).
- 라이브 IC 의 코인 표본은 재기동 날부터 다시 쌓인다.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 확인: FR-1~6 done(구현 · 실데이터 확인 2026-12-02, `fix/srv-req-067-069-coin-judgment-inputs`, 루트 `requirements/specs/in-progress/F010-coin-judgment-inputs-slice.md`)
  - 확인(수용 기준): 규칙 경계 시험(일봉 60 듦 · 59 빠짐 · 기록 없음 0 · 순서 · N · 끔 · UTC 날짜 경계) [x]
  - 확인(수용 기준): 유스케이스 시험(N × 3 · 같은 날 재선택 0 · 다음 날 다시 · 빈 선택 · 실패 → 전날 · N=0 조회 0) · 추적 자산 ACL 시험(관심 · 보유 0 이어도 유니버스 · 실패 내성) · 대형 체결 합집합 [x]
  - 확인(수용 기준): 실데이터 — 지금 DB 로 30종목(후보 90 · 19ms) · 재료 실측 30/30 가격 있음 [x]
  - 확인(수용 기준): 운영 재기동 뒤 다음 UTC 날 원장 코인 행 ≥ 20 · 예측 `ops_check` `ledger:judgment_ledger` 정상 [ ]
- **2026-12-02**: 스테이블코인을 유니버스에서 뺌(설정 `CRYPTO_JUDGMENT_EXCLUDE` 기본 USDT · USDC · USDS · USDE · DAI · FDUSD · TUSD · PYUSD · USD1) — 실데이터 거래대금 1위가 USDT · 상위 30 에 USDS. 판단 · 심리가 뜻이 없고 라이브 IC 표본에 잡음. `rule-ic@1` 은 라이브 표본 유니버스를 정하지 않아 어긋나지 않음. 관심 · 보유로 넣은 종목은 그대로
- **2026-12-02**: 신규 · FR-1~6 구현 · 실데이터 확인(`fix/srv-req-067-069-coin-judgment-inputs`, 루트 `requirements/specs/in-progress/F010-coin-judgment-inputs-slice.md`)
