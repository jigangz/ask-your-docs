import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "llama-3.3-70b-versatile";

// Per-instance sliding-window rate limit — enough to stop demo abuse.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 10;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX_PER_WINDOW) return true;
  list.push(now);
  hits.set(ip, list);
  return false;
}

const SYSTEM_PROMPT = `You are a document Q&A assistant that NEVER invents information.

You will receive numbered SOURCES (chunks of the user's document) and a QUESTION.

Rules:
1. Answer ONLY with facts stated in the sources. Plain, friendly language. Be concise.
2. Every factual claim must cite its source chunk inline as [1], [2] etc., matching the source numbers you were given.
3. In "citations", list each source you used: its "id" (the chunk id string) and "quote" — a SHORT EXACT substring copied verbatim from that chunk that supports your answer.
4. If the sources do not contain the answer, set "refusal": true and say briefly in "answer" that the documents don't cover this — never guess, never use outside knowledge.
5. "confidence" is 0..1: how fully the sources answer the question (1 = directly stated, 0.5 = partial, ≤0.3 = not really covered).

Respond with ONLY a JSON object:
{"answer": "…[1]…", "citations": [{"id": "<chunk-id>", "quote": "<exact substring>"}], "confidence": 0.0, "refusal": false}`;

interface InChunk {
  id: string;
  text: string;
  section?: string;
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "missing_api_key" }, { status: 503 });
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  let body: { question?: unknown; chunks?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const question = body.question;
  const chunks = body.chunks as InChunk[] | undefined;
  if (
    typeof question !== "string" ||
    question.length < 2 ||
    question.length > 600 ||
    !Array.isArray(chunks) ||
    chunks.length === 0 ||
    chunks.length > 10
  ) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const sourcesBlock = chunks
    .map(
      (c, i) =>
        `SOURCE [${i + 1}] (id: ${c.id}${c.section ? `, section: ${c.section}` : ""}):\n${String(c.text).slice(0, 2000)}`,
    )
    .join("\n\n");

  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.2,
      max_tokens: 800,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `${sourcesBlock}\n\nQUESTION: ${question}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    return NextResponse.json(
      { error: "llm_error", detail: detail.slice(0, 300) },
      { status: 502 },
    );
  }

  const data = await res.json();
  const raw = data.choices?.[0]?.message?.content ?? "{}";

  try {
    const parsed = JSON.parse(raw);
    const citations = Array.isArray(parsed.citations)
      ? parsed.citations
          .filter(
            (c: { id?: unknown }) =>
              typeof c?.id === "string" &&
              chunks.some((ch) => ch.id === c.id),
          )
          .map((c: { id: string; quote?: unknown }) => ({
            id: c.id,
            quote: typeof c.quote === "string" ? c.quote.slice(0, 400) : "",
          }))
      : [];
    return NextResponse.json({
      answer: String(parsed.answer ?? "").slice(0, 4000),
      citations,
      confidence: Math.max(0, Math.min(1, Number(parsed.confidence) || 0)),
      refusal: Boolean(parsed.refusal),
    });
  } catch {
    return NextResponse.json({ error: "parse_error" }, { status: 502 });
  }
}
