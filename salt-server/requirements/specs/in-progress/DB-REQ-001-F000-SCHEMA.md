---
id: DB-REQ-001
feature: F000
area: db
kind: SCHEMA
title: "정리·편집 > 스키마 정의 (죽은 모델 제거 · AssetType 3자산군 · InviteCode)"
priority: high
labels: [스키마 정의, 정리·편집, db, prisma, schema, cleanup]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-scope-reset.md (FR-1, FR-34, FR-41, FR-44), FEATURE-005 (InviteCode), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

F000 정리·편집이 올라갈 데이터 바닥을 정의한다. 참조 0건인 모델 2개·enum 2개를 스키마에서 빼고, `AssetType` 을 3자산군으로 넓히고, 초대제 계정 생성을 위한 `InviteCode` 를 둔다.

화면이 없는 백엔드의 모델은 지우지 않고 보존한다. 목표 수량(`Goal`)과 추적 자산(관심 ∪ 보유)은 새 모델 없이 기존 표에 얹는다.

## Data Definition

### 제거 대상 (FR-1 ~ FR-3)

`grep -rl "AIAnalysis" salt-server/src --include="*.ts"` 결과가 0건이다. `AnalysisStatus` · `PredictionType` 도 참조 0건이다. 스키마에만 남은 죽은 모델이다.

```prisma
// 삭제: model AIAnalysisSession   (User.analysisSessions 관계 필드 동반 제거)
// 삭제: model AIAnalysis          (User.aiAnalyses 관계 필드 동반 제거)
// 삭제: enum AnalysisStatus
// 삭제: enum PredictionType
```

| 항목 | 내용 | 우선순위 |
|---|---|---|
| `AIAnalysisSession` (FR-1) | 모델과 `User.analysisSessions` 관계 필드를 뺀다 | Must |
| `AIAnalysis` (FR-2) | 모델과 `User.aiAnalyses` 관계 필드를 뺀다 | Must |
| `AnalysisStatus` · `PredictionType` (FR-3) | enum 을 뺀다 | Must |

### AssetType 3자산군 (FR-10 ~ FR-12)

국내주식은 소액주주 양도차익 비과세이고 미국주식은 22% · 결제일 기준 · 환율 환산이라, 두 값을 하나로 묶으면 안 된다. 현재 enum 은 `crypto · stock · kr_stock` 이고 `stock` 은 미국 주식 의미로 남아 있다(`DB-REQ-033`). 아래 3값 정의는 미국 주식 착수 때 적용한다.

```prisma
enum AssetType {
  crypto
  kr_stock
  us_stock
}
```

| 항목 | 내용 | 우선순위 |
|---|---|---|
| 값 (FR-10) | `crypto` · `kr_stock` · `us_stock` 3값. `stock` 은 제거 대상이고 제거 시점은 `DB-REQ-003` 이다. 미국 주식 착수 때 적용 | Must |
| 참조 모델 (FR-11) | 3값을 받는 모델 7종 — `InvestmentWatchlist` · `PortfolioTransaction` · `PortfolioHolding` · `MarketAsset` · `PriceHistory` · `TechnicalIndicator` · `InvestmentInsight` | Must |
| 기본값 (FR-12) | `MarketAsset.assetType` 의 `@default(crypto)` 는 유지한다. 업비트 동기화 worker 가 이 기본값에 의존한다 | Must |

### InviteCode (FR-20 ~ FR-23)

2026-10-29 기준 구현돼 있다(마이그레이션 `20260918071852_add_invite_code`). 실제 모양은 `issuedBy` 대신 `note` 를 쓰고, `usedByUserId` 가 `@unique` 라 `User` 쪽 역참조는 단수 `User.inviteCode?` 다. 아래 코드는 설계 당시 초안이다.

