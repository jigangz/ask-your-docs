import type { Chunk } from "./types";

/**
 * Split markdown / plain text into section-aware chunks of ~250-900 chars.
 * Mirrors scripts/build-samples.mjs so uploaded docs chunk the same way
 * as the bundled samples.
 */
export function chunkText(raw: string, sourceId: string): Chunk[] {
  const lines = raw.split("\n");
  const sections: { heading: string; body: string[] }[] = [];
  let current = { heading: "Document", body: [] as string[] };

  for (const line of lines) {
    const h = line.match(/^#{1,3}\s+(.*)/);
    if (h) {
      if (current.body.join("").trim()) sections.push(current);
      current = { heading: h[1].trim(), body: [] };
    } else {
      current.body.push(line);
    }
  }
  if (current.body.join("").trim()) sections.push(current);

  const chunks: Chunk[] = [];
  let n = 0;
  for (const sec of sections) {
    const text = sec.body.join("\n").trim();
    if (!text) continue;
    const paras = text
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    let buf = "";
    const flush = () => {
      if (buf.trim().length < 40) {
        buf = "";
        return;
      }
      chunks.push({
        id: `${sourceId}-${n++}`,
        source: sourceId,
        section: sec.heading,
        text: buf.trim(),
      });
      buf = "";
    };
    for (const p of paras) {
      if ((buf + "\n\n" + p).length > 900) flush();
      buf = buf ? buf + "\n\n" + p : p;
    }
    flush();
  }
  return chunks;
}
