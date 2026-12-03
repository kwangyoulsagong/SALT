---
id: SRV-REQ-180
split_from: SRV-REQ-040
feature: F011
area: server
kind: FUNC
title: "시장 > 국내 주식 > 종목 로고 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md
---

## Summary

국내 종목 로고를 어디서 가져올지 정하는 동작을 정의한다.

흐리지 않은 로고만 쓰고, 없으면 화면이 이니셜을 그린다.

---

## Feature Description

| 항목 | 동작 |
|---|---|
| 시각 | 매일 07:50 과 서버 시작 |
| 찾는 순서 | logo.dev 후보 도메인(DART 키가 있을 때), 종목 코드, 둘 다 흐리면 없음 |
| 흐림 기준 | 선명도 0.6 미만 |
| 받기 실패 | 판정을 미루고 기존 값을 둔다 |
| 저장 | 출처만. 주소는 읽을 때 지금 키(`KR_LOGO_DEV_TOKEN`, `pk_` 키만)로 만든다 |
| 크기 | 128px |
| 쓰지 않는 원천 | FMP, 국내 증권 앱과 포털의 이미지 서버 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-32 (SRV-REQ-040 에서 나눔)
- **2026-10-08**: 선명도 판정과 128px