```prisma
model InviteCode {
  id           String    @id @default(uuid())
  code         String    @unique
  issuedBy     String    @map("issued_by")          // 부트스트랩 코드는 "seed"
  usedByUserId String?   @map("used_by_user_id")
  usedAt       DateTime? @map("used_at")
  expiresAt    DateTime  @map("expires_at")
  createdAt    DateTime  @default(now()) @map("created_at")

  usedBy User? @relation(fields: [usedByUserId], references: [id], onDelete: SetNull)

  @@index([usedByUserId])
  @@index([expiresAt])
  @@map("invite_codes")
}
```

| 항목 | 내용 | 우선순위 |
|---|---|---|
| 모델 (FR-20) | 위 모델을 둔다. `code` 는 유일하다 | Must |
| 사용자 삭제 (FR-21) | `usedByUserId` 는 `onDelete: SetNull`. 계정이 지워져도 발급 이력은 남는다 | Must |
| 상한 (FR-22) | 활성 계정 상한(10명)은 DB 제약이 아니다. 서비스 레이어가 검사한다(`SRV-REQ-006` 계열). DB 는 코드 유일성과 사용 이력만 보장한다 | Must |
| 역참조 (FR-23) | `User` 에 `inviteCodes InviteCode[]` 역참조를 둔다 | Must |

### 목표 수량 — Goal (FR-40 ~ FR-43)

근거 `FEATURE-000` FR-44 · 감사 문서 B5. "BTC 1개 모으기" 같은 수량 기준 목표를 받는다. 목표 카드 시각은 바꾸지 않는다.

```prisma
model Goal {
  // ... 기존 필드
  targetAmount   Decimal?  @map("target_amount")                      // 금액 목표일 때만. 기존 NOT NULL 을 푼다
  targetQuantity Decimal?  @map("target_quantity") @db.Decimal(38, 18) // 수량 목표일 때만 (DB-REQ-002 FR-2)
  symbol         String?                                              // 수량 목표의 종목. 금액 목표면 null
}
// CHECK (migration SQL): (target_amount IS NULL) <> (target_quantity IS NULL)
//                        AND (target_quantity IS NULL) = (symbol IS NULL)
```

| 항목 | 내용 | 우선순위 |
|---|---|---|
| `targetQuantity` (FR-40) | `Decimal? @db.Decimal(38, 18)` 추가 (기본안 — 감사 문서 B5) | Should |
| `symbol` (FR-41) | `String?` 추가. 수량 목표에서만 채운다 (기본안) | Should |
| `targetAmount` (FR-42) | nullable 로 푼다. 금액 · 수량 중 정확히 하나를 DB `CHECK` 로 강제한다. Prisma 가 CHECK 를 표현하지 못하므로 마이그레이션 SQL 에 쓴다 (기본안) | Should |
| `currentAmount` (FR-43) | 금액 목표 전용. 수량 목표의 현재 수량은 컬럼으로 저장하지 않고 서버가 보유(`PortfolioHolding`)에서 계산한다(`SRV-REQ-008` FR-102). 두 곳에 두면 갈라진다 | Should |

### 추적 자산 · 뉴스 북마크 (FR-50 ~ FR-53)

근거 `FEATURE-000` FR-41 · FR-43 · 감사 문서 D8 · D5.

| 항목 | 내용 | 우선순위 |
|---|---|---|
| 추적 자산 모델 (FR-50) | 새 모델을 만들지 않는다. 추적 자산 = `InvestmentWatchlist`(관심) ∪ `PortfolioHolding`(보유). 이미 `@@unique([userId, assetType, symbol])` 가 있다 | Must |
| 추적 상한 (FR-51) | 상한(10)은 DB 제약이 아니다. 서비스가 설정값으로 검사한다(`SRV-REQ-008` FR-81). FR-22 와 같은 이유 — 상한이 바뀔 때 마이그레이션이 필요 없어야 한다 | Must |
| `MarketAsset.isTracked` (FR-52) | 컬럼을 만들지 않는다. 추적은 사용자별이라 전역 컬럼으로 표현할 수 없다. 응답 필드 `isTracked` 는 서버가 계산한다 | Must |
| 뉴스 스키마 (FR-53) | `NewsBookmark` · `NewsArticle.sentiment` · `NewsArticle.symbols` 를 바꾸지 않는다. 북마크 · 감정 배지 · 종목 연결이 기존 컬럼을 쓴다(FR-32 보존) | Must |

