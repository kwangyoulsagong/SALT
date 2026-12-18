/** 모니터 서버(127.0.0.1:4090)는 같은 출처 — 읽기만 한다. 캐시는 늘 끈다(1분마다 새 판정) */
export class HttpError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
    this.name = "HttpError";
  }
}

export const getJson = async <T>(url: string): Promise<T> => {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new HttpError(response.status);
  return (await response.json()) as T;
};
