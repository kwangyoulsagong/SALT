---
id: FE-REQ-006
title: 공통 > @repo/ui 2차 확장 구조 정의 — 주문 · 대화 · 오버레이 · 이동식 격자
priority: high
labels: [구조 정의, 공통, design-system, component, a11y, ui, layout]
created: 2026-09-09
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

주문 화면 · 코치 대화 화면 · 오버레이 · 안내를 조립하는 데 빠진 `@repo/ui` 컴포넌트와, PC 화면의 정보 밀도를 탭이 아니라 이동식 격자로 해결하는 `MovableGrid` 를 정의한다. FE-REQ-005 로 채운 컴포넌트 25종 위에 더한다.

수량을 올리고 내릴 컨트롤, 금액 입력, 확인 대화 상자, 처리 중 표시, 대화 말풍선이 구성 요소다. 범위는 `salt-microFe/packages/ui/**` 와 `salt-microFe/docs/design-system/**` 이며 `apps/**`, `bff/**`, `salt-server/**` 는 변경하지 않는다. 하단 탭 개수 축소와 화면 재배치는 기획 변경이라 `pm/storyboard/**` 와 `pm/requirements/**` 에서 다룬다.

---

## Requirements

### A. 주문 화면

| ID | 컴포넌트 | 요구사항 | 우선순위 |
|---|---|---|---|
| FR-1 | `Spinner` | `size` · `tone` · `label`. `prefers-reduced-motion`에서 멈추지 않고 느려진다(로딩은 필수 피드백) | Must |
| FR-2 | `Button`의 `loading` | 누를 수 없게 막고 `aria-busy`. 흐려지지 않는다(`disabled` 투명도 무효화) | Must |
| FR-3 | `Stepper` | `label` · `value` · `onChange` · `min`/`max`/`step` · `unit` · `helperText`. ± 버튼 + 직접 입력. 경계에서 해당 버튼 비활성 | Must |
| FR-4 | `Keypad` | `value` · `onChange` · `maxLength` · `extraKey('00'\|'.'\|'none')`. 맨 앞 0 처리와 소수점 중복을 막는다 | Must |
| FR-5 | `TextField`의 `big`·`hero` | `hero`는 t1(30px) 굵게 + tabular. 화면 전체가 입력 하나일 때 | Must |
| FR-6 | `Dialog` + `DialogProvider` + `useDialog` | `alert`는 `Promise<void>`, `confirm`은 `Promise<boolean>`. `tone('danger')`. confirm은 배경 클릭으로 닫히지 않는다 | Must |

### B. 코치 대화 화면

| ID | 컴포넌트 | 요구사항 | 우선순위 |
|---|---|---|---|
| FR-10 | `ChatBubble` | `role('user'\|'assistant')` · `meta` · `streaming` · `avatar` · `footer`. `streaming`이고 내용이 비면 점 세 개. 감싸는 쪽에 `role="log"`을 두도록 문서화 | Must |
| FR-11 | `TextArea` | `box`/`line` · `maxLength` 카운터 · `autoResize`(+`maxHeight`) · `error`/`helperText`. 카운터 초과는 표시만 하고 입력은 막지 않는다 | Must |
| FR-12 | `Highlight` | `mark` 기반. `tone('brand'\|'ai'\|'up'\|'down'\|'neutral')`. 근거 문장의 수치 강조와 검색어 일치에 쓴다 | Must |
| FR-13 | `Rating` | 읽기 전용은 `role="img"`, `onChange`를 주면 `radiogroup`. 색만으로 전달하지 않도록 숫자 병기 옵션 | Should |

### C. 오버레이와 안내

