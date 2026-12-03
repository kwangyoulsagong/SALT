---
id: SRV-REQ-206
split_from: SRV-REQ-047
feature: F014
area: server
kind: API
title: "금융 팁 > 발행 검사 기능 정의"
priority: medium
labels: [기능 정의, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips-publish-expiry.md
---

## Summary

금융 팁 원문을 발행할 때의 검사를 정의한다.

메타 정보가 빠지거나 법적 선을 넘는 문장이 있으면 빌드와 서버 기동이 실패한다.

---

## Feature Description

### 메타

| 항목 | 규칙 |
|---|---|
| 필수 8칸 | 제목, 요약, 출처 URL, 출처 이름, 작성일, 검수일, 기준 연도, 유효기한 |
| 날짜 | 순서가 맞아야 한다 |
| 출처 | `https`의 `.go.kr`와 정해진 공공기관 |
| 그 밖 | 본문 문단, 트리거, 맥락 |
| 예약 slug | `cards`는 쓸 수 없다 |

### 막는 문장

| 종류 | 예 |
|---|---|
| 상품명 | 업권 꼬리가 붙은 이름, 이름 + 은행/카드 |
| 비교, 가입 | 금리 비교, 가입 링크(본문 URL 0개) |
| 말투 | 명령형, 완곡 권유, 확신 |
| 투자 | 종목 6자리, 매매 시점 |

- 법무 확인 전에는 공개하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-047` 첫 파일의 대응 줄 참고
