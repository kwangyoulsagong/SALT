"use client";

// 클라이언트 잎: 탭 상태를 갖고, 실시간 테이블을 ssr:false 로 내린다.
import { FlexBox } from "@repo/ui/flexBox";
import { Margin } from "@repo/ui/margin";
import { Section } from "@repo/ui/section";
import { ServiceIcon } from "@repo/ui/serviceicon";
import { Tabs } from "@repo/ui/tabs";
import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, { type ReactNode, Suspense, useCallback, useEffect, useState } from "react";

import { StatusLine } from "@repo/ui/statusLine";
import { INVESTMENTS_ASSET_PARAM, INVESTMENTS_NEWS_PARAM, INVESTMENTS_TAB_PARAM } from "@repo/web-shared/config";
import { BOUNDARY_MESSAGES } from "@repo/web-shared/i18n";
import { useLazyComponent, useScrollRestoreOnBack } from "@repo/web-shared/lib";


import {
  ASSET_CLASS_TABS,
  DEFAULT_ASSET_CLASS_TAB,
  DEFAULT_MARKET_BOARD_TAB,
  MARKET_BOARD_MESSAGES,
  MARKET_BOARD_TABS,
  WATCH_LIST_TAB,
  type PreviewRenderer,
} from "../model";
import { boardTitle, headingRow } from "./MarketBoardLayout.css";
import { placeholder as summaryPlaceholder } from "./MarketSummaryStrip.css";

const RealtimeMarketTable = dynamic(
  () =>
    import("./RealtimeMarketTable").then((mod) => mod.RealtimeMarketTable),
  {
    ssr: false,
    loading: () => null,
  }
);

/**
 * 관심 종목 탭도 `ssr:false` 다.
 *
 * 토큰이 `localStorage` 에 있어서(`FE-REQ-008` §6-4) 서버 렌더는 언제나 "로그인 안 됨"을
 * 그리고 클라이언트는 다른 것을 그린다 — 하이드레이션 불일치다. 쿠키로 옮기면
 * (`FE-REQ-013`) 이 탭이 서버 컴포넌트로 내려갈 수 있다.
 * (2026-11-05 정정: 토큰은 이제 httpOnly 쿠키라 서버도 읽는다 — `FE-REQ-013` FR-80 2단계. 이 자리가 클라이언트에 남은 것은 아직 서버 조회로 옮기지 않아서다 — 목록은 `FE-REQ-013` FR-81)
 */
const WatchlistTab = dynamic(
  () => import("./WatchlistTab").then((mod) => mod.WatchlistTab),
  {
    ssr: false,
    loading: () => null,
  }
);

/**
 * 시장 요약 띠(`FE-REQ-037`)도 `ssr:false` 잎이다. 시세 조회 · WS 가 브라우저에만 있고, 정적으로 부르면
 * 엔티티 barrel 이 페이지 첫 로드에 들어온다(`model/index.ts` 주석). 청크가 오기 전에는 카드 높이만큼
 * 자리를 잡아 탭 · 표가 밀리지 않게 한다(FR-8).
 */
const MarketSummaryStrip = dynamic(
  () => import("./MarketSummaryStrip").then((mod) => mod.MarketSummaryStrip),
  {
    ssr: false,
    loading: () => <div className={summaryPlaceholder} aria-hidden="true" />,
  }
);

/**
 * 시세 화면 뉴스 모달 하나(`FE-REQ-065`) — 엔티티 barrel 을 쓰므로 늦게 온다. 정적으로 부르면 모달 · 본문 조회가 첫 로드에 실려
 * `/investments` 가 153 → 165 kB 였다(2026-11-10 운영 빌드 대조, `87eb8083`). 주소에 `?news=` 가 있을 때만 그린다
 */
const loadNewsModalHost = () => import("./BookmarkableNewsModalHost").then((mod) => mod.BookmarkableNewsModalHost);

/**
 * 뉴스를 눌러 주소가 바뀐 뒤 받는 잎 — 청크를 못 받으면 보드는 그대로 두고 한 줄만(`useLazyComponent`, 2026-11-19).
 * `next/dynamic` 이면 실패가 섹션 경계까지 올라가 시세 보드가 통째로 오류였다. 다른 뉴스를 누르면(주소가 바뀌면) 다시 받는다
 */
