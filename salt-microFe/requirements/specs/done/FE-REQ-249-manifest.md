---
id: FE-REQ-249
split_from: FE-REQ-071
feature: F019
area: frontend
kind: ARCH
title: 휴대폰 > PWA 설치 정보 구조 정의
priority: high
labels: [구조 정의, 휴대폰]
created: 2026-11-20
revised: 2026-12-03
source: "ADR-012"
---

## Summary

PWA 매니페스트와 문서 메타를 정의한다.

`/m/manifest.webmanifest` 로 홈 화면에 `/m/home` 에서 시작하는 단독 창 앱을 설치한다.

---

## Requirements

### 매니페스트

| 항목 | 값 |
|---|---|
| `id` · `scope` | `/m/` |
| `start_url` | `/m/home` |
| `display` | `standalone` |
| `lang` | `ko` |
| `theme_color` · `background_color` | 흰색 |
| 아이콘 | 192 · 512 (any), 512 (maskable) |
| Cache-Control | `no-cache` |

---

### 메타

- `<link rel="manifest">`, `apple-touch-icon`(180), `viewport-fit=cover` 는 `/m` 에만 둔다.
- `/m` 문서는 검색에 노출하지 않는다.
- 아이콘 원본은 `@repo/tokens` `BRAND_MARK` 이고 `pnpm brand:icons` 가 만든다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
