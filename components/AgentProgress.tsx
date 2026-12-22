"use client";

// Live multi-agent status bar and activity feed: shows real SSE progress from @openai/agents
// (advocates, quote guardrails, swapped-order judge passes, and adaptive cross-examination).
import { Check, RefreshCw, ShieldCheck } from "lucide-react";
import { Thinking } from "@/components/Thinking";
import type { AgentProgressEvent } from "@/lib/types.ts";

export function AgentProgress({ events, fallbackLabel, compact }: {
  events: AgentProgressEvent[];
  fallbackLabel: string;
  compact?: boolean;
}) {
  const latest = events[events.length - 1];
  const percent = Math.max(4, Math.min(100, Math.round(latest?.progress ?? 6)));
  const recent = events.slice(-4);

  return (
    <div className={compact ? "agent-progress compact" : "agent-progress"} role="status" aria-live="polite">
      <div className="agent-progress-head">
        <Thinking size={compact ? 20 : 24} />
        <div className="agent-progress-now">
          {latest ? (
            <>
              <span className={latest.kind === "guardrail" || latest.kind === "cross_exam" ? "pill" : "pill plain"}>
                {latest.agent}
              </span>
              <span className="agent-progress-detail">{latest.detail}</span>
            </>
          ) : (
            <span className="agent-progress-detail">{fallbackLabel}</span>
          )}
        </div>
        <span className="agent-progress-pct" aria-hidden="true">{percent}%</span>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-label="Agent progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>

      {!compact && recent.length > 1 && (
        <ul className="agent-feed" aria-label="Recent agent steps">
          {recent.slice(0, -1).map((ev, i) => (
            <li key={`${ev.agent}-${ev.progress}-${i}`}>
              {ev.kind === "guardrail" ? (
                <ShieldCheck size={14} aria-hidden />
              ) : ev.kind === "cross_exam" ? (
                <RefreshCw size={14} aria-hidden />
              ) : (
                <Check size={14} aria-hidden />
              )}
              <strong>{ev.agent}</strong>
              <span className="soft">{ev.detail}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
