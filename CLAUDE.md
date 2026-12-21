# 레포지토리 하네스

PM/기능 기획 Claude 규칙은 `pm/CLAUDE.md`에 있다.
프론트엔드 Claude 규칙은 `salt-microFe/CLAUDE.md`에 있다.
BFF Claude 규칙은 `bff/CLAUDE.md`에 있다.
백엔드 Claude 규칙은 `salt-server/CLAUDE.md`에 있다.
예측 · 데이터 파이프라인(Python) Claude 규칙은 `salt-forecast/CLAUDE.md`에 있다(`ADR-004`).

PM 작업은 `pm/**`를 작업 범위로 보고, `pm/.claude/rules/`의 관련 규칙을 먼저 읽는다. 기능 기획서는 `salt-microFe/**`, `bff/**`, `salt-server/**` 전체 구현 현황과 계약을 근거로 계속 업데이트한다.

프론트엔드 작업은 `salt-microFe/**`를 작업 범위로 보고, `salt-microFe/.claude/rules/`의 관련 규칙을 먼저 읽는다. `bff/**`, `salt-server/**`는 사용자가 API 계약 변경을 명시하지 않으면 수정하지 않는다.

BFF 작업은 `bff/**`를 작업 범위로 보고, `bff/.claude/rules/`의 관련 규칙을 먼저 읽는다. 프론트엔드 응답 계약이나 백엔드 API 호출 계약 변경이 있으면 `salt-microFe/**`, `salt-server/**` 영향 여부를 함께 확인한다.

예측 작업은 `salt-forecast/**`를 작업 범위로 보고, `salt-forecast/.claude/rules/`의 관련 규칙을 먼저 읽는다. 특히 `time-and-leakage.md`. `forecast` 스키마 DDL 은 서버 S5 전까지 `salt-server/prisma` 에서만 바꾸고(S5 에 `salt-forecast/migrations/` 로 — `ADR-007`), 뷰 계약(`v_forecast_card` 등)이 바뀌면 `salt-server/**` 영향을 함께 확인한다.

백엔드 작업은 사용자가 `salt-server/**` 변경을 명시한 경우에만 수행하고, `salt-server/.claude/rules/`의 관련 규칙을 먼저 읽는다. API 계약 변경이 있으면 `salt-microFe/**` 영향 여부를 함께 확인한다.

글로벌 요구사항/리포트는 루트 `requirements/**`에서 관리한다. 여러 영역을 한 번에 진행하는 작업은 `requirements/specs/in-progress/`의 글로벌 계획을 먼저 확인하고, 각 영역별 세부 요구사항은 `pm/requirements/**`, `salt-microFe/requirements/**`, `bff/requirements/**`, `salt-server/requirements/**`와 동기화한다.

## 레포 공통 규칙과 스킬

영역별 규칙은 각 영역 `.claude/rules/`에 있고, **레포 전체에 걸리는 것만** 루트에 둔다.

| 문서 | 내용 |
|---|---|
| `requirements/SPEC-TEMPLATE.md` | **스펙 형식(전 영역 공용, 2026-12-03)**. Summary → Background → 종류별 본문(`Layout Explanation` · `Feature Description` · `API Specs` · `API Integration` · `Data Definition` · 범위/결정) → Requirements(FR-n 유지) → Acceptance Criteria → Out of Scope → Changelog. 본문은 최신만 — 취소선 · 대체 배너 금지 |
| `.claude/rules/validate-procedure.md` | **구현 뒤 검증 — 전 영역 같은 세 단계**(`DEV-001` 2026-12-04). 묻지 않고 1 기계 검사 → 2 실데이터 · 실화면(서버 · BFF 도 그 응답을 받는 화면 · 휴대폰까지) → 3 버그 검증, 결함 0 인 회차까지. 영역 스킬은 명령만 갖고 이 문서를 가리킨다. 체크리스트 행은 done 검사 7번이 센다 |
| `.claude/rules/pr-convention.md` | PR 본문 규칙. 무엇을·왜 / 리뷰 초점 / **미검증·범위 밖** / 계약 변경 |
| `.github/pull_request_template.md` | GitHub이 새 PR 본문에 자동으로 채운다 |
| `.claude/skills/pr-summary/SKILL.md` | 현재 브랜치의 PR 본문을 템플릿대로 채워 출력한다 (`/pr-summary`) |
| `ops/salt.sh` | **로컬 전체 기동 · 상태**(`up` · `status` · `down` · `restart` · `logs` · `sync`). 데이터를 모으는 프로세스(서버 · 뉴스 · BFF 시세 워커 · 예측)와 웹 zone 여섯(2026-12-21 — `ops/run-web.sh` · 소스가 그대로면 빌드 없이)은 launchd 상시. **예측 배치는 개발 트리가 아니라 머지된 main 고정 실행 트리 `~/.salt-run` 에서 돈다**(매시 따라감 — `OPS-005`). 새 수집 워커는 이 스크립트 이름 표 · 신선도 쿼리에 같이 넣는다(`OPS-002`). `status` 아래 수집 점검(코인 | 국내 구멍 · 지표 묵음 · 3종 결함 · KIS 한도 · 수면) 쿼리는 `ops/collection-status.sql` · 결함 주입 시험 `ops/collection-status.test.sh`(`OPS-003`). 그 아래 **패널 칸 채움**(종목 × 칸 단 — 서버 워커가 12:30 · 16:30 실측) 쿼리 `ops/panel-cells.sql` · 시험 `ops/panel-cells.test.sh`(`OPS-004`) |
| `scripts/check-done.mjs` · `.claude/rules/done-checklist.md` | **done 전 검사**(`DEV-001`). 주인 REQ 문서 · 루트 슬라이스 · 마스터 인덱스 · 규칙 200줄 · 외부 서비스 이름을 기계가 센다. 사람 몫(구현 전 기존 코드 찾기 · 실화면)은 체크리스트. **코드 리뷰 스킬은 쓰지 않는다**(2026-11-04) |
| `.claude/settings.json` `hooks.PreToolUse` | `salt-microFe/.claude/hooks/layer-check.mjs` 를 Edit/Write 직전에 돌린다. FSD 레이어 위반이면 **exit 2로 쓰기를 막는다** |

