"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ChatMessage,
  Chunk,
  Citation,
  EmbeddedChunk,
  LibraryMeta,
} from "@/lib/types";
import { hybridRetrieve } from "@/lib/retrieval";
import AnswerBubble from "./AnswerBubble";
import SourcesPanel from "./SourcesPanel";
import UploadCard from "./UploadCard";

interface CustomLib {
  meta: LibraryMeta;
  chunks: EmbeddedChunk[];
}

export default function Workspace() {
  const [libraries, setLibraries] = useState<LibraryMeta[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [chunks, setChunks] = useState<EmbeddedChunk[]>([]);
  const [customLib, setCustomLib] = useState<CustomLib | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingLib, setLoadingLib] = useState(false);

  // Receipts panel context (follows the latest answer or a clicked citation)
  const [panelChunks, setPanelChunks] = useState<Chunk[]>([]);
  const [panelCitations, setPanelCitations] = useState<Citation[]>([]);
  const [flashId, setFlashId] = useState<string | null>(null);

  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/samples/manifest.json")
      .then((r) => r.json())
      .then((m: LibraryMeta[]) => {
        setLibraries(m);
        if (m.length) selectLibrary(m[0].id, m);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    chatRef.current?.scrollTo({
      top: chatRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, busy]);

  const selectLibrary = useCallback(
    async (id: string, libs?: LibraryMeta[]) => {
      setActiveId(id);
      setMessages([]);
      setPanelChunks([]);
      setPanelCitations([]);
      setFlashId(null);
      if (id === "custom") {
        setChunks(customLib?.chunks ?? []);
        return;
      }
      setLoadingLib(true);
      try {
        const res = await fetch(`/samples/${id}.json`);
        const data = await res.json();
        setChunks(data.chunks as EmbeddedChunk[]);
      } finally {
        setLoadingLib(false);
      }
      void libs;
    },
    [customLib],
  );

  const handleUploadReady = useCallback(
    (name: string, uploaded: EmbeddedChunk[]) => {
      const meta: LibraryMeta = {
        id: "custom",
        title: name.length > 28 ? name.slice(0, 25) + "…" : name,
        emoji: "📄",
        description: `${uploaded.length} sections indexed from your file`,
        suggestedQuestions: [],
      };
      setCustomLib({ meta, chunks: uploaded });
      setActiveId("custom");
      setChunks(uploaded);
      setMessages([]);
      setPanelChunks([]);
      setPanelCitations([]);
    },
    [],
  );

  const ask = useCallback(
    async (question: string) => {
      const q = question.trim();
      if (!q || busy || chunks.length === 0) return;
      setInput("");
      setBusy(true);
      setMessages((m) => [...m, { role: "user", content: q }]);
      const t0 = performance.now();

      try {
        // 1. Embed the question
        const embedRes = await fetch("/api/embed", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ texts: [q] }),
        });
        if (!embedRes.ok) throw new Error("embed_failed");
        const { vectors } = await embedRes.json();

        // 2. Hybrid retrieval (client-side: cosine + BM25 + RRF)
        const { top } = hybridRetrieve(vectors[0], q, chunks, 6);

        // 3. Grounded answer
        const ansRes = await fetch("/api/answer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: q,
            chunks: top.map(({ id, text, section }) => ({ id, text, section })),
          }),
        });

        if (!ansRes.ok) {
          const err = await ansRes.json().catch(() => ({}));
          const msg =
            ansRes.status === 503 && err.error === "missing_api_key"
              ? "The demo backend is missing its GROQ_API_KEY — add one to .env.local (see README) and restart."
              : ansRes.status === 429
                ? "Rate limit reached — give it a minute and try again."
                : "The answer service hit an error. Try again in a moment.";
          setMessages((m) => [
            ...m,
            { role: "assistant", content: "", error: msg },
          ]);
          return;
        }

        const payload = await ansRes.json();
        const latency = Math.round(performance.now() - t0);
        const retrieved = top.map(({ id, source, section, text }) => ({
          id,
          source,
          section,
          text,
        }));
        setMessages((m) => [
          ...m,
          {
            role: "assistant",
            content: payload.answer,
            payload,
            retrieved,
          },
        ]);
        setPanelChunks(retrieved);
        setPanelCitations(payload.citations ?? []);
        setFlashId(null);
        void latency;
      } catch {
        setMessages((m) => [
          ...m,
          {
            role: "assistant",
            content: "",
            error:
              "Something went wrong reaching the demo backend. Refresh and try again.",
          },
        ]);
      } finally {
        setBusy(false);
      }
    },
    [busy, chunks],
  );

  const showReceipts = useCallback((msg: ChatMessage, chunkId?: string) => {
    if (msg.retrieved) setPanelChunks(msg.retrieved);
    if (msg.payload) setPanelCitations(msg.payload.citations);
    if (chunkId) {
      setFlashId(null);
      requestAnimationFrame(() => setFlashId(chunkId));
    }
  }, []);

  const activeMeta =
    activeId === "custom"
      ? customLib?.meta
      : libraries.find((l) => l.id === activeId);

  const allCards: LibraryMeta[] = [
    ...libraries,
    ...(customLib ? [customLib.meta] : []),
  ];

  return (
    <div>
      {/* Library picker */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {allCards.map((lib) => (
          <button
            key={lib.id}
            onClick={() => selectLibrary(lib.id)}
            className={`rounded-2xl border p-4 text-left transition ${
              activeId === lib.id
                ? "border-accent bg-accent-soft shadow-sm"
                : "border-line bg-surface hover:border-accent/50"
            }`}
          >
            <div className="text-2xl">{lib.emoji}</div>
            <div className="font-display mt-1.5 font-bold leading-tight">
              {lib.title}
            </div>
            <div className="mt-1 text-[13px] leading-snug text-muted">
              {lib.description}
            </div>
          </button>
        ))}
        {!customLib && <UploadCard onReady={handleUploadReady} />}
      </div>

      {/* Chat + receipts */}
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_400px]">
        {/* Chat panel */}
        <div className="flex flex-col rounded-2xl border border-line bg-surface shadow-sm">
          <div
            ref={chatRef}
            className="panel-scroll h-[480px] overflow-y-auto p-5"
          >
            {messages.length === 0 && !busy && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="text-3xl">{activeMeta?.emoji ?? "🗂️"}</div>
                <p className="font-display mt-3 text-lg font-bold">
                  {loadingLib
                    ? "Loading library…"
                    : `Ask the ${activeMeta?.title ?? "library"}`}
                </p>
                <p className="mt-1 max-w-sm text-sm text-muted">
                  {chunks.length} passages indexed · hybrid search · answers
                  cite their source
                </p>
                {activeMeta && activeMeta.suggestedQuestions.length > 0 && (
                  <div className="mt-5 flex max-w-md flex-wrap justify-center gap-2">
                    {activeMeta.suggestedQuestions.map((q) => (
                      <button
                        key={q}
                        onClick={() => ask(q)}
                        className="rounded-full border border-line bg-background px-3.5 py-1.5 text-[13px] font-medium text-foreground transition hover:border-accent hover:text-accent-deep"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {messages.map((msg, i) =>
              msg.role === "user" ? (
                <div key={i} className="fade-up mb-4 flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-[15px] text-paper">
                    {msg.content}
                  </div>
                </div>
              ) : (
                <AnswerBubble
                  key={i}
                  msg={msg}
                  onCite={(chunkId) => showReceipts(msg, chunkId)}
                />
              ),
            )}

            {busy && (
              <div className="fade-up mb-4 flex items-center gap-2 text-sm text-muted">
                <span className="font-medium">Reading sources</span>
                <span className="dot">●</span>
                <span className="dot">●</span>
                <span className="dot">●</span>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="flex items-center gap-2 border-t border-line p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                chunks.length
                  ? "Ask anything about this document…"
                  : "Pick a library first…"
              }
              disabled={busy || chunks.length === 0}
              className="min-w-0 flex-1 rounded-xl border border-line bg-background px-4 py-2.5 text-[15px] outline-none transition focus:border-accent disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={busy || !input.trim() || chunks.length === 0}
              className="rounded-xl bg-accent px-5 py-2.5 text-[15px] font-bold text-white transition hover:bg-accent-deep disabled:opacity-40"
            >
              Ask
            </button>
          </form>
        </div>

        {/* Receipts panel */}
        <SourcesPanel
          chunks={panelChunks}
          citations={panelCitations}
          flashId={flashId}
          libraryTitle={activeMeta?.title ?? ""}
          totalChunks={chunks.length}
        />
      </div>
    </div>
  );
}
