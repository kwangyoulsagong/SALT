---
id: FE-REQ-250
split_from: FE-REQ-071
feature: F019
area: frontend
kind: ARCH
title: 휴대폰 > 서비스 워커 구조 정의
priority: high
labels: [구조 정의, 휴대폰]
created: 2026-11-20
revised: 2026-12-03
source: "ADR-012"
---

## Summary

서비스 워커의 범위와 캐시를 정의한다.

`/m/sw.js` 가 `/m/` 만 맡는다. 정적 파일은 담아 두고 문서와 API 는 네트워크로 받는다.

---

## Requirements

### 등록

| 항목 | 값 |
|---|---|
| 범위 | `/m/` (루트 범위 등록 0) |
| 갱신 | `updateViaCache: 'none'`, 응답 `no-cache` |
| 등록 시점 | 운영 빌드만 |

---

### 캐시

| 대상 | 방식 |
|---|---|
| 설치 때 | `/m/offline` 한 장과 아이콘 |
| 정적 파일(`_next/static`, `/m/icons`) | 담아 둔 것 먼저 |
| 문서 이동 | 네트워크. 실패하면 오프라인 한 장 |
| 그 밖(API, RSC) | 가로채지 않는다 |
| 판이 바뀜 | 옛 캐시를 지운다 |

- 오프라인 화면의 내용은 `FE-REQ-073`, 푸시 알림은 `FE-REQ-078`.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
