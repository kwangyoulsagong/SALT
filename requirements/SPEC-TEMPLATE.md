# 스펙 작성 템플릿

전 영역(`pm` · `salt-microFe` · `bff` · `salt-server` · `salt-forecast` · 루트 `requirements`) 공용. 2026-12-03 부터.

## 원칙

- **스펙 하나 = 대상 하나 × 정의 하나.** 나눌 수 있으면 나눈다. 화면의 영역(헤더 · 필터 · 테이블 · 페이지네이션 · 모달)마다 파일을 따로 두고, 같은 대상도 `UI 정의`와 `기능 정의`를 나눈다. API 는 화면 · 자원 단위, 데이터는 표 묶음 단위로 나눈다.
- 나눈 파일: 첫 파일은 원래 이름과 id 를 그대로 쓴다. 나머지는 `<원래 파일 이름>.p02-<짧은-영문>.md`, id 는 `FE-REQ-026-02`.
- title 은 대상 경로다 — `투자 > 종목 상세 > 차트 > 툴바 UI 정의`.
- Summary 는 읽으면 화면 · 동작이 그려지게 쓴다. 이유 · 배경 · 비교는 쓰지 않는다.
- 본문은 값 그대로다 — 실제 문구, 크기, 토큰, 수치, 예시(`+2 more` 처럼).
- 본문 섹션 사이는 `---` 로 나눈다.
- 본문에 쓰지 않는 것: FR 번호, 파일 · 함수 · 클래스 이름, 관련 문서 목록, "남은 것", "해당 없음", 원칙 설명, 대화 내용. 다른 스펙은 필요한 자리에 `(FE-REQ-065)` 로만 가리킨다.
- 본문은 지금 기준만. 취소선 · 대체 배너 금지.
- 본문 섹션은 kind 로 정해지는 하나뿐이다(API 만 둘). 없는 섹션은 쓰지 않는다.
- `## Changelog` 는 짧게 — 바뀐 내용, 그리고 원래 FR 번호가 어느 파일로 갔는지 한 줄(`- FR: FR-1~4 이 파일 · FR-5 FE-REQ-026-02`).

| kind | 라벨 | 섹션 |
|---|---|---|
| UI | `UI 정의` | `Summary` → `Layout Explanation` → `Changelog` |
| FUNC · FEATURE · FIX · worker · pm FEATURE · forecast 배치 | `기능 정의` | `Summary` → `Feature Description` → `Changelog` |
| API · UPSTREAM | `API 정의` · `API 연동` | `Summary` → `API Specs` → `API Integration` → `Changelog` |
| SCHEMA · MIGRATION · DATA | `스키마 정의` | `Summary` → `Data Definition` → `Changelog` |
| PERF · NFR · ARCH | `성능 정의` · `구조 정의` | `Summary` → `Requirements` → `Changelog` |
| 루트 slice · plan | `슬라이스` | `Summary` → `범위` → `Changelog` |

## Frontmatter

```yaml
---
id: FE-REQ-000
title: 화면 > 영역 > 무엇 UI 정의
priority: high
labels: [UI 정의, 투자]
created: YYYY-MM-DD
revised: YYYY-MM-DD
---
```

기존 키(`feature` · `area` · `kind` · `status` · `source` …)는 그대로 둔다.

## Summary

두 문단. 첫 문단 = `…의 UI(동작)를 정의한다` 한 줄. 둘째 문단 = 무엇이 어디에 어떻게 보이는지(동작하는지) 구체적으로 한두 줄.

## UI 정의 — `## Layout Explanation`

배치 · 간격 · 크기 · 토큰만. 영역마다 `###`, 요소마다 `####` + `Property | Value` 표.

```markdown
### 해설 상자

#### Layout

| Property | Value |
|---|---|
| Direction | Vertical |
| Gap | 12px |

#### 제목

| Property | Value |
|---|---|
| Text | `AI 해설` |
| Typography | 15 / 22 SB |
| Color | `text.primary` |

#### 비어 있음 표시

| 대상 | 표시 |
|---|---|
| 본문 | `아직 지난 날 해설이 없어요` |
```

## 기능 정의 — `## Feature Description`

동작만. 기능마다 `###`, `항목 | 동작` 또는 `상태 | 결과` 표 + 표로 안 되는 규칙은 아래 bullet.

```markdown
### 날짜 이동

| 항목 | 동작 |
|---|---|
| 처음 | 오늘에서 시작한다 |
| `‹` | 저장된 이전 날로 건너뛴다 |

- 지난 날을 보는 동안 오늘 스트림을 열지 않는다.
```

## API — `## API Specs` + `## API Integration`

API Specs: 엔드포인트마다 `###` — 한 줄 설명 bullet, `METHOD path`, `Path Parameter` · `Query Parameter` · `Request Body` 표(`이름 | 타입 | 필수 | 설명`), `Response — 200`(예시 JSON + 필드 표), `Error`(`코드 | 경우`).

API Integration: `### 1. 요청 조건` → `### 2. 응답 → 화면 매핑` → `### n. 조회 동작` → `### n. Empty / Error` → `### n. 배치`(`위치 | 내용`) → `### n. 검증`.

## Changelog

```markdown
- **2026-11-19**: 엔드포인트 경로 추가
  - 사유: …
  - 연관 커밋: `abcd123`
  - 영향: `src/…`
```
