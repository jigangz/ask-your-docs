/**
 * Precompute chunks + embeddings for the bundled sample libraries.
 * Run once locally: `npm run build:samples`. Output is committed so the
 * deployed app never has to re-embed the samples.
 */
import { pipeline } from "@xenova/transformers";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const LIBRARIES = [
  {
    id: "employee-handbook",
    title: "Employee Handbook",
    emoji: "🏢",
    description: "Northstar Labs — PTO, remote policy, benefits, expenses",
    file: "content/samples/employee-handbook.md",
    suggestedQuestions: [
      "How many vacation days do I get in my first year?",
      "Can I work fully remote from outside BC?",
      "What's the home-office budget for new hires?",
      "What is Northstar's stock ticker symbol?",
    ],
  },
  {
    id: "product-manual",
    title: "Product Manual",
    emoji: "☕",
    description: "BrewMaster Pro X2 espresso machine — setup, cleaning, warranty",
    file: "content/samples/product-manual.md",
    suggestedQuestions: [
      "How often should I descale the machine?",
      "Why does my espresso taste bitter?",
      "What does the warranty not cover?",
      "Can it brew cold brew coffee?",
    ],
  },
  {
    id: "lease-agreement",
    title: "Lease Agreement",
    emoji: "🏠",
    description: "Vancouver residential tenancy — rent, deposits, pets, notice",
    file: "content/samples/lease-agreement.md",
    suggestedQuestions: [
      "Can I have a dog in the unit?",
      "How much notice do I need to give before moving out?",
      "Who pays for electricity and internet?",
      "What's the building manager's name?",
    ],
  },
];

/** Split markdown into section-aware chunks of ~250-900 chars. */
function chunkMarkdown(md, sourceId) {
  const lines = md.split("\n");
  const sections = [];
  let current = { heading: "Introduction", body: [] };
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

  const chunks = [];
  let n = 0;
  for (const sec of sections) {
    const text = sec.body.join("\n").trim();
    if (!text) continue;
    const paras = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    let buf = "";
    const flush = () => {
      if (buf.trim().length < 40) return;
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

console.log("Loading embedding model (Xenova/all-MiniLM-L6-v2)…");
const embed = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");

const outDir = join(root, "public", "samples");
mkdirSync(outDir, { recursive: true });

const manifest = [];
for (const lib of LIBRARIES) {
  const md = readFileSync(join(root, lib.file), "utf-8");
  const chunks = chunkMarkdown(md, lib.id);
  console.log(`${lib.id}: ${chunks.length} chunks — embedding…`);
  const embedded = [];
  for (const c of chunks) {
    const out = await embed(c.text, { pooling: "mean", normalize: true });
    embedded.push({ ...c, embedding: Array.from(out.data, (x) => +x.toFixed(6)) });
  }
  writeFileSync(join(outDir, `${lib.id}.json`), JSON.stringify({ chunks: embedded }));
  manifest.push({
    id: lib.id,
    title: lib.title,
    emoji: lib.emoji,
    description: lib.description,
    suggestedQuestions: lib.suggestedQuestions,
  });
}
writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log(`Done. Wrote ${manifest.length} libraries to public/samples/`);
