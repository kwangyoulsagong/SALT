---
id: FE-REQ-120
split_from: FE-REQ-006
title: "공통 > @repo/ui > 안내와 목록 컴포넌트 UI 정의"
priority: high
labels: [UI 정의, 공통, design-system, component, a11y, ui, layout]
created: 2026-09-09
revised: 2026-12-03
updated: 2026-09-09
---

## Summary

안내 문구, 글자 버튼, 목록 줄에 쓰는 `@repo/ui` 컴포넌트의 UI를 정의한다.

지금 바로 읽어야 하는 경고에는 `BottomInfo` 가 아니라 `Banner` 를 쓴다.

---

## Layout Explanation

### BottomInfo

| Property | Value |
|---|---|
| 위치 | 화면 맨 아래 |
| 제목 | `안내`(기본), `t8` Bold |
| 목록 | `t8`, `text.tertiary`, 항목 사이 2px |
| Background | `neutral.50` |

---

### TextButton

| Property | Value |
|---|---|
| 모양 | 배경과 테두리 없음, SemiBold |
| tone | `brand`(기본), `neutral`, `danger` |
| size | `sm`(`t7`), `md`(`t6`, 기본) |
| chevron | 오른쪽 화살표(14px 또는 16px) |

---

### ListFooter

| Property | Value |
|---|---|
| 위치 | `ListGroup` 마지막 줄 |
| 최소 높이 | 52px |
| 구성 | 설명 글(`t7`)과 버튼 자리 |
| 위 선 | 1px `border.light` |

---

### Agreement

| Property | Value |
|---|---|
| 전체 동의 줄 | `약관에 모두 동의합니다`, 높이 최소 56px, `t5` Bold |
| 일부만 선택 | 전체 동의 체크박스가 중간 상태 |
| 필수 표시 | `brand.primary` |

---

### BoardRow

| Property | Value |
|---|---|
| 용도 | 커뮤니티 글 한 줄 |
| 제목 | 1줄, `t6` SemiBold |
| 본문 | 2줄까지, `t7` |
| 아래 정보 | 글쓴이, 시간, 댓글 수, 좋아요 수(`t8`) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-006 에서 나눔. 대응은 그 파일의 Changelog
