---
id: SLICE-F017-EXPLANATION-DAYS
title: "투자 > 해설 > 지난 날 해설 슬라이스"
priority: high
labels: [슬라이스, 투자]
created: 2026-11-26
status: in-progress
revised: 2026-12-03
---

## Summary

해설의 지난 날 보기 슬라이스를 정의한다.

해설 상자에서 `‹ ›` 로 저장된 지난 날의 해설과 그 뒤 실제 등락을 보고, 오늘 해설은 최근 흐름을 알고 쓴다.

---

## 범위

### 동작

| 항목 | 동작 |
|---|---|
| 서버 | 거래일 지문, 최근 흐름 재료(`explain-prompt@5`), 보존 5개와 30일간 날마다 1개, `GET /api/ai-coach/explanation/history` (SRV-REQ-063) |
| BFF | `GET /api/app/ai-coach/explanation/history` 중계와 검사 (BFF-REQ-057) |
| 화면 | 오늘에서 시작, 저장된 날만. 원문, `몇 시 기준`, 그 뒤 소식이 없다는 표시, 그날 판정, 그날과 그 뒤 등락 (FE-REQ-079) |
| 지난 날 | 다시 만들지 않는다 |
| 빗나간 날 | 같은 위치, 같은 모양으로 보인다 |
| 지문 | 날짜만 넣고 가격은 넣지 않는다 |
| 흐름 | 문장 재료일 뿐 판정, 점수, 성적에 쓰지 않는다. 부호를 붙여 방향을 검증한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: SRV-REQ-063 · BFF-REQ-057 · FE-REQ-079 이 파일
- **2026-11-26**: 신규
