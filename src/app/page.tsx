import Workspace from "@/components/Workspace";

const GITHUB_URL = "https://github.com/jigangz/ask-your-docs";

export default function Home() {
  return (
    <main className="flex-1">
      {/* Nav */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5">
        <div className="flex items-center gap-2.5">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M6 2h12v19l-2-1.4L14 21l-2-1.4L10 21l-2-1.4L6 21V2z"
              fill="var(--accent)"
            />
            <path d="M9 7h6M9 10.5h6M9 14h4" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <span className="font-display text-lg font-bold tracking-tight">
            Ask Your Docs
          </span>
        </div>
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-semibold text-foreground transition hover:border-accent hover:text-accent-deep"
        >
          GitHub ↗
        </a>
      </header>

      {/* Hero */}
      <section className="mx-auto w-full max-w-6xl px-4">
        <div className="relative overflow-hidden rounded-3xl bg-ink px-6 py-16 text-paper sm:px-12 sm:py-20">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-20 blur-3xl"
            style={{ background: "var(--accent)" }}
          />
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-emerald-300/90">
            Live demo · RAG document assistant
          </p>
          <h1 className="font-display max-w-3xl text-5xl font-black leading-[1.05] tracking-tight sm:text-7xl">
            Answers, with{" "}
            <span className="relative inline-block -rotate-2 rounded-xl bg-accent px-3 py-0.5 text-white shadow-lg">
              receipts
            </span>
            .
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-paper/80">
            Drop in a handbook, manual, or contract — get answers that quote
            their exact source. And when the answer isn&apos;t in your documents,
            it says so instead of making something up.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#demo"
              className="rounded-full bg-accent px-6 py-3 text-base font-bold text-white shadow-lg transition hover:bg-accent-deep"
            >
              Try it now — no signup
            </a>
            <a
              href="#how"
              className="rounded-full border border-paper/25 px-6 py-3 text-base font-semibold text-paper/90 transition hover:border-paper/60"
            >
              How it works
            </a>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-8 gap-y-2 text-sm font-medium text-paper/70">
            <span>✓ Citation on every answer</span>
            <span>✋ Refuses to guess</span>
            <span>🔒 Uploads stay in your browser session</span>
          </div>
        </div>
      </section>

      {/* Demo workspace */}
      <section id="demo" className="mx-auto mt-14 w-full max-w-6xl scroll-mt-8 px-4">
        <div className="mb-6">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Pick a document, ask anything
          </h2>
          <p className="mt-2 max-w-2xl text-muted">
            Three sample libraries are preloaded — or upload your own PDF. Click
            any citation to see the exact passage it came from.
          </p>
        </div>
        <Workspace />
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto mt-20 w-full max-w-6xl scroll-mt-8 px-4">
        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          How it works
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            {
              n: "01",
              t: "Parse & index",
              d: "Your document is split into section-aware passages and embedded. Uploads are parsed in your browser — nothing is stored server-side.",
            },
            {
              n: "02",
              t: "Hybrid search",
              d: "Every question runs semantic vector search and keyword BM25 in parallel, fused with Reciprocal Rank Fusion — so it finds meaning and exact terms.",
            },
            {
              n: "03",
              t: "Grounded answer",
              d: "The model may only use retrieved passages. Each claim carries a citation with an exact quote, a confidence score — or an honest refusal.",
            },
          ].map((s) => (
            <div
              key={s.n}
              className="rounded-2xl border border-line bg-surface p-6 shadow-sm"
            >
              <div className="font-display text-sm font-bold text-accent">
                {s.n}
              </div>
              <h3 className="font-display mt-2 text-xl font-bold">{s.t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">
                {s.d}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold text-muted">
          {[
            "Next.js 16",
            "Transformers.js embeddings",
            "Hybrid retrieval · BM25 + vectors + RRF",
            "Llama 3.3 70B via Groq",
            "Zero database",
          ].map((chip) => (
            <span
              key={chip}
              className="rounded-full border border-line bg-surface px-3 py-1"
            >
              {chip}
            </span>
          ))}
        </div>
      </section>

      {/* For teams */}
      <section className="mx-auto mt-20 w-full max-w-6xl px-4 pb-20">
        <div className="rounded-3xl border border-line bg-surface p-8 shadow-sm sm:p-12">
          <div className="max-w-3xl">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Built for teams drowning in documents
            </h2>
            <p className="mt-3 text-lg text-muted">
              HR handbooks, support manuals, contracts, SOPs — your team asks,
              the assistant answers with the source attached. Fewer repeated
              questions, zero made-up answers.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="https://github.com/jigangz"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-ink px-6 py-3 text-base font-bold text-paper transition hover:bg-ink-soft"
              >
                Want this on your docs? Let&apos;s talk →
              </a>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-line px-6 py-3 text-base font-semibold text-foreground transition hover:border-accent hover:text-accent-deep"
              >
                Read the code
              </a>
            </div>
          </div>
        </div>
        <footer className="mt-10 flex flex-col items-center gap-1 text-sm text-muted">
          <p>
            Built by{" "}
            <a
              href="https://github.com/jigangz"
              className="font-semibold text-foreground underline-offset-4 hover:underline"
            >
              Jigang (Harry) Zhou
            </a>{" "}
            · Vancouver, BC
          </p>
          <p>Full-stack & AI engineer — FastAPI · Next.js · RAG · agents</p>
        </footer>
      </section>
    </main>
  );
}