| ID | 컴포넌트 | 요구사항 | 우선순위 |
|---|---|---|---|
| FR-20 | `Modal` | 가운데 오버레이. `size` · `footer` · `hideCloseButton` · `disableBackdropClose`. focus trap · ESC · 스크롤 락 · 포커스 복원 | Must |
| FR-21 | `Tooltip` | hover와 focus 둘 다에서 열리고 ESC로 닫힌다. `placement` 4방향. `aria-describedby` 연결 | Must |
| FR-22 | `Menu` | `role="menu"`. ↑↓ Home End 이동(비활성 건너뜀), ESC·바깥 클릭으로 닫힘. 트리거는 render prop으로 받아 aria가 실제 버튼에 붙게 한다 | Must |
| FR-23 | `BottomInfo` | 화면 맨 아래 작은 안내·면책 묶음. 지금 읽어야 하는 경고는 `Banner` | Should |
| FR-24 | `TextButton` | 배경 없는 텍스트 버튼. `tone` · `size` · `chevron` | Should |
| FR-25 | `ListFooter` | `ListGroup` 마지막 줄. `caption` + 액션 슬롯 | Should |
| FR-26 | `Agreement` | `Checkbox` 조합. 전체 선택이 하위 상태에 따라 indeterminate | Should |
| FR-27 | `BoardRow` | 커뮤니티 글 행. 제목 1줄 · 본문 2줄 clamp · 댓글/좋아요 수 | Should |
| FR-28 | `BarChart` | 막대 비교. 항목별 `tone`. 스크린 리더용 `<table>` 병기 | Should |
| FR-29 | `ProgressStepper` | 순서 있는 절차의 현재 위치. `aria-current="step"` | Should |

### D. 이동식 격자 — 탭 대체

| ID | 항목 | 요구사항 | 우선순위 |
|---|---|---|---|
| FR-40 | `layoutTree` | 화면을 겹침·빈틈 없이 나누는 **이진 트리**. 잎은 `panel`, 가지는 `split{orientation,ratio}`. 순수 함수 모듈로 분리 | Must |
| FR-41 | 트리 연산 | `removePanel`(가지 접힘) · `insertPanel` · `movePanel` · `setRatio`(0.08~0.92 클램프) · `layoutRects` · `dropZoneAt` · `panelAt` · `dropIndicatorRect` | Must |
| FR-42 | 드롭 방향 판정 | 목표 칸을 두 대각선으로 넷으로 자르고 커서가 속한 삼각형이 붙일 방향 | Must |
| FR-43 | `MovableGrid` | 머리말을 끌어 칸 이동, 구분선을 끌어 크기 조절. 구분선은 `role="separator"` + 화살표 키 조절 | Must |
| FR-44 | 단위 테스트 | 트리 연산을 vitest `unit` 프로젝트로 검증. 빈틈·겹침 없음, 접힘, 클램프, 드롭 구역 | Must |

### 비기능 요구사항

