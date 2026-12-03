---
id: SLICE-MONEY-F0-DOMAIN-ZONES
title: 돈 관리 > 도메인 zone 골격 슬라이스
priority: high
labels: [슬라이스, 돈 관리]
created: 2026-11-02
status: done
revised: 2026-12-03
---

## Summary

zone 을 도메인 단위로 나누는 규칙과 골격을 넣는 슬라이스를 정의한다.

레지스트리에 zone 5개(`shell`, `invest`, `savings`, `household`, `tips`)를 두고 rewrites 와 lint 규칙이 이 레지스트리를 따른다. 화면 이전은 이 슬라이스에 없다.

---

## 범위

| 항목 | 동작 |
|---|---|
| zone id | 도메인 이름. BFF 경로, 서버 서비스와 같은 이름 |
| 레지스트리 | JSON 파일 하나를 TS 와 CommonJS 가 함께 읽고 대조 테스트로 묶는다 |
| `hostedIn` | 경로의 주인 zone 과 지금 화면을 서비스하는 앱을 나눠 적는다 |
| rewrites | `fallback` 단계에 둔다. 셸에 화면이 있는 동안은 셸이 받는다 |
| lint | 도메인 경계 축을 더하고 zone 규칙은 레지스트리 전체를 본다 |
| 삭제 | `web-tax` |

### 제외

- 투자와 저축 화면 이전(FE-REQ-053, 056)
- 운영 환경의 경로 라우팅(OPS-001)

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FE-REQ-052 FR-1~8, FE-REQ-007 FR-2, 3, 33, FE-REQ-009 FR-20~26, FE-REQ-008, 035, 044, 053, 056, ADR-002, ADR-005 는 이 파일
- **2026-11-02**: 슬라이스 작성, 완료