const LazyNewsModal = ({ newsKey }: { newsKey: string }) => {
  const { Component, failed, ensure } = useLazyComponent(loadNewsModalHost);
  useEffect(() => {
    void ensure();
  }, [ensure, newsKey]);
  if (Component) return <Component />;
  return failed ? <StatusLine kind="error">{BOUNDARY_MESSAGES.lazyFailed(MARKET_BOARD_MESSAGES.newsModalName)}</StatusLine> : null;
};

/** 국내 주식(F011) 자산군 탭을 보일지 정하는 잎 — 엔티티 barrel 을 쓰므로 늦게 온다 */
const KrStockAvailability = dynamic(
  () => import("./KrStockAvailability").then((mod) => mod.KrStockAvailability),
  { ssr: false, loading: () => null }
);

interface MarketBoardProps {
  /** 우측 패널. 페이지가 AI 코치 패널을 주입한다 — `model/previewSlot.ts` */
  renderPreview?: PreviewRenderer;
  /**
   * 머리 바로 아래 칸(F010 `FE-REQ-040` FR-7). 페이지가 위험 · 판정 성적표 카드를 주입한다 — 위젯끼리 import 할 수 없다.
   * 시세 요약 띠보다 위다: 첫 화면에 "오늘 내 위험"이 먼저 보여야 한다(리서치 §9-4). 자산군 탭마다 다시 그린다 —
   * 국내 탭엔 국내 성적만(`FE-REQ-050` FR-5)
   */
  renderLead?: (assetClass: string) => ReactNode;
}

/**
 * 자산군은 **주소가 정한다** — `?asset=kr_stock` = 주식, 없으면 코인(머리 메뉴 코인 · 주식 · 검색 모달 업종 · 지수 줄이 같은 주소, `FE-REQ-069` FR-5).
 * ~~본문 자산군 탭~~ 2026-11-10 머리 메뉴로 올라갔다. 주소를 읽는 잎을 따로 두고 Suspense 로 감싼다 — 보드 전체가 `useSearchParams` 때문에
 * 클라이언트로 미뤄지지 않게. 국내가 안 열리면(키 꺼짐) 아래 판정이 코인으로 되돌린다
 */
const AssetParamSync = ({ onAsset, onTab }: { onAsset: (asset: string) => void; onTab: (tab: string) => void }) => {
  const params = useSearchParams();
  const asset = params?.get(INVESTMENTS_ASSET_PARAM) ?? null;
  const tab = params?.get(INVESTMENTS_TAB_PARAM) ?? null;
  useEffect(() => {
    onAsset(asset && ASSET_CLASS_TABS.some((item) => item.id === asset) ? asset : DEFAULT_ASSET_CLASS_TAB);
  }, [asset, onAsset]);
  // 표 탭도 주소가 정한다(`FE-REQ-047` FR-11) — 모르는 값이면 실시간
  useEffect(() => {
    onTab(tab && MARKET_BOARD_TABS.some((item) => item.id === tab) ? tab : DEFAULT_MARKET_BOARD_TAB);
  }, [tab, onTab]);
  // 뉴스 모달은 주소에 `?news=` 가 있을 때만 싣는다 — 없는 동안 그 청크를 받지 않는다
  const news = params?.get(INVESTMENTS_NEWS_PARAM);
  return news ? <LazyNewsModal newsKey={news} /> : null;
};