### 보존 — 지우지 않는다

| 대상 | 근거 |
|---|---|
| `DailyMission` · `UserMissionProgress` · `UserAchievement` · `PointTransaction` (FR-30) | FEATURE-000 FR-10 "보류(동면)". route 만 끄고 모델은 남긴다 |
| `MarketSentiment` · `WhaleTransaction` · `SentimentAlert` · `SmartMoneyAlert` (FR-31) | 프리뷰 화면이 `MarketSentiment`/`WhaleTransaction` 을 계속 읽는다(변경 금지 목록) |
| `NewsArticle` · `NewsBookmark` (FR-32) | 뉴스 프리뷰 실데이터 연결(FE-REQ-007 계열)이 사용한다 |
| `Goal` · `SavingTransaction` (FR-33) | 홈 목표 진행 카드가 변경 금지 목록에 있다 |
| `User.totalPoints` · `User.userLevel` (FR-34) | 게이미피케이션 모델 보존 결정과 정합. FEATURE-005 초안의 "게이미피케이션 컬럼 drop" 은 FEATURE-000 개정으로 철회됐다 |
| `PortfolioTransaction` · `PortfolioHolding` · `PriceHistory` (FR-35) | 보유 기록 · 가격 이력. 어떤 마이그레이션에서도 row 손실 금지. 원장 확장은 하지 않는다(ADR-002) |
| `ExecutionLog` · `InvestmentNotification` · `UserInvestmentProfile` · `InvestmentInsight` · `MarketAsset` · `TechnicalIndicator` (FR-36) | 현행 엔진이 사용 중 |

### 변경 규칙

| 항목 | 내용 |
|---|---|
| 하위호환 | enum 값 추가는 하위호환이다. 값 제거는 별도 릴리스(`DB-REQ-003` 5단계) |
| 코드 생성 | `npx prisma generate` 후 `npm run build` 가 통과해야 한다. `AssetType` 리터럴 `"stock"` 을 쓰는 서비스 코드는 타입 에러로 드러난다 |
| 명명 | 기존 스키마의 `@map` snake_case 규칙을 따른다 |
| 배포 순서 | 코드가 먼저, 스키마가 나중. `SRV-REQ-006`(서버 정리)이 같은 릴리스에 나간다 — 실제 선행 문서는 `SRV-REQ-007`("M4 전 배포") |
| 선행 · 짝 | 이 문서가 `DB-REQ-004` · `013` · `016` 의 선행이다. 짝은 `DB-REQ-002`(정책·불변식) · `DB-REQ-003`(마이그레이션·백필·롤백) |

### 검증 대응

