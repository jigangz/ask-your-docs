import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

// Lazy singleton — the model loads once per warm serverless instance.
type FeatureExtractor = (
  text: string,
  opts: { pooling: "mean"; normalize: boolean },
) => Promise<{ data: Float32Array }>;

let extractorPromise: Promise<FeatureExtractor> | null = null;

async function getExtractor(): Promise<FeatureExtractor> {
  if (!extractorPromise) {
    extractorPromise = (async () => {
      const { pipeline, env } = await import("@xenova/transformers");
      if (process.env.VERCEL) env.cacheDir = "/tmp/transformers-cache";
      return (await pipeline(
        "feature-extraction",
        "Xenova/all-MiniLM-L6-v2",
      )) as unknown as FeatureExtractor;
    })();
  }
  return extractorPromise;
}

export async function POST(req: NextRequest) {
  let body: { texts?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const texts = body.texts;
  if (!Array.isArray(texts) || texts.length === 0 || texts.length > 200) {
    return NextResponse.json(
      { error: "texts must be a non-empty array of at most 200 strings" },
      { status: 400 },
    );
  }
  if (texts.some((t) => typeof t !== "string" || t.length > 4000)) {
    return NextResponse.json(
      { error: "each text must be a string of at most 4000 chars" },
      { status: 400 },
    );
  }

  const extractor = await getExtractor();
  const vectors: number[][] = [];
  for (const text of texts as string[]) {
    const out = await extractor(text, { pooling: "mean", normalize: true });
    vectors.push(Array.from(out.data));
  }
  return NextResponse.json({ vectors });
}