/** 조합만 한다. 비즈니스 로직은 `entities/market` 과 그 위의 feature 가 갖는다. */
export const MarketBoard = ({ renderPreview, renderLead }: MarketBoardProps) => {
  const [activeTab, setActiveTab] = useState(DEFAULT_MARKET_BOARD_TAB);
  const [assetTab, setAssetTab] = useState(DEFAULT_ASSET_CLASS_TAB);
  const [krAvailable, setKrAvailable] = useState(false);
  // 자산군 탭이 사라지면(키 꺼짐) 코인으로 돌아온다 — 빈 국내 주식 화면에 남지 않는다
  const assetClass = krAvailable ? assetTab : DEFAULT_ASSET_CLASS_TAB;
  const router = useRouter();
  const pathname = usePathname();
  // 상세에서 뒤로 오면 떠날 때의 스크롤 자리로 — 표가 브라우저에서 늦게 차 Next 기본 복원이 0 으로 잘렸다(`FE-REQ-047` FR-11)
  useScrollRestoreOnBack();
  // 탭을 누르면 주소를 바꾼다(기록을 쌓지 않는 replace · 스크롤 그대로) — 상세에서 뒤로 오면 같은 탭. 화면은 주소 → `onTab` 이 바꾼다
  const changeTab = useCallback(
    (next: string) => {
      setActiveTab(next);
      const query = new URLSearchParams(window.location.search);
      if (next === DEFAULT_MARKET_BOARD_TAB) query.delete(INVESTMENTS_TAB_PARAM);
      else query.set(INVESTMENTS_TAB_PARAM, next);
      const search = query.toString();
      router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
    },
    [pathname, router],
  );
  return (
    <Section noContainer padding="none">
      <Suspense fallback={null}>
        {/* 자산군 · 뉴스 모달 — 주소(`?asset=` · `?news=&newsOf=`)가 상태라 새로고침 · 뒤로가기에도 같은 화면(`FE-REQ-069` · `FE-REQ-065`) */}
        <AssetParamSync onAsset={setAssetTab} onTab={setActiveTab} />
      </Suspense>
      <FlexBox direction="column">
        <div className={headingRow}>
          <FlexBox direction="row" align="center" gap="lg">
            <ServiceIcon variant="analysis" />
            {/* 화면의 첫 제목 — h1 · 18/700(`FE-REQ-047` FR-5) */}
            <h1 className={boardTitle}>{MARKET_BOARD_MESSAGES.heading}</h1>
          </FlexBox>
          {/* 종목 검색 · 코치 리포트 진입은 머리로 옮겼다(검색 2026-11-09 `FE-REQ-066` · 리포트 2026-11-10 `FE-REQ-069` 머리 메뉴) */}
        </div>
        {/*
          ~~자산군 탭(F011 `FE-REQ-041`)~~ 2026-11-10 머리 메뉴 코인 · 주식(`FE-REQ-069`) — 여기는 국내를 볼 수 있는지만 판정한다
          (키 없음이면 `?asset=kr_stock` 이어도 코인)
        */}
        <KrStockAvailability onChange={setKrAvailable} />
        {/*
          머리 띠 · 시장 요약 띠는 자산군마다 같은 자리 · 같은 컴포넌트, 데이터만 다르다(`FE-REQ-050` FR-1 · FR-5). 국내 탭에 코인
          숫자를 두지 않는다 — 머리 띠는 국내 성적만, 요약 띠는 국내 요약(대표 지수 · 작은 칸 · 오늘의 시장 + 다가오는 일정).
          `key` — 탭을 바꾸면 띠가 새로 선다(이전 자산군 값이 한 프레임 남지 않게)
        */}
        {renderLead?.(assetClass)}
        <Margin top="xl">
          <MarketSummaryStrip key={assetClass} assetClass={assetClass} />
        </Margin>
        <Margin top="xl">
          <Tabs
            tabs={MARKET_BOARD_TABS}
            activeTab={activeTab}
            onTabChange={changeTab}
          />
        </Margin>
        <Margin top="md">
          <Suspense fallback={null}>
            {/* `key` — 자산군을 바꾸면 선택 · 필터 · 깜빡임 상태를 새로 시작한다(다른 종목 목록이다) */}
            {activeTab === DEFAULT_MARKET_BOARD_TAB && (
              <RealtimeMarketTable key={assetClass} renderPreview={renderPreview} assetClass={assetClass} />
            )}
            {activeTab === WATCH_LIST_TAB && (
              <WatchlistTab key={assetClass} renderPreview={renderPreview} assetClass={assetClass} />
            )}
          </Suspense>
        </Margin>
      </FlexBox>
    </Section>
  );
};

export default MarketBoard;
