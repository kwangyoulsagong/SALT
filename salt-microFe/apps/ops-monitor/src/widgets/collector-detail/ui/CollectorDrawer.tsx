import { useRef } from "react";

import { X } from "lucide-react";

import { IconButton } from "@repo/ui/iconButton";
import { Spinner } from "@repo/ui/spinner";
import { useFocusTrap } from "@repo/ui/useFocusTrap";
import { useScrollLock } from "@repo/ui/useScrollLock";

import {
  CollectorKind,
  CollectorState,
  StateBadge,
  cellOf,
  progressPercent,
  useCollectorDetail,
  type CollectorDetail,
} from "@/entities/collector";
import { AGO_WORDS, DURATION_WORDS } from "@/shared/i18n";
import { ago, duration, kstDateTime, kstTime, useElementWidth } from "@/shared/lib";

import { DETAIL_MESSAGES as M } from "../model/messages";
import { AgeChart } from "./AgeChart";
import * as s from "./drawer.css";

/** 명령 · 경로만 고정폭 — 한글 설명은 본문 글꼴 */
const isCommand = (text: string) =>
  /^(ops\/|psql|node|npm|pnpm|uv |curl|launchctl|tail|git )/.test(text) && !/[가-힣]/.test(text.split(" — ")[0] ?? "");

const unique = (parts: (string | null | undefined)[]) => parts.filter((v, i, a): v is string => !!v && a.indexOf(v) === i);

const Body = ({ detail, now }: { detail: CollectorDetail; now: number }) => {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const x = detail.row;
  const backfill = x.kind === CollectorKind.Backfill;
  const why = unique([x.cause ? `${M.causePrefix}${x.cause}` : null, x.note, x.detail]).join(" · ");
  const todo = typeof detail.cfg.todo === "string" ? detail.cfg.todo : null;
  const pct = progressPercent(x);

  return (
    <>
      <div className={s.facts}>
        <div className={s.fact}>
          <span className={s.factLabel}>{M.lastData}</span>
          <span className={s.factValue} title={kstDateTime(x.lastAt)}>
            {x.lastAt ? ago(x.lastAt, now, AGO_WORDS) : "—"}
          </span>
        </div>
        <div className={s.fact}>
          <span className={s.factLabel}>{backfill ? M.remaining : M.nextExpected}</span>
          <span className={s.factValue}>
            {backfill ? (x.state === CollectorState.Done ? M.done : duration(x.eta, DURATION_WORDS)) : x.next ? kstTime(x.next) : "—"}
          </span>
        </div>
        <div className={s.fact}>
          <span className={s.factLabel}>{backfill ? M.progress : M.process}</span>
          <span className={s.factValue}>{backfill ? (pct == null ? "—" : `${pct}%`) : (x.procs ?? []).join(", ") || "—"}</span>
        </div>
      </div>

      {why ? (
        <section className={s.section}>
          <h3 className={s.sectionTitle}>{M.why}</h3>
          <p className={s.text}>{why}</p>
        </section>
      ) : null}

      {x.lastError ? (
        <section className={s.section}>
          <h3 className={s.sectionTitle}>{M.lastError}</h3>
          <pre className={`${s.pre} ${s.preError}`}>{x.lastError}</pre>
        </section>
      ) : null}

      {todo ? (
        <section className={s.section}>
          <h3 className={s.sectionTitle}>{M.todo}</h3>
          {isCommand(todo) ? <pre className={s.pre}>{todo}</pre> : <p className={s.text}>{todo}</p>}
        </section>
      ) : null}

      <section className={s.section}>
        <h3 className={s.sectionTitle}>
          {backfill ? M.position : M.age}
          <span className={s.sectionSub}>{M.sevenDays}</span>
        </h3>
        <div ref={ref}>
          <AgeChart detail={detail} now={now} width={width} />
        </div>
        <div className={s.keys}>
          <span className={s.key}>
            <i className={s.keyLine} />
            {backfill ? M.position : M.age}
          </span>
          {!backfill && detail.cfg.warnMin != null ? (
            <>
              <span className={s.key}>
                <i className={s.keyDash} />
                {M.warnLine(duration(detail.cfg.warnMin, DURATION_WORDS))}
              </span>
              <span className={s.key}>
                <i className={s.keyZone} />
                {M.critZone}
              </span>
            </>
          ) : null}
          {detail.marks.length ? (
            <span className={s.key}>
              <i className={s.keyMark} />
              {M.sleepMark}
            </span>
          ) : null}
        </div>
      </section>

      <section className={s.section}>
        <h3 className={s.sectionTitle}>
          {M.logs}
          <span className={s.sectionSub}>{M.logsSub}</span>
        </h3>
        <pre className={s.pre}>{detail.logLines.join("\n") || M.noLogs}</pre>
      </section>

      <details className={s.details}>
        <summary className={s.summary}>{M.config}</summary>
        <section className={s.section}>
          <h3 className={s.sectionTitle}>
            {M.config.split(" · ")[0]}
            <span className={s.sectionSub}>{M.configFile}</span>
          </h3>
          <pre className={s.pre}>{JSON.stringify(detail.cfg, null, 1)}</pre>
        </section>
        {detail.sqls.map((q) => (
          <section key={q.name} className={s.section}>
            <h3 className={s.sectionTitle}>
              {M.sqlTitle}
              <span className={s.sectionSub}>{q.name}</span>
            </h3>
            <pre className={s.pre}>{q.text}</pre>
          </section>
        ))}
      </details>
    </>
  );
};

export interface CollectorDrawerProps {
  /** 열린 수집기 번호 — 없으면 닫힘 */
  id: string | null;
  /** 판정이 새로 오면 상세도 다시 읽는다 */
  refreshKey: number;
  now: number;
  onClose: () => void;
}

/** 상세 서랍 — 판정 근거 · 7일 그래프 · 로그 · 설정. Esc · 바깥 누름 · 닫기로 닫힌다 */
export const CollectorDrawer = ({ id, refreshKey, now, onClose }: CollectorDrawerProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const open = id != null;
  const { detail, failed } = useCollectorDetail(id, refreshKey);
  useFocusTrap(ref, open, { onEscape: onClose });
  useScrollLock(open);
  if (!open) return null;

  const name = detail?.row.name ?? id;

  return (
    <>
      <div className={s.scrim} onClick={onClose} aria-hidden="true" />
      <div ref={ref} className={s.drawer} role="dialog" aria-modal="true" aria-labelledby="drawer-title" tabIndex={-1}>
        <div className={s.head}>
          {detail ? <StateBadge state={cellOf(detail.row.state)} /> : null}
          <h2 id="drawer-title" className={s.title}>
            {name}
          </h2>
          {detail ? <span className={s.id}>{detail.row.id}</span> : null}
          <IconButton className={s.close} icon={<X size={18} aria-hidden="true" />} label={M.close} onClick={onClose} />
        </div>
        <div className={s.body}>
          {detail ? (
            <Body detail={detail} now={now} />
          ) : failed ? (
            <p className={s.note}>{M.unreachable}</p>
          ) : (
            <div className={s.note}>
              <Spinner size="sm" label={M.loading} />
            </div>
          )}
        </div>
      </div>
    </>
  );
};
