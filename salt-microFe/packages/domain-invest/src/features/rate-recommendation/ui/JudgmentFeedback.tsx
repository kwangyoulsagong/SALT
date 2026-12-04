"use client";

import type { JudgmentFeedbackVerdict } from "@repo/core/coach";
import { Chip } from "@repo/ui/chip";
import { Skeleton } from "@repo/ui/skeleton";
import { StatusLine } from "@repo/ui/statusLine";
import { useState } from "react";

import { useJudgmentFeedbackReasons, useSendJudgmentFeedback } from "../api";
import { RATE_JUDGMENT_MESSAGES as M } from "../model";
import * as s from "./judgmentFeedback.css";

interface JudgmentFeedbackProps {
  symbol: string;
  mode: "scalp" | "long_term";
}

/**
 * 판단 피드백 줄(`FE-REQ-431`) — 종목 판단 줄 맨 아래.
 *
 * "도움됐어요"는 누르면 바로 보낸다. "아니에요"는 이유 칩을 펼치기만 하고, 이유를 고르면 보낸다 — 의견 하나가 기록 하나다
 * (서버는 피드백을 덮어쓰지 않고 쌓는다). 보내는 동안엔 버튼을 막고, 보낸 뒤엔 고른 것을 선택 모양으로 둔다.
 * 실패하면 문구를 보이고 다시 누를 수 있다. 이유 목록 · 문구는 서버 것이다. 로그인 안 했으면 놓는 자리(패널)가 그리지 않는다
 */
export const JudgmentFeedback = ({ symbol, mode }: JudgmentFeedbackProps) => {
  const [open, setOpen] = useState(false);
  const send = useSendJudgmentFeedback();
  const reasons = useJudgmentFeedbackReasons(open);

  const sent = send.isSuccess ? send.variables : undefined;
  const pending = send.isPending ? send.variables : undefined;
  const locked = send.isPending || send.isSuccess;
  const submit = (verdict: JudgmentFeedbackVerdict, reason?: string) => send.mutate({ symbol, mode, verdict, reason });

  const reasonList = () => {
    if (reasons.isError) return <StatusLine kind="error">{M.reasonsFailed}</StatusLine>;
    if (!reasons.data) return <Skeleton lines={1} />;
    return (
      <div className={s.reasons} role="group" aria-label={M.reasonsLabel}>
        {reasons.data.reasons.map(({ code, label }) => (
          <Chip
            key={code}
            size="sm"
            selected={sent?.reason === code || pending?.reason === code}
            disabled={locked}
            onPress={() => submit("not_helpful", code)}
          >
            {label}
          </Chip>
        ))}
      </div>
    );
  };

  return (
    <div className={s.root}>
      <div className={s.line} role="group" aria-label={M.groupLabel}>
        <Chip
          size="sm"
          selected={sent?.verdict === "helpful" || pending?.verdict === "helpful"}
          disabled={locked}
          onPress={() => {
            setOpen(false);
            submit("helpful");
          }}
        >
          {M.helpful}
        </Chip>
        <Chip
          size="sm"
          selected={open || sent?.verdict === "not_helpful"}
          disabled={locked}
          aria-expanded={open}
          onPress={() => {
            send.reset();
            setOpen((value) => !value);
          }}
        >
          {M.notHelpful}
        </Chip>
      </div>
      {open && reasonList()}
      {send.isSuccess && (
        <StatusLine kind="success" live>
          {M.sent}
        </StatusLine>
      )}
      {send.isError && (
        <StatusLine kind="error" live>
          {M.failed}
        </StatusLine>
      )}
    </div>
  );
};