| 구분 | 요구사항 |
|---|---|
| 성능 | Vanilla Extract 정적 추출 유지. 애니메이션은 `transform`/`opacity`만. `MovableGrid`는 컨테이너 크기를 `ResizeObserver`로 한 번만 관측하고 좌표 계산은 순수 함수 |
| 접근성 | `.claude/rules/a11y-policy.md` 준수. 오버레이 3종(`BottomSheet`·`Modal`·`Dialog`)은 공용 `useFocusTrap`/`useScrollLock`을 쓴다. `Menu`는 `role="menu"`, `Tooltip`은 focus에서도 열림, `BarChart`는 표 병기, 아이콘 전용 버튼은 `label` 필수 |
| SSR | `createPortal`은 `usePortal`(마운트 후 `true`)로 감싼다. 렌더 중 browser API 접근 금지 |
| 호환성 | 기존 공개 subpath를 깨지 않는다. `Button`의 `loading`과 `TextField`의 `big`/`hero`는 기본값이 기존 동작과 같다 |
| 반응형 | 폭 320px에서 깨지지 않아야 한다. `MovableGrid`는 PC 전용으로 본다 |
| 문서 | 신규 컴포넌트 전부 Storybook story. `docs/design-system/component-index.md` 갱신 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 배경: FE-REQ-005 로 컴포넌트 25종을 채웠지만 주문 화면과 코치 대화 화면을 아직 만들 수 없었다(수량 컨트롤 · 큰 금액 입력 · 확인 대화 상자 · 처리 중 표시 · 대화 말풍선 부재). 코치가 제품의 핵심인데 대화 화면을 조립할 말풍선도 없었다.
  - 제품 방향(사용자 결정, 2026-09-09): 탭을 줄인다(PC 는 `MovableGrid` 로 여러 패널을 동시에 본다) · 대화가 핵심이다(`ChatBubble` + `TextArea autoResize` + `Chip`(추천 질문) + `Spinner` 가 대화 화면의 기본 문법) · 직관적일 것(확인은 `Dialog`, 처리 중은 `Button loading`, 결과는 `Toast`). 하단 탭 개수 축소와 화면 재배치는 `pm/storyboard/**` 와 `pm/requirements/**` 에서 별도로 다룬다.
  - 확인 기준: `Spinner` 가 `prefers-reduced-motion` 에서 멈추지 않고 느려짐 · `Button loading` 이 `aria-busy` 를 주고 흐려지지 않음 · `Stepper` 가 경계에서 해당 방향 버튼만 비활성 · `Keypad` 가 맨 앞 0 과 소수점 중복을 막음 · `TextField` 의 `big`·`hero`(`hero` 는 t1) · `useDialog().confirm` 이 `Promise<boolean>`(취소·ESC 에서 `false`) · `Modal`·`Dialog`·`BottomSheet` 가 같은 `useFocusTrap`/`useScrollLock` · `Tooltip` 이 hover 와 keyboard focus 에서 열리고 ESC 로 닫힘 · `Menu` 가 `role="menu"` 이고 비활성 항목을 건너뜀 · `ChatBubble` 이 `streaming` 일 때 점 세 개를 보이고 `reduced-motion` 에서 멈춤 · `TextArea autoResize` 가 줄어들 때도 높이를 줄임 · `BarChart` 가 스크린 리더용 `<table>` 을 함께 냄 · `layoutTree` 가 빈틈·겹침 없이 좌표를 만듦 · 칸을 지우면 가지가 접힘 · 칸 2개일 때 이동하면 자리가 바뀌고 방향을 바꾸면 `orientation` 도 바뀜(단위 테스트) · 구분선이 `role="separator"` 이고 화살표 키로 조절 · `pnpm --filter @repo/ui lint` · `check-types` · `test` · `build-storybook` · 루트 `pnpm build` 통과
  - 미충족(done 으로 옮길 때 안고 감): 폭 320px 브라우저 확인 미실시(각 컴포넌트에 `Narrow` story 는 있음) · `MovableGrid` 드래그 이동의 키보드 대체 수단 없음(포인터 전용 — 앱에서 `movePanel` 을 메뉴로 노출해야 함, 크기 조절은 키보드 가능) · 번들 예산 NFR 재작성 필요 · `Tooltip` 좁은 스크롤 컨테이너에서 잘림. 후속은 회고의 Action Items
  - 남은 결정: (1) 번들 예산 — FE-REQ-005 NFR 은 "증가분 gzip 12KB 이하"였으나 신규 44종 합 **18.18KB**(JS 12.73 + CSS 5.37)로 초과. 공개 경로가 컴포넌트별 subpath 이고 `sideEffects` 가 `**/*.css.ts` 로 한정돼 앱은 import 한 것만 가져가므로 "앱별 실사용 증가분" 기준으로 다시 쓸지 결정 필요 (2) `MovableGrid` 배치 — 현재 `packages/ui`. 쓰는 곳이 PC 한 화면뿐이면 앱 로컬이 규칙에 맞으며 두 번째 사용처가 생길 때까지 지켜봄 (3) 탭 축소 구체안 — 하단 5탭(`홈`/`코치`/`청구서`/`세금`/`포트폴리오`)을 몇 개로 줄일지, 코치 대화 안으로 넣을지는 기획 결정
  - 상태: done — 루트 `pnpm lint`·`pnpm build`(3/3), `@repo/ui` `lint`/`check-types`/`test`(17/17)/`build-storybook` 통과. 체크리스트 `requirements/reports/checklists/FE-REQ-006.md` · 회고 `requirements/reports/retrospects/FE-REQ-006.md`. 부분 미충족을 안고 `requirements/specs/done/` 으로 옮겼다
  - 2026-10-29 전수 조사: 하단 5탭(청구서 · 세금) 축소 결정은 닫힘 — `ADR-002` 로 F001 · F002 폐기 · IA 확정
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-09**: 마무리 점검. 죽은 export `"./styles"` 제거 — `./src/Button/styles/index.css.ts`를 가리키는데 그 파일이 없었고 레포 전체에서 `@repo/ui/styles`를 import하는 곳도 없었다. 공개 subpath 84 → 83
- **2026-09-09**: 초안 + 구현 완료. A(6) · B(4) · C(10) · D(4) 전부. 신규 컴포넌트 19종 + 훅 5종 + 순수 모듈 1종, 기존 2종(`Button`·`TextField`) 확장. `Button/button.tsx` → `Button.tsx` 파일명 대소문자 정정(exports 맵과 어긋나 케이스 구분 파일시스템에서 깨지는 상태였다). vitest `unit` 프로젝트와 `test` 스크립트 신설, `layoutTree` 테스트 17개
