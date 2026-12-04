"use client";

import { AssetIcon } from "@repo/ui/assetIcon";
import { FlexBox } from "@repo/ui/flexBox";
import { Image } from "@repo/ui/image";
import {
  ScrollTableContainer,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@repo/ui/table";
import { Text } from "@repo/ui/text";
import useDebounce from "@repo/ui/useDebounce";
import { Skeleton } from "@repo/ui/skeleton";
import { StatusLine } from "@repo/ui/statusLine";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  ChangeRateCell,
  displayedChange,
  indexWatchlistBySymbol,
  KrQuoteBadges,
  WhyMovedRowChip,
  KrSessionLine,
  MARKET_CHANGE_MESSAGES,
  MARKET_MESSAGES,
  MARKET_TABLE_HEADERS,
  MarketAssetClass,
  MarketFilterTabs,
  MarketOrder,
  MarketPeriod,
  MarketPreview,
  MarketSort,
  overviewItemToPreviewSubject,
  PriceCell,
  selectRowOnKey,
  toKrOverviewQuery,
  useBoardOverview,
  useKrMarketStatus,
  useKrOverviewRealtime,
  useMarketOverviewRealtime,
  useWatchlist,
  WatchlistAssetType,
} from "@/entities/market";
import { NewsBookmarkProvider } from "@/features/toggle-news-bookmark";
import { WatchlistStarButton } from "@/features/toggle-watchlist";

import { useDetailLink } from "../lib";
import { DEFAULT_MARKET_PARAMS } from "../model/previewParams";
import type { PreviewRenderer } from "../model/previewSlot";
import {
  headerLineFit,
  nameLink,
  previewPane,
  splitLayout,
  tablePane,
} from "./MarketBoardLayout.css";
import { RealtimeAsOf } from "./RealtimeAsOf";

/**
 * hover 로 프리뷰 심볼을 바꾸기까지의 대기.
 *
 * 마우스가 목록을 **지나가는 것**과 **멈추는 것**을 구분한다. 없으면 20행을 스쳐도
 * 20번 선택이 일어나고, 심볼마다 차트·지표 요청 두 개와 WebSocket 재구독이 따라온다.
 * 입력 반영 예산이 100ms 라(`performance-frontend.md` §1) 그 안쪽으로 잡았다.
 */
const HOVER_SELECT_DELAY_MS = 80;

/**
 * 실시간 테이블 + 우측 프리뷰 조합 (`market-board`).
 *
 * **변경 금지 목록이다** (FR-36): 5컬럼 · 필터 3그룹 · 변동률 blink 2초 · 2컬럼 배치.
 *
 * **국내 주식도 이 컴포넌트다**(F011 `FE-REQ-041` — "똑같은 화면, 데이터만 다르다"). 자산군이 바꾸는 것은 데이터 소스
 * (`useBoardOverview`) · 실시간 구독(코인 업비트 중계 / 국내 주식 KIS 체결 중계) · 머리 첫 칸(실시간 기준 시각 / 장 상태 줄) ·
 * 이름 옆 배지(상하한 · 종목 상태 · 시세 출처)뿐이다. 열 · 필터 · hover 미리보기 · 클릭 상세 · 깜빡임 · 관심 별은 같다.
 */
