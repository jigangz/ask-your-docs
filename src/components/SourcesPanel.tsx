"use client";

import { useEffect, useRef } from "react";
import type { Chunk, Citation } from "@/lib/types";

interface Props {
  chunks: Chunk[];
  citations: Citation[];
  flashId: string | null;
  libraryTitle: string;
  totalChunks: number;
}

/** Wrap the cited quote in <mark> inside the chunk text (first occurrence). */
function highlightQuote(text: string, quote?: string) {
  if (!quote || quote.length < 4) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(quote.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark>{text.slice(idx, idx + quote.length)}</mark>
      {text.slice(idx + quote.length)}
    </>
  );
}

export default function SourcesPanel({
  chunks,
  citations,
  flashId,
  libraryTitle,
  totalChunks,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!flashId || !containerRef.current) return;
    const el = containerRef.current.querySelector(
      `[data-chunk-id="${flashId}"]`,
    );
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [flashId]);

  const citedIds = new Map(citations.map((c) => [c.id, c]));

  return (
    <aside className="flex flex-col rounded-2xl border border-line bg-surface shadow-sm">
      <div className="border-b border-line px-5 py-3.5">
        <h3 className="font-display flex items-center gap-2 text-base font-bold">
          🧾 Receipts
        </h3>
        <p className="text-[12.5px] text-muted">
          The exact passages the AI read — citations highlighted
        </p>
      </div>

      <div
        ref={containerRef}
        className="panel-scroll h-[428px] space-y-3 overflow-y-auto p-4 lg:h-[492px]"
      >
        {chunks.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="text-2xl">🔍</div>
            <p className="mt-2 text-sm font-semibold">
              Ask something to see the receipts
            </p>
            <p className="mt-1 max-w-[240px] text-[13px] text-muted">
              {libraryTitle
                ? `${totalChunks} passages of “${libraryTitle}” are indexed and ready.`
                : "Pick a library to begin."}
            </p>
          </div>
        ) : (
          chunks.map((chunk, i) => {
            const cit = citedIds.get(chunk.id);
            return (
              <div
                key={chunk.id}
                data-chunk-id={chunk.id}
                className={`rounded-xl border p-3.5 transition ${
                  cit
                    ? "border-accent/40 bg-surface"
                    : "border-line bg-background/60"
                } ${flashId === chunk.id ? "flash" : ""}`}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="truncate text-[12px] font-bold uppercase tracking-wide text-muted">
                    {chunk.section}
                  </span>
                  {cit ? (
                    <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] font-bold text-accent-deep">
                      CITED [{i + 1}]
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-background px-2 py-0.5 text-[10.5px] font-semibold text-muted">
                      read [{i + 1}]
                    </span>
                  )}
                </div>
                <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-foreground/90">
                  {highlightQuote(chunk.text, cit?.quote)}
                </p>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
