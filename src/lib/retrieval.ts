import type { EmbeddedChunk } from "./types";

/** Dot product — embeddings are L2-normalized, so this is cosine similarity. */
export function cosine(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

/** Tiny BM25 over the active library — keyword leg of the hybrid retriever. */
export class BM25 {
  private docs: string[][] = [];
  private df = new Map<string, number>();
  private avgdl = 0;
  private k1 = 1.5;
  private b = 0.75;

  constructor(texts: string[]) {
    this.docs = texts.map(tokenize);
    this.avgdl =
      this.docs.reduce((s, d) => s + d.length, 0) / Math.max(this.docs.length, 1);
    for (const doc of this.docs) {
      for (const term of new Set(doc)) {
        this.df.set(term, (this.df.get(term) ?? 0) + 1);
      }
    }
  }

  score(query: string, docIndex: number): number {
    const qTerms = tokenize(query);
    const doc = this.docs[docIndex];
    if (!doc?.length) return 0;
    const tf = new Map<string, number>();
    for (const t of doc) tf.set(t, (tf.get(t) ?? 0) + 1);
    const N = this.docs.length;
    let score = 0;
    for (const q of new Set(qTerms)) {
      const df = this.df.get(q);
      if (!df) continue;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      const f = tf.get(q) ?? 0;
      score +=
        (idf * f * (this.k1 + 1)) /
        (f + this.k1 * (1 - this.b + (this.b * doc.length) / this.avgdl));
    }
    return score;
  }
}

/**
 * Hybrid retrieval: dense cosine + BM25, fused with Reciprocal Rank Fusion.
 * Returns top-k chunks plus the best dense similarity (low → likely off-topic).
 */
export function hybridRetrieve(
  queryEmbedding: number[],
  query: string,
  chunks: EmbeddedChunk[],
  k = 6,
): { top: EmbeddedChunk[]; bestDense: number } {
  const bm25 = new BM25(chunks.map((c) => c.text));

  const dense = chunks
    .map((c, i) => ({ i, s: cosine(queryEmbedding, c.embedding) }))
    .sort((a, b) => b.s - a.s);
  const sparse = chunks
    .map((c, i) => ({ i, s: bm25.score(query, i) }))
    .sort((a, b) => b.s - a.s);

  const RRF_K = 60;
  const fused = new Map<number, number>();
  dense.forEach((d, rank) => {
    fused.set(d.i, (fused.get(d.i) ?? 0) + 1 / (RRF_K + rank + 1));
  });
  sparse.forEach((d, rank) => {
    fused.set(d.i, (fused.get(d.i) ?? 0) + 1 / (RRF_K + rank + 1));
  });

  const top = [...fused.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, k)
    .map(([i]) => chunks[i]);

  return { top, bestDense: dense[0]?.s ?? 0 };
}