| FR | 대상 | 검증 |
|---|---|---|
| FR-1~3 | `schema.prisma` | grep 0 (`DB-REQ-002` FR-1 이 게이트) |
| FR-10~12 | `AssetType` + 참조 7종 | `prisma validate` |
| FR-20~23 | `InviteCode`, `User` | 유니크 위반 테스트 |
| FR-30~36 | 보존 16종 | `\dt` 목록 diff |
| FR-40~43 | `Goal` | CHECK 위반 테스트 · 기존 row 분포(전부 `targetAmount` 보유 · `targetQuantity` null) |
| FR-50~53 | 스키마 diff | 새 모델 0 · `isTracked` 0 · `NewsBookmark` · `NewsArticle` diff 0 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. Acceptance Criteria · Open Questions · 머리 정정 블록을 Changelog 로 옮겼다
  - 확인(Acceptance): `schema.prisma` 에 `AIAnalysisSession` · `AIAnalysis` · `AnalysisStatus` · `PredictionType` 이 없다 — 완료(2026-10-30, `20261030160000_drop_legacy_ai_analysis`). 남은 것: `AssetType` 이 `crypto` · `kr_stock` · `us_stock` 포함 · `InviteCode` `code` `@unique` · `User` 에 `analysisSessions` · `aiAnalyses` 없고 `inviteCodes` 있음 · 보존 대상 16종 그대로 · `npx prisma validate` · `generate` · `npm run build` 통과 · `Goal` CHECK 위반 · 기존 `Goal` row 분포 · `isTracked` 0건 · 뉴스 스키마 diff 0
  - 정정(2026-10-29 머리 블록): FR-20~23 `InviteCode` 는 구현됨(`20260918071852_add_invite_code`) — `issuedBy` 대신 `note`, `usedByUserId @unique` 라 `User.inviteCode?` 단수. Q2 는 2026-10-07 닫힘(`DB-REQ-033`) — enum 은 `crypto · stock · kr_stock`, FR-10 의 `us_stock` 추가 · `stock` 제거는 미국 주식 착수 때. 서버 정리 선행은 `SRV-REQ-006` 이 아니라 `SRV-REQ-007`
  - 배경(2026-09-21 개정): 세금 엔진(F002)이 `ADR-002` 로 빠져 `AssetType` 3자산군 근거가 사라졌다 → 열린 질문 Q2(감사 문서 §3). 선행 목록에서 삭제된 `DB-REQ-007` · `010` 제거
  - 열린 질문: 현재 DB 의 `asset_type = 'stock'` row 수(0건이면 `DB-REQ-003` 백필이 no-op, 마이그레이션 작성 전 실측) · `InviteCode.issuedBy` 를 `User.id` FK 로 승격할지(부트스트랩 코드는 발급자가 없어 자유 문자열 + `"seed"`) · Q2(감사 문서 — 결정 전 FR-10~12 미실행) · 수량 목표에 `assetType` 도 둘지(Q2 가 크립토만으로 닫히면 불필요) · `targetAmount` NOT NULL 해제가 기존 `goals.service` 의 `Decimal` 연산을 깨는지(`SRV-REQ-008` FR-100)
  - 원문 표기: `Goal.targetQuantity Decimal? @db.Decimal(38, 18)` · `Goal.symbol String?` (기본안) · 옛 `AssetType` 은 `crypto | stock` 2값 · 보존 확인은 `\dt` 목록 diff · 기존 row 는 `targetQuantity` 가 `null` · 스토리보드 `search` 화면이 `isTracked` 를 썼다
  - 배경(Background 옛 서술): 글로벌 플랜 1-1절이 계정 생성을 비공개·초대제(본인 + 최대 10명)로 못 박았고 당시 공개 `register` 였다
- **2026-10-30**: **FR-1~3 완료** — 레거시 모델 2 · enum 2 drop(마이그레이션 `20261030160000_drop_legacy_ai_analysis`, `DB-REQ-003` M4). 행 0 · 의존 뷰 0 · 원장 3종 전후 동일. 루트 `F000-legacy-cleanup`
- **2026-10-30**: 짝 영역 변경 없음 — FR-51(추적 상한은 DB 제약이 아니다) 대로 서비스 설정값 `TRACKED_ASSET_LIMIT` 로 구현(`SRV-REQ-008` FR-81). 스키마 무변경 — F000 종목 검색 슬라이스. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: **스토리보드 갭 감사 반영.** 추가: FR-40~43(목표 수량 — `targetQuantity` · `symbol` · `targetAmount` nullable + CHECK, 기본안 B5) · FR-50~53(추적 자산은 새 모델 없이 관심 ∪ 보유, `isTracked` 컬럼 없음, 뉴스 스키마 변경 없음 — D8 · D5). 개정: FR-10 과 Background 의 `AssetType` 근거 → **열린 질문 Q2**(ADR-002 로 세금 근거 소멸). 선행 목록에서 삭제된 DB-REQ-007 · 010 제거. 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`
