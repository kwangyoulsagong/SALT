import type { MarketApi } from "../../market/application/api";
import type { CoinNameSource } from "../domain";

/** 코인 마스터 이름 ACL(`SRV-REQ-072`) — `market` 이 `news` 뒤에 조립되므로 부를 때 찾는다(수집 회차 — 조립이 끝난 뒤) */
export class CoinNameAdapter implements CoinNameSource {
  constructor(private readonly market: () => Pick<MarketApi, "cryptoNames">) {}

  coinNames() {
    return this.market().cryptoNames();
  }
}
