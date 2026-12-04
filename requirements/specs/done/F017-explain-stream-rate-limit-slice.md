---
id: F017-explain-stream-rate-limit-slice
title: 루트 > 투자 > 해설 스트림 호출 제한 슬라이스
labels: [슬라이스, 투자]
created: 2026-12-04
---

## Summary

해설 스트림에 사람마다 호출 제한을 두는 슬라이스를 정의한다.

서버는 로그인한 사람마다 1분에 30번을 넘으면 스트림을 열기 전에 `429`로 거절하고 다시 부를 수 있기까지 남은 초를 알린다. BFF 는 그 응답을 그대로 옮기고, 화면은 스트림이 실패했을 때처럼 패널이 받은 해설을 보여 준다.

---

## 범위

| 영역 | 내용 |
|---|---|
| 서버 | 해설 스트림 호출 제한 (SRV-REQ-247) |
| BFF | 바꾸지 않음 — `429` 와 `Retry-After` 를 이미 옮긴다 |
| 프론트 | 바꾸지 않음 — 스트림 실패 때 패널의 해설을 보여 준다 |

---

## Changelog

- **2026-12-04**: 처음 작성 · done. 검증 `requirements/reports/checklists/F017-explain-stream-rate-limit.md`, 회고 `requirements/reports/retrospects/F017-explain-stream-rate-limit.md`
