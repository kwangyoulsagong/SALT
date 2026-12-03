---
id: SRV-REQ-246
split_from: SRV-REQ-072
feature: F017
area: backend
kind: FIX
title: "투자 > 코인 뉴스 > 본문 덮임 계산 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-12-02
revised: 2026-12-03
status: in-progress
---

## Summary

제목이 본문으로 이어진 비율을 세는 규칙을 정의한다.

자기 행이나 같은 원문 주소의 다른 행이 게시 1시간 안에 본문을 가지면 덮은 것으로 센다.

---

## Feature Description

### 판정

| 상태 | 결과 |
|---|---|
| 자기 행이 1시간 안에 본문을 받음 | 덮음 |
| 같은 원문 주소의 다른 행이 1시간 안에 받음 | 덮음 |
| 그 밖 | 덮지 않음 |

- 패널 칸 점검, AI 본문 덮임 점검, 수집 모니터가 같은 규칙을 쓴다.
- 365일 동안 사실이 0건인 종목은 계속 결함으로 센다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-072` 첫 파일의 대응 줄 참고
