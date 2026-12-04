import { INVESTMENTS_NEWS_PARAM } from "@repo/web-shared/config";

/**
 * 뉴스 행 · 상세 모달 문구(`FE-REQ-065`). 제목 · 요약은 원문 그대로 — 여기엔 틀 문구만. 해요체
 */
export const NEWS_MESSAGES = {
  /** 행 단추 이름 — 스크린리더가 "무엇을 여는지" 읽게 */
  openLabel: (title: string) => `${title} — 소식 자세히 보기`,
  meta: (source: string, when: string) => `${source} ・ ${when}`,
  relatedHeading: "관련 종목",
  /** 국내 — 본문을 못 찾았을 때(포털에 같은 기사가 없음 · 공시 · 받지 못함) 한 줄로(`FE-REQ-068`) */
  krNoBody: "이 소식은 본문을 찾지 못했어요. 본문은 제공처에서 볼 수 있어요.",
  /** 본문을 받는 동안 — 화면 리더용 */
  bodyLoading: "본문을 불러오고 있어요",
  /** 본문 아래 출처 한 줄 */
  bodySource: (source: string) => `출처 ${source}`,
  openOriginal: "원문 보기",
  openOriginalLabel: (source: string) => `${source} 원문 보기(새 탭)`,
  moreKr: "이 종목 오늘 소식",
  moreCoin: "주요 뉴스",
  /** 검색 모달에서 연 소식 — 같은 검색의 다른 뉴스(`FE-REQ-066` FR-8) */
  moreSearch: "같은 검색의 다른 소식",
  /** 모달 이름(제목이 없을 때) */
  dialogLabel: "소식 자세히",
  /**
   * 측정 태그(F017 단계 6 · `FE-REQ-064` FR-5) — 측정 이름만(호재 · 악재 단어 0, `ADR-009` 개정). 숫자는 서버 값, 문구는 여기.
   * 라벨 = 1거래일 동안 시장보다 더 오른 비율이 평소와 달랐나(사전등록 `news-reaction@1` 이 정한다)
   */
  tag: {
    label: {
      up_usually: "보통 올랐던 소식",
      down_usually: "보통 내렸던 소식",
      mixed: "반응 엇갈림",
    },
    few: (n: number) => (n > 0 ? `같은 종류 ${n}건뿐` : "같은 종류 기록 쌓는 중"),
    preMove: (pct: string) => `선반영 ${pct}`,
    /** 행 칩 묶음 이름 — 스크린리더가 한 번에 읽는다 */
    groupLabel: (kind: string, label: string) => `측정 태그: ${kind}, ${label}`,
    heading: "같은 종류 과거 반응",
    /** 모달 — 숫자 한 줄씩(n · 1일 평균 · 오른 비율 · 평소) */
    sample: (n: number) => `과거 같은 종류 ${n}건`,
    day: (days: number) => (days === 1 ? "1일 뒤" : `${days}일 뒤`),
    mean: (pct: string) => `시장 대비 평균 ${pct}`,
    upRate: (rate: string, base: string) => `시장보다 더 오른 비율 ${rate} · 평소 ${base}`,
    belowMin: "표본이 적어 비율은 아직 안 보여요",
    preMoveLine: (pct: string) => `소식 전 5일 동안 시장보다 ${pct}`,
    note: "시장 전체 움직임을 뺀 값이에요. 과거 기록이고 앞으로를 말하지 않아요.",
  },
} as const;

/** 주소 쿼리 이름 — `?news=<id>`(새로고침 · 뒤로가기로 열고 닫힌다) */
export const NEWS_QUERY_PARAM = INVESTMENTS_NEWS_PARAM;
/**
 * 그 기사가 속한 종목 — `?newsOf=<심볼 · 국내 코드>`(2026-11-10). 프리뷰 종목은 hover 라 새로고침하면 바뀐다 — 모달이 어느 목록에서
 * 찾을지 주소가 말한다(`NewsModalHost`)
 */
export const NEWS_OF_QUERY_PARAM = "newsOf";
/** 코인 뉴스 프리뷰가 받는 건수 — 프리뷰와 모달 호스트가 같은 쿼리 키를 쓰도록 한 곳에 */
export const NEWS_PREVIEW_FETCH_LIMIT = 6;
/** 저장한 뉴스 목록 한 쪽 크기(`FE-REQ-428`) — "더 보기"를 누를 때마다 이만큼 */
export const NEWS_BOOKMARK_PAGE_SIZE = 20;
/** 저장 여부를 알려고 id 를 모을 때 한 번에 받는 수 — BFF 상한(50, `BFF-REQ-148`) */
export const NEWS_BOOKMARK_ID_PAGE_SIZE = 50;
/** id 를 모을 때 받는 쪽 수 상한 — 1,000건을 넘는 저장은 그 뒤 기사의 버튼이 빈 아이콘으로 보인다(누르면 다시 저장 — 성공) */
export const NEWS_BOOKMARK_ID_MAX_PAGES = 20;
