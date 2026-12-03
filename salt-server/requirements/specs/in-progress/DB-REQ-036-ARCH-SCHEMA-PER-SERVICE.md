---
id: DB-REQ-036
area: db
kind: ARCH
source: requirements/decisions/ADR-006-server-msa-kotlin.md
title: "플랫폼 > 서비스별 스키마 · DB 계정 스키마 정의"
priority: high
labels: [스키마 정의, 플랫폼]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

서비스마다 자기 스키마와 DB 계정을 두는 구조를 정의한다.

물리 DB 는 하나이고, 서비스 계정은 자기 스키마만 읽고 쓴다.

---

## Data Definition

### 스키마

`identity`, `savings`, `household`, `content`, `market`, `portfolio`, `coach`, `notification`, `forecast`

| 항목 | 규칙 |
|---|---|
| DB 계정 | 서비스마다 `svc_<service>` 하나. 스키마 주인도 같은 계정 |
| 다른 스키마 | 권한 없음. `REVOKE ALL FROM PUBLIC` |
| 아직 안 옮긴 서비스 | 계정은 로그인 불가(`NOLOGIN`) |
| 정의 파일 | `salt-platform/db/roles.sql` |
| 되돌리기 | `roles-rollback.sql`. 빈 스키마만 지우고 `CASCADE` 없음. 기존 `forecast` 유지 |
| `ping` | 플랫폼 점검용(`SRV-REQ-043`). 주인 표 밖 |
| `forecast` | 이미 분리돼 있고 예측이 주인(`ADR-007`) |

- 예: `svc_ping` 이 `savings` 의 표를 읽으면 권한 오류(42501)가 난다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일 · FR-2 DB-REQ-036-02 · FR-3 · 7 DB-REQ-036-03 · FR-4~6 · 8 · 9 DB-REQ-036-04
- **2026-11-26**: portfolio 의 계획 표 둘을 Flyway 로 이전, `svc_portfolio` 로그인(`MONEY-S4a-portfolio-plan-slice`)
- **2026-11-12 ~ 11-19**: 서버 S3 로 사용자 외래 키 끊기, export 뷰 추가(`MONEY-S3b-identity-accounts`, `DB-REQ-043` · `FC-REQ-028`, `SRV-REQ-053` · `SRV-REQ-044`, `BFF-REQ-045` · `BFF-REQ-052`, `FE-REQ-063`)
- **2026-11-03 ~ 11-09**: S0~S3a: `roles.sql` 로컬 적용, savings · household · content · notification · identity 로그인, 주인 표와 경계 참조 목록(`SRV-REQ-043` · `SRV-REQ-049`, `FC-REQ-025` · `FC-REQ-027`). 남은 것은 판정 원장 UPDATE 확인과 스키마 이동 왕복 시험
- **2026-10-30**: 처음 씀(`ADR-006`)
- 참조: `DB-REQ-042`, `DB-REQ-044`, `DB-REQ-003`, `F003-v2-s2-plan-server-slice`, `F006-position-overview-slice`, `F017-v4-stage5-ontology-slice`, `MONEY-S2c-notification-slice`, `MONEY-S2a-tips-content-slice`, `MONEY-S0-platform-slice`, `F011-kr-market-summary-slice`
