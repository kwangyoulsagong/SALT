---
id: SLICE-MONEY-S1f-HOUSEHOLD-CATEGORIES-ACCOUNTS
title: 루트 > 가계부 > 내 분류·통장 쪼개기 슬라이스
priority: high
labels: [슬라이스, 루트]
created: 2026-11-05
status: done
revised: 2026-12-03
---

## Summary

가계부의 내 분류와 통장 쪼개기 슬라이스를 정의한다.

기본 12개에 없는 분류를 만들고 고치고 보관할 수 있고, 소득을 급여, 생활비, 저축, 비상금 통장 넷으로 나눠 이름표를 붙인다. 묶음, 몫, 어느 봉투인지는 서버가 정한다.

---

## 범위

### 영역

| 영역 | 내용 |
|---|---|
| 서버 | 통장 쪼개기 `account_split`, 사용자 분류 (SRV-REQ-046) |
| DB | `custom_category`, `account_split`, 마감 사본 CHECK (DB-REQ-038) |
| BFF | 분류 경로 4개, 월 화면 `categories`, 제안 `categories`, 예산 `salaryShare` (BFF-REQ-048) |
| 프론트 | 통장 쪼개기, 내 분류 관리, 칩, 이름 (FE-REQ-057) |
| 이벤트 | `household.ExpenseRecorded` 의 `category` 에 사용자 분류 꼴 (SRV-REQ-044) |

### 내 분류

| 항목 | 값 |
|---|---|
| 키 | `u_` + 12자리 난수. 이름을 바꿔도 지난 지출이 따라온다 |
| 묶음 | needs 또는 wants. 사용자가 고른다. 바꾸면 이번 달 50/30/20 봉투도 옮긴다 |
| 상한 | 보관하지 않은 분류 20개. 넘으면 409 `CATEGORY_TOO_MANY` |
| 같은 이름 | 대소문자 구분 없이 409 `CATEGORY_NAME_TAKEN` |
| 지우기 | 보관한다. 고르는 칸에서만 빠지고 지난 지출, 봉투, 템플릿은 이름 그대로 |
| 보관한 분류의 봉투 | 지금 예산에 있으면 다시 저장된다. 편집기에 `(지운 분류)` 로 보이고 비우면 빠진다. 새 봉투는 거절 |
| 보관한 분류의 고정비 후보 | `지운 분류예요. 매달 적을 분류를 골라 주세요` 와 분류 칩. 고르기 전에는 버튼이 꺼진다 |
| 화면 이름 | 기본 분류는 프론트 문구, 내 분류는 서버 이름 |

### 통장 쪼개기

| 대상 | 값 |
|---|---|
| 급여 통장 | 소득 − 생활비 − 저축 − 비상금. 저장하지 않는다 |
| 급여 통장 지출 | 반복 템플릿으로 적은 지출 |
| 생활비 통장 지출 | 나머지 지출 |
| 저축, 비상금 | 지출이 들지 않는다. 0 이면 빈 칸 |
| 셋의 합이 소득 초과 | 400 |
| 실제 계좌 연결 | 없다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: SRV-REQ-046 FR-7·22 · DB-REQ-038 FR-2·3·17 · BFF-REQ-048 FR-4 · FE-REQ-057 FR-6·12 · SRV-REQ-044 이 파일
- **2026-11-05**: done. `96c7c5b4`, `d6085b85`, `3269eef3`, `6b1aa765`, `a45d4cd5`, `65cc66ad`. 검증 `requirements/reports/checklists/MONEY-S1f-household-categories-accounts.md`
