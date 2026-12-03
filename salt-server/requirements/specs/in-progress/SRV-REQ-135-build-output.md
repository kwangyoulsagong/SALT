---
id: SRV-REQ-135
split_from: SRV-REQ-010
feature: F000
area: srv
kind: DATA
title: "플랫폼 > 빌드 산출물 커밋 금지 구조 정의"
priority: high
labels: [구조 정의, 플랫폼]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

빌드 산출물이 저장소에 들어가지 않는 규칙을 정의한다.

`salt-server/src` 아래 `.js`, `.d.ts`, `.js.map` 추적 파일은 0개다.

---

## Requirements

| 항목 | 요구 |
|---|---|
| 추적 파일 | `git ls-files 'salt-server/src/**/*.js'` 결과 0 |
| `.gitignore` | 산출물 패턴을 둔다 |
| 빌드 | `npm run build` 통과 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-40~42 이 파일
