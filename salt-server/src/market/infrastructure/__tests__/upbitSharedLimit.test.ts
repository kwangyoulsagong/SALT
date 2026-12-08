import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";

/**
 * 업비트 한도(그룹별 초당 10건)는 **IP 단위**다 — 같은 맥의 서버와 예측 배치의 출발 속도 합이 한도를 넘으면
 * 둘이 겹치는 5분 경계마다 429 가 난다(둘 다 8건일 때 장중 하루 수백 ~ 2천 번, `SRV-REQ-256`).
 * 한쪽만 올리면 이 시험이 깬다. 값은 두 파일의 원문에서 읽는다(모듈을 불러오면 페이서 · HTTP 클라이언트가 생긴다).
 */
const UPBIT_IP_LIMIT_PER_SECOND = 10;
const repo = resolve(__dirname, "../../../../..");

const read = (path: string, pattern: RegExp) => {
  const match = readFileSync(resolve(repo, path), "utf8").match(pattern);
  assert.ok(match, `${path} 에서 ${pattern} 를 못 찾았다 — 이름이 바뀌었으면 이 시험도 고친다`);
  return Number(match[1]);
};

describe("업비트 IP 한도 — 서버 + 예측", () => {
  it("두 프로세스의 초당 출발 수 합이 한도 이하다", () => {
    const server = read("salt-server/src/market/infrastructure/UpbitClient.ts", /const UPBIT_REQUESTS_PER_SECOND = (\d+(?:\.\d+)?);/);
    const forecast = read(
      "salt-forecast/src/salt_forecast/config.py",
      /upbit_requests_per_second: float = Field\(default=(\d+(?:\.\d+)?),/
    );
    assert.ok(server > 0 && forecast > 0);
    assert.ok(server + forecast <= UPBIT_IP_LIMIT_PER_SECOND, `서버 ${server} + 예측 ${forecast} > ${UPBIT_IP_LIMIT_PER_SECOND}`);
  });
});
