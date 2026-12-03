---
id: FE-REQ-374
split_from: FE-REQ-055
feature: F015
area: frontend
kind: UI
title: 설정 > 저장하는 것 · AI 로 가는 것 UI 정의
priority: high
labels: [UI 정의, 셸]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

저장 기록과 AI 전송 정보를 보이는 묶음의 UI를 정의한다.

`AI 로 가는 것` 을 먼저, 그 아래 서비스별 `저장하는 것` 을 보인다.

---

## Layout Explanation

### 내용

| 항목 | 값 |
|---|---|
| 설명 | `SALT 가 서비스마다 저장하는 기록과 AI 에 보내는 정보예요` |
| AI 전송 없음 | `내 기록은 AI 로 보내지 않아요. AI 해설은 모두에게 같은 시장 정보로만 만들어요` |
| AI 전송 있음 | `아래 정보 중 내 기록이 AI 로 가요` |
| 서비스 | 투자, 투자 적립, 가계부, 저축, 금융 팁, 알림, 계정. 순서는 서버 |
| 등급 배지 | `민감`, `금액`, `기록`, `등급 미정` |
| 항목 구분 | 쉼표 |
| 불러오는 중 | `저장하는 것을 불러오는 중` |
| 실패 | `불러오지 못했어요. 잠시 뒤 다시 열어 주세요` |

- 설정과 홈 문구에 `연결`, `연동`, 칭찬, 재촉을 쓰지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