영역 규칙은 `.claude/rules/` **한 벌**이다. 2026-09-11에 Codex 하네스(`.codex/**` · `AGENTS.md`)를
제거했다 — 두 벌을 동기화하는 비용만 있고 한쪽만 고쳐지는 사고가 반복됐다.
하네스를 다시 늘리려면 **미러가 아니라 같은 파일을 가리키게** 한다.

## 아키텍처 결정과 전환 (2026-09-09)

되돌리기 비용이 큰 결정은 `requirements/decisions/ADR-*.md`에 기록한다.

| 서피스 | 방법론 | 전환 근거 |
|---|---|---|
| 웹 `salt-microFe/apps/web` + 도메인 zone 4(`web-investment` · `web-savings` · `web-household` · `web-tips`) | **FSD** + Next.js **Multi-Zones(zone = 도메인)** + App Router **스트리밍 SSR** | `ADR-001`, `ADR-005`(2026-10-30 — 규칙 · 레지스트리 · 빈 zone 4 · `web-tax` 삭제는 `FE-REQ-052` 2026-11-02, 투자 화면 이전 `FE-REQ-053` 2026-11-02 · 저축은 `FE-REQ-056`~ · 가계부 `FE-REQ-057` · 공개 금융 팁 `FE-REQ-058` 2026-11-05), `FE-REQ-007`~`009` |
| 모바일 `salt-microFe/apps/web-mobile`(`/m/*`) | **PWA** — 같은 origin 전용 zone(표면 zone 하나 · 화면은 `domain-*/mobile` 진입점). RN 앱은 폐기(2026-11-20 — 툴체인 무게) | `ADR-012`, `FE-REQ-071`~`073` |
| BFF `bff` | 레이어드 + SSE | `BFF-REQ-006` |
| 서버 `salt-server` (Express) | **DDD (컨텍스트 우선)** — S7 까지 공존 | `SRV-REQ-006` |
| 서버 `salt-platform` (Kotlin · S0 2026-11-03) | **MSA — 서비스 = 도메인** · Gradle 멀티모듈 · Spring Modulith · 스트랭글러 | `ADR-006`, `SRV-REQ-043`~`049` · 규칙 `salt-server/.claude/rules/msa-services.md` · `kotlin-platform.md` |
| 예측 `salt-forecast` | Python 배치 · 층(`import-linter`) · DB 스키마가 계약 · 온톨로지(bitemporal) | `ADR-004`, `ADR-007`, `FC-REQ-001`~ |
| 배포 | 같은 OCI 이미지 · 관리형 컨테이너 · 한 origin 경로 라우팅 · 관리형 Postgres · RabbitMQ | `ADR-008`, `OPS-001` |

- **`@module-federation/nextjs-mf`를 쓰지 않는다.** App Router 미지원 + Next 지원 종료(`ADR-001`).
- 프론트 FSD 슬라이스 이름과 서버 DDD 컨텍스트 이름은 **동일**하다. 레지스트리는 `salt-microFe/.claude/rules/layered-architecture.md` §4.
- 전 영역 요구사항 지도는 `requirements/specs/in-progress/salt-requirements-master-index.md`에 있다.
- **프론트 레이어 규칙은 문서가 아니라 실행되는 코드다.** 규칙 표는
  `salt-microFe/packages/eslint-plugin-fsd/layer-rules.cjs` 한 곳이고 훅과 ESLint가 같이 읽는다.
- **`.claude/rules/**` 문서는 200줄을 넘지 않는다.**
