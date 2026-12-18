export const PAGE_MESSAGES = {
  unreachableTitle: "모니터에 닿지 않음",
  unreachable: "마지막으로 읽은 판정을 보여 주고 있어요. 모니터 서버 로그를 확인하세요 — ops/salt.sh logs collect-monitor",
  failedTitle: (status: number) => `판정을 읽지 못했어요(HTTP ${status})`,
  failed: "다음 1분 읽기에 다시 시도해요. 모니터 서버 로그 — ops/salt.sh logs collect-monitor",
  pendingTitle: "첫 회차 전",
  pending: (message: string) => `모니터 서버가 첫 판정을 모으는 중이에요 (${message}). 1분 안에 채워져요.`,
} as const;