export const RealtimeMarketTable = ({
  renderPreview,
  assetClass: assetClassId = MarketAssetClass.Crypto,
}: {
  renderPreview?: PreviewRenderer;
  assetClass?: string;
}) => {
  // 탭 id(문자열)를 받는다 — `MarketBoard` 는 엔티티 barrel 을 값으로 부르지 않는다(첫 로드 번들)
  const assetClass =
    assetClassId === MarketAssetClass.KrStock
      ? MarketAssetClass.KrStock
      : MarketAssetClass.Crypto;
  const isKr = assetClass === MarketAssetClass.KrStock;
  // KIS 상태(시세 제공 지연 줄) — 탭 판정 잎과 같은 쿼리 키라 요청이 늘지 않는다
  const krStatus = useKrMarketStatus();
  /**
   * 초기값이 `DEFAULT_MARKET_PARAMS` 와 **같아야 한다** — 관심 종목 탭의 프리뷰가
   * 그 파라미터로 같은 목록을 읽는다. 어긋나면 쿼리 키가 갈라져 목록을 두 번 받는다.
   */
  const [filters, setFilters] = useState<{
    sort: MarketSort;
    order: MarketOrder;
    period: MarketPeriod;
  }>({
    sort: DEFAULT_MARKET_PARAMS.sort,
    order: DEFAULT_MARKET_PARAMS.order,
    period: DEFAULT_MARKET_PARAMS.period,
  });
  const [selectedSymbol, setSelectedSymbol] = useState<string>("");
  const [blinkingSymbol, setBlinkingSymbol] = useState<string>("");
  /**
   * hover 선택은 **디바운스해서** 넘긴다. 첫 선택(아래 effect)은 즉시다 —
   * 화면이 뜨는 순간에는 기다릴 이유가 없다.
   */
  const selectSymbol = useCallback((symbol: string) => {
    setSelectedSymbol(symbol);
  }, []);
  const selectSymbolOnHover = useDebounce(selectSymbol, HOVER_SELECT_DELAY_MS);
  const { hrefOf: detailHref, open: openDetail } = useDetailLink();

  const handleBlink = useCallback((symbol: string) => {
    setBlinkingSymbol(symbol);
    setTimeout(() => {
      setBlinkingSymbol("");
    }, 2000);
  }, []);

  const params = useMemo(
    () => ({
      page: DEFAULT_MARKET_PARAMS.page,
      limit: DEFAULT_MARKET_PARAMS.limit,
      sort: filters.sort,
      order: filters.order,
      period: filters.period,
    }),
    [filters],
  );

  // 크래시하지는 않지만(`data?.items ?? []`) 재시도 대기 구간에 빈 테이블이 번쩍인다.
  // 같은 이유로 `isPending` 을 본다.
  const { data, isPending, isError } = useBoardOverview(assetClass, params);
  const isRealtime = filters.period === MarketPeriod.Realtime;
  const items = useMemo(() => data?.items ?? [], [data?.items]);

  /**
   * 별 상태는 **관심 종목 탭과 같은 쿼리**에서 온다 (`FE-REQ-010` FR-34).
   * 여기서 추가/제거하면 그 탭이, 그 탭에서 바꾸면 여기가 따라 바뀐다 — 두 화면을
   * 잇는 코드는 없고 캐시 키 하나가 그 일을 한다.
   */
  const { data: watchlist } = useWatchlist();
  const watchedBySymbol = useMemo(
    () => indexWatchlistBySymbol(watchlist?.items ?? []),
    [watchlist?.items],
  );
  const symbols = useMemo(() => items.map((item) => item.symbol), [items]);
  // 두 구독을 늘 부르고 쓰지 않는 쪽은 종목을 비운다(훅 순서 고정)
  useMarketOverviewRealtime(params, isKr ? [] : symbols, handleBlink);
  const krRealtimeRefused = useKrOverviewRealtime(
    toKrOverviewQuery(params),
    isKr ? symbols : [],
    handleBlink,
  );
  const firstSymbol = items[0]?.symbol;

  useEffect(() => {
    if (firstSymbol && !selectedSymbol) {
      setSelectedSymbol(firstSymbol);
    }
  }, [firstSymbol, selectedSymbol]);

  const previewSubject = useMemo(() => {
    const found = items.find((item) => item.symbol === selectedSymbol);
    return found ? overviewItemToPreviewSubject(found) : undefined;
  }, [selectedSymbol, items]);

  /**
   * 필터는 대기 · 실패 때도 그 자리에 있다(FE-REQ-062 FR-8) — 필터를 바꾸면 쿼리 키가 바뀌어 대기로 돌아가는데, 전에는 필터까지
   * 스켈레톤으로 바뀌어 다시 마운트됐다(고른 면이 미끄러지지 못하고 필터가 깜빡였다, 2026-11-26 실측)
   */
  const filterTabs = (
    <MarketFilterTabs
      sort={filters.sort}
      order={filters.order}
      period={filters.period}
      onChange={(next) => setFilters((prev) => ({ ...prev, ...next }))}
    />
  );

  if (isPending) {
    // 문장 한 줄 대신 행 모양 스켈레톤 — 표가 들어올 자리를 미리 보인다 (FE-REQ-044 P-19)
    return (
      <FlexBox direction="column">
        {filterTabs}
        <div role="status" aria-busy="true" aria-label={MARKET_MESSAGES.loading}>
          <Skeleton lines={8} height={40} radius="base" />
        </div>
      </FlexBox>
    );
  }

  if (isError) {
    return (
      <FlexBox direction="column">
        {filterTabs}
        <StatusLine kind="error">{MARKET_MESSAGES.loadFailed}</StatusLine>
      </FlexBox>
    );
  }

  return (
    <FlexBox direction="column">
      {filterTabs}
      <FlexBox justify="between" gap="2xl" className={splitLayout}>
        <div className={tablePane}>
          <ScrollTableContainer maxHeight="viewport" hideScrollbar>
            <Table>
              <TableHeader bordered={false}>
                <TableRow>
                  <TableHeaderCell align="left">
                    {isKr ? (
                      data?.krSession && (
                        <div className={headerLineFit}>
                          <KrSessionLine
                            session={data.krSession}
                            provider={
                              krStatus.data?.status === "ok"
                                ? krStatus.data.provider
                                : undefined
                            }
                            realtimeRefused={krRealtimeRefused !== null}
                          />
                        </div>
                      )
                    ) : (
                      <RealtimeAsOf />
                    )}
                  </TableHeaderCell>
                  {MARKET_TABLE_HEADERS.map((th) => (
                    <TableHeaderCell key={th.id} align="right">
                      {th.value}
                    </TableHeaderCell>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const selected = item.symbol === selectedSymbol;
                  const change = displayedChange(item, filters.period);
                  // 기간 값은 틱마다 바뀌지 않는다. 바뀌지 않는 숫자가 깜박이면 거짓이다
                  const blink = isRealtime && blinkingSymbol === item.symbol;
                  return (
                    <TableRow
                      key={item.market}
                      /*
                    화면에 영향을 주는 값을 **전부** memoKey 에 넣는다. `TableRow` 는
                    `memoKey` 만 비교하므로(`@repo/ui/table`) 빠진 값은 바뀌어도 그려지지 않는다.
                    별 상태가 빠져 있어 채워진 별이 다음 틱에야 나타났고, **선택 상태가 빠져
                    있어 `aria-selected` 가 첫 행에 멈춰 있었다**(2026-09-21 실측).
                  */
                      memoKey={`${item.currentPrice}-${change}-${blink}-${watchedBySymbol.has(
                        item.symbol.toUpperCase(),
                      )}-${selected}-${item.high24h}-${item.low24h}-${item.kr ? `${item.kr.feed}-${item.kr.limitState}-${item.kr.status.join()}` : ""}`}
                      hoverable
                      clickable
                      tabIndex={0}
                      aria-selected={selected}
                      onMouseEnter={() => selectSymbolOnHover(item.symbol)}
                      onFocus={() => selectSymbol(item.symbol)}
                      onClick={() => openDetail(item.symbol)}
                      onKeyDown={selectRowOnKey(() => openDetail(item.symbol))}
                    >
                      <TableCell align="left">
                        <FlexBox align="center" gap="md">
                          <WatchlistStarButton
                            entry={watchedBySymbol.get(
                              item.symbol.toUpperCase(),
                            )}
                            displayName={item.koreanName}
                            request={{
                              assetType: isKr
                                ? WatchlistAssetType.KrStock
                                : WatchlistAssetType.Crypto,
                              symbol: item.symbol,
                              name: item.koreanName,
                            }}
                          />
                          {item.logoUrl && !item.kr ? (
                            <Image
                              radius={9999}
                              width={30}
                              height={30}
                              src={item.logoUrl}
                              alt={item.koreanName}
                            />
                          ) : (
                            // 국내 주식 로고는 서버가 준 외부 주소라 없을 수 있다(404) — `AssetIcon` 이 실패하면 이름 이니셜로 넘어간다.
                            // 로고(30px) 자리에 가장 가까운 32px
                            <AssetIcon
                              symbol={item.koreanName}
                              src={item.logoUrl || undefined}
                              name={item.koreanName}
                              size="md"
                            />
                          )}
                          {/* 진짜 링크 — 가운데 클릭 · 새 탭 · 검색 로봇. 행 클릭과 겹쳐 두 번 가지 않게 멈춘다 */}
                          <Link
                            href={detailHref(item.symbol)}
                            prefetch={false}
                            className={nameLink}
                            onClick={(event) => event.stopPropagation()}
                          >
                            <Text variant="bodyLarge">{item.koreanName}</Text>
                          </Link>
                          {item.kr && data?.krSession && (
                            <KrQuoteBadges
                              quote={item.kr}
                              session={data.krSession}
                              compact
                            />
                          )}
                          {/* 카드가 서는 날(서버 `moveCard`) — 상세 "왜 움직였나" 카드로(F016 단계 C · FE-REQ-063 FR-6) */}
                          {item.moveCard && <WhyMovedRowChip href={detailHref(item.symbol)} name={item.koreanName} />}
                        </FlexBox>
                      </TableCell>
                      <TableCell align="right">
                        <PriceCell value={item.currentPrice} />
                      </TableCell>
                      <TableCell align="right">
                        {change === null ? (
                          <span title={MARKET_CHANGE_MESSAGES.unknownTitle}>
                            <Text variant="bodyLarge" color="tertiary">
                              {MARKET_CHANGE_MESSAGES.unknown}
                            </Text>
                          </span>
                        ) : (
                          <ChangeRateCell value={change} blink={blink} />
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <PriceCell value={item.high24h} />
                      </TableCell>
                      <TableCell align="right">
                        <PriceCell value={item.low24h} />
                      </TableCell>
                      <TableCell align="right">
                        <PriceCell
                          value={Number(item.tradeValue24h.toFixed(0))}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </ScrollTableContainer>
        </div>

        <div className={previewPane}>
          {/* 미리보기 뉴스 줄 · 모달에 북마크 버튼(`FE-REQ-428`) — 표 청크 안이라 시세 화면 첫 로드에 실리지 않는다 */}
          <NewsBookmarkProvider>
            {renderPreview ? (
              renderPreview(previewSubject)
            ) : (
              <MarketPreview subject={previewSubject} />
            )}
          </NewsBookmarkProvider>
        </div>
      </FlexBox>
    </FlexBox>
  );
};

export default RealtimeMarketTable;
