---
name: deliver
description: "Phase 4: SALT Server 변경 결과를 요약하고 검증/잔여 리스크를 정리한다"
argument-hint: <변경 요약 또는 PR 메모>
---

# 4단계: 전달

## 산출물

아래 형식으로 결과를 정리한다.

```text
## 변경 요약
- 파일 — 내용

## API/DB 영향
- endpoint/request/response/status 변경
- Prisma schema/migration 영향

## 검증
- 실행한 명령 — 결과
- 실행하지 못한 명령 — 이유
- 실데이터 · 받는 화면 · 버그 검증 회차 — 체크리스트 행(루트 `validate-procedure.md` §4, done 검사 7번)

## 잔여 리스크
- 리스크 — 후속 조치
```

## 주의

- 검증하지 않은 내용을 완료로 쓰지 않는다.
- API 계약이 바뀌었으면 프론트 영향 파일이나 문서 갱신 필요 여부를 명시한다.
- migration이 있으면 적용 순서와 rollback 주의점을 적는다.

## done 전 검사 (`DEV-001`)

- 커밋 · PR 본문 전에 루트에서 `node scripts/check-done.mjs` — 실패가 0 이 될 때까지 고친다(주인 REQ 문서 · 루트 슬라이스 · 마스터 인덱스 · 규칙 200줄 · 외부 서비스 이름).
- 통과해도 루트 `.claude/rules/done-checklist.md` 2 · 3절(구현 전 · done 전 사람 몫)을 한 줄씩 본다. 코드 리뷰 스킬은 돌리지 않는다.
