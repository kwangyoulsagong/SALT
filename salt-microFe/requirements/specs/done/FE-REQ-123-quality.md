---
id: FE-REQ-123
split_from: FE-REQ-006
title: "공통 > @repo/ui > 2차 확장 컴포넌트 성능 정의"
priority: high
labels: [성능 정의, 공통, design-system, component, a11y, ui, layout]
created: 2026-09-09
revised: 2026-12-03
updated: 2026-09-09
---

## Summary

2차 확장 컴포넌트가 함께 지켜야 하는 품질 기준을 정의한다.

---

## Requirements

| 구분 | 요구사항 |
|---|---|
| 스타일 | Vanilla Extract 정적 추출을 유지한다 |
| 애니메이션 | `transform` 과 `opacity` 만 쓴다 |
| 접근성 | `.claude/rules/a11y-policy.md` 를 따른다. 아이콘만 있는 버튼은 `label` 이 필수다 |
| 서버 렌더링 | `createPortal` 은 마운트한 뒤에만 쓴다. 렌더 중에 브라우저 API 를 읽지 않는다 |
| 호환성 | 기존 import 경로를 깨지 않는다. `loading`, `big`, `hero` 의 기본값은 기존 동작과 같다 |
| 반응형 | 너비 320px에서 깨지지 않는다 |
| 문서 | 새 컴포넌트마다 Storybook 예시를 두고 `docs/design-system/component-index.md` 를 갱신한다 |
| 번들 | 앱은 import 한 컴포넌트만 가져간다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-006 에서 나눔. 대응은 그 파일의 Changelog
