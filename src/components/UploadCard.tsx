"use client";

import { useRef, useState } from "react";
import { chunkText } from "@/lib/chunking";
import type { EmbeddedChunk } from "@/lib/types";

interface Props {
  onReady: (name: string, chunks: EmbeddedChunk[]) => void;
}

type Status =
  | { phase: "idle" }
  | { phase: "parsing" }
  | { phase: "embedding"; done: number; total: number }
  | { phase: "error"; message: string };

const MAX_CHUNKS = 200;

async function parsePdf(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() })
    .promise;
  let text = "";
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    text +=
      tc.items
        .map((it) =>
          typeof (it as { str?: unknown }).str === "string"
            ? (it as { str: string }).str
            : "",
        )
        .join(" ") + "\n\n";
  }
  return text;
}

export default function UploadCard({ onReady }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>({ phase: "idle" });

  async function handleFile(file: File) {
    try {
      setStatus({ phase: "parsing" });
      const isPdf =
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf");
      const raw = isPdf ? await parsePdf(file) : await file.text();

      if (raw.trim().length < 200) {
        setStatus({
          phase: "error",
          message: "Couldn't extract enough text (scanned PDF?)",
        });
        return;
      }

      let chunks = chunkText(raw, "custom");
      if (chunks.length > MAX_CHUNKS) chunks = chunks.slice(0, MAX_CHUNKS);
      if (chunks.length === 0) {
        setStatus({ phase: "error", message: "No usable sections found" });
        return;
      }

      // Embed in batches — uploaded text goes to the embed API and straight
      // back; nothing is stored server-side.
      const embedded: EmbeddedChunk[] = [];
      const BATCH = 50;
      for (let i = 0; i < chunks.length; i += BATCH) {
        setStatus({
          phase: "embedding",
          done: i,
          total: chunks.length,
        });
        const batch = chunks.slice(i, i + BATCH);
        const res = await fetch("/api/embed", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ texts: batch.map((c) => c.text) }),
        });
        if (!res.ok) throw new Error("embed failed");
        const { vectors } = await res.json();
        batch.forEach((c, j) =>
          embedded.push({ ...c, embedding: vectors[j] }),
        );
      }

      setStatus({ phase: "idle" });
      onReady(file.name, embedded);
    } catch {
      setStatus({
        phase: "error",
        message: "Upload failed — try a smaller file",
      });
    }
  }

  const label =
    status.phase === "parsing"
      ? "Parsing in your browser…"
      : status.phase === "embedding"
        ? `Indexing ${status.done}/${status.total} sections…`
        : status.phase === "error"
          ? status.message
          : "PDF, Markdown, or TXT · parsed in your browser, never stored";

  return (
    <button
      onClick={() => inputRef.current?.click()}
      disabled={status.phase === "parsing" || status.phase === "embedding"}
      className={`rounded-2xl border-2 border-dashed p-4 text-left transition ${
        status.phase === "error"
          ? "border-warn-border bg-warn-bg"
          : "border-line bg-background hover:border-accent/60"
      } disabled:opacity-70`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.md,.txt"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />
      <div className="text-2xl">
        {status.phase === "parsing" || status.phase === "embedding"
          ? "⏳"
          : "⬆️"}
      </div>
      <div className="font-display mt-1.5 font-bold leading-tight">
        Upload your own
      </div>
      <div
        className={`mt-1 text-[13px] leading-snug ${
          status.phase === "error" ? "text-warn-text" : "text-muted"
        }`}
      >
        {label}
      </div>
    </button>
  );
}
