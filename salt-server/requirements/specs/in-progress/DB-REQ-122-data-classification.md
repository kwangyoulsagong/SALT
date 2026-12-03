---
id: DB-REQ-122
split_from: DB-REQ-040
feature: F015
area: db
kind: SCHEMA
title: "플랫폼 > 표 단위 민감 정보 등급 스키마 정의"
priority: high
labels: [스키마 정의, 플랫폼]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

사람 데이터를 담는 표에 민감 정보 등급 주석을 다는 규칙을 정의한다.

별도 등급 표 없이 표 주석 하나로 `무엇을 저장하나` 를 보여준다.

---

## Data Definition

### 표 주석

| 항목 | 내용 |
|---|---|
| 형식 | `COMMENT ON TABLE … IS '<record\|financial\|sensitive>: <설명>'` |
| 단위 | 표. 열마다 나누지 않는다 |
| 예 | `record: 알림 설정` |
| 적용 | Flyway 여섯(가계부, 저축, identity, 알림, 팁, ping)과 Prisma `20261113090000_data_classification` |
| AI 입력 목록 | 표가 아니라 코드가 가진다(`SRV-REQ-048`) |

- 서비스마다 사람 데이터 표와 개인 데이터가 아닌 표(이유 포함) 목록이 스키마의 모든 표를 덮는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6 이 파일
