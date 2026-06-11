"use client";

import type { ChatMessage } from "@/lib/types";

interface Props {
  msg: ChatMessage;
  onCite: (chunkId: string) => void;
}

/** Render answer text, turning [1] [2] markers into clickable citation chips. */
function renderWithCitations(
  text: string,
  retrievedIds: string[],
  onCite: (chunkId: string) => void,
) {
  const parts = text.split(/(\[\d+\])/g);
  return parts.map((part, i) => {
    const m = part.match(/^\[(\d+)\]$/);
    if (!m) return <span key={i}>{part}</span>;
    const n = parseInt(m[1], 10);
    const chunkId = retrievedIds[n - 1];
    if (!chunkId) return <span key={i}>{part}</span>;
    return (
      <button
        key={i}
        onClick={() => onCite(chunkId)}
        title="Show this source"
        className="mx-0.5 inline-flex -translate-y-1 items-center rounded-md bg-accent-soft px-1.5 text-[11px] font-bold text-accent-deep transition hover:bg-accent hover:text-white"
      >
        {n}
      </button>
    );
  });
}

export default function AnswerBubble({ msg, onCite }: Props) {
  if (msg.error) {
    return (
      <div className="fade-up mb-4 flex">
        <div className="max-w-[90%] rounded-2xl rounded-bl-md border border-warn-border bg-warn-bg px-4 py-3 text-[14px] text-warn-text">
          ⚠️ {msg.error}
        </div>
      </div>
    );
  }

  const payload = msg.payload;
  if (!payload) return null;
  const retrievedIds = (msg.retrieved ?? []).map((c) => c.id);

  if (payload.refusal) {
    return (
      <div className="fade-up mb-4 flex">
        <div className="max-w-[90%] rounded-2xl rounded-bl-md border border-warn-border bg-warn-bg px-4 py-3">
          <div className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-warn-text">
            ✋ Not in these documents
          </div>
          <p className="mt-1.5 text-[15px] leading-relaxed text-foreground">
            {renderWithCitations(payload.answer, retrievedIds, onCite)}
          </p>
          <p className="mt-2 text-[12px] font-medium text-warn-text">
            I only answer from your documents — no guessing. That&apos;s the
            point.
          </p>
        </div>
      </div>
    );
  }

  const pct = Math.round(payload.confidence * 100);

  return (
    <div className="fade-up mb-4 flex">
      <div className="max-w-[90%] rounded-2xl rounded-bl-md border border-line bg-surface px-4 py-3 shadow-sm">
        <p className="text-[15px] leading-relaxed">
          {renderWithCitations(payload.answer, retrievedIds, onCite)}
        </p>
        <div className="mt-3 flex items-center gap-3 border-t border-line pt-2.5">
          <div className="h-1 w-24 overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full bg-accent transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-[12px] font-semibold text-muted">
            {pct}% grounded · {payload.citations.length} source
            {payload.citations.length === 1 ? "" : "s"} cited
          </span>
        </div>
      </div>
    </div>
  );
}
