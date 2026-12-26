import { useMemo, useState } from "react";
import { Check, Copy, Download, Mail, Printer } from "lucide-react";
import type { QuestionSet } from "../types.ts";
import {
  buildDigestMarkdown,
  buildDigestPlainText,
  filterQuestionsForDigest,
  getSetMetrics,
  type DigestOptions,
} from "../utils/digest.ts";

interface EmailDigestViewProps {
  activeSet: QuestionSet;
  savedEmail: string;
  onChangeEmail: (email: string) => void;
}

export function EmailDigestView({
  activeSet,
  savedEmail,
  onChangeEmail,
}: EmailDigestViewProps) {
  const [scope, setScope] = useState<DigestOptions["scope"]>("all");
  const [includeHints, setIncludeHints] = useState(true);
  const [includeAnswers, setIncludeAnswers] = useState(true);
  const [includeStats, setIncludeStats] = useState(true);
  const [copiedMode, setCopiedMode] = useState<"text" | "md" | null>(null);

  const options: DigestOptions = useMemo(
    () => ({
      scope,
      includeHints,
      includeAnswers,
      includeStats,
      recipientEmail: savedEmail,
    }),
    [scope, includeHints, includeAnswers, includeStats, savedEmail]
  );

  const metrics = useMemo(() => getSetMetrics(activeSet), [activeSet]);
  const filteredQuestions = useMemo(
    () => filterQuestionsForDigest(activeSet, scope),
    [activeSet, scope]
  );
  const markdownDigest = useMemo(
    () => buildDigestMarkdown(activeSet, options),
    [activeSet, options]
  );
  const plainTextDigest = useMemo(
    () => buildDigestPlainText(activeSet, options),
    [activeSet, options]
  );

  const copyDigest = async (mode: "text" | "md") => {
    const content = mode === "md" ? markdownDigest : plainTextDigest;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMode(mode);
      window.setTimeout(() => setCopiedMode(null), 2000);
    } catch {
      setCopiedMode(null);
    }
  };

  const handleDownloadMarkdown = () => {
    const slug = activeSet.topic
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const blob = new Blob([markdownDigest], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `prepdesk-${slug || "digest"}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
            Email Digest
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Build a formatted study recap for <span className="text-slate-200 font-medium">{activeSet.topic}</span>. Direct email delivery is planned for Phase 2 — export or copy locally below.
          </p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[320px_1fr] items-start">
        {/* Digest Builder Controls */}
        <section className="no-print space-y-5 rounded-xl border border-slate-800/90 bg-[#0B1120] p-5">
          <div>
            <label
              htmlFor="digest-email"
              className="mb-2 block text-xs font-medium text-slate-300"
            >
              Recipient Email (for Phase 2 &amp; Header)
            </label>
            <input
              id="digest-email"
              type="email"
              value={savedEmail}
              onChange={(e) => onChangeEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-slate-800 bg-[#060A13] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <span className="mb-2 block text-xs font-medium text-slate-300">
              Questions to Include
            </span>
            <div className="flex flex-col gap-1.5">
              {[
                {
                  id: "all" as const,
                  label: "Full Study Set",
                  count: activeSet.questions.length,
                },
                {
                  id: "review" as const,
                  label: "Needs Review Only",
                  count: metrics.review,
                },
                {
                  id: "bookmarked" as const,
                  label: "Bookmarked Only",
                  count: metrics.bookmarked,
                },
              ].map((opt) => {
                const active = scope === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setScope(opt.id)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? "border-blue-500/60 bg-blue-500/12 text-blue-200"
                        : "border-slate-800 bg-[#060A13]/60 text-slate-300 hover:border-slate-700 hover:text-white"
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className="font-mono tabular-nums text-slate-400">
                      {opt.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-800/70">
            <span className="block text-xs font-medium text-slate-300">
              Content Sections
            </span>
            <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeStats}
                onChange={(e) => setIncludeStats(e.target.checked)}
                className="h-4 w-4 rounded border-slate-700 bg-[#060A13] accent-blue-500"
              />
              Include session progress snapshot
            </label>
            <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeHints}
                onChange={(e) => setIncludeHints(e.target.checked)}
                className="h-4 w-4 rounded border-slate-700 bg-[#060A13] accent-blue-500"
              />
              Include short hints
            </label>
            <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeAnswers}
                onChange={(e) => setIncludeAnswers(e.target.checked)}
                className="h-4 w-4 rounded border-slate-700 bg-[#060A13] accent-blue-500"
              />
              Include model answers &amp; key points
            </label>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-800/70">
            <button
              type="button"
              onClick={() => copyDigest("text")}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
            >
              {copiedMode === "text" ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Copied Plain Text</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Plain Text</span>
                </>
              )}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => copyDigest("md")}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#060A13] px-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white"
              >
                {copiedMode === "md" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Markdown</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadMarkdown}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#060A13] px-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download .md</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-800 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </section>

        {/* Live Formatted Email Preview */}
        <article className="print-card overflow-hidden rounded-xl border border-slate-800/90 bg-[#0B1120]">
          {/* Email Metadata Header */}
          <div className="border-b border-slate-800/80 bg-[#080D18] px-6 py-4 space-y-1.5 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-blue-400" />
              <span className="font-medium text-slate-200">Digest Preview</span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span>Local Phase 1 Draft</span>
            </div>
            <p>
              <span className="text-slate-500">To:</span>{" "}
              <span className="text-slate-200">
                {savedEmail.trim() || "No recipient added yet"}
              </span>
            </p>
            <p>
              <span className="text-slate-500">Subject:</span>{" "}
              <span className="text-slate-200 font-medium">
                PrepDesk Recap — {activeSet.topic} ({activeSet.seniority})
              </span>
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-100">
                {activeSet.topic}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {activeSet.seniority} · {activeSet.style} · {filteredQuestions.length}{" "}
                {filteredQuestions.length === 1 ? "question" : "questions"} included
              </p>
            </div>

            {includeStats && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-y border-slate-800/80 py-4">
                <div>
                  <div className="text-xs text-slate-400">Progress</div>
                  <div className="mt-1 font-mono text-lg font-semibold text-slate-100 tabular-nums">
                    {metrics.progressPct}%
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Mastered</div>
                  <div className="mt-1 font-mono text-lg font-semibold text-emerald-400 tabular-nums">
                    {metrics.mastered}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Needs Review</div>
                  <div className="mt-1 font-mono text-lg font-semibold text-amber-400 tabular-nums">
                    {metrics.review}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Est. Time</div>
                  <div className="mt-1 font-mono text-lg font-semibold text-slate-100 tabular-nums">
                    {metrics.totalMinutes} min
                  </div>
                </div>
              </div>
            )}

            {filteredQuestions.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No questions match this scope yet. Switch to Full Study Set or mark questions in Study Studio.
              </p>
            ) : (
              <div className="divide-y divide-slate-800/70">
                {filteredQuestions.map((q) => (
                  <div key={q.id} className="py-5 first:pt-0 last:pb-0 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono font-semibold text-blue-400 tabular-nums">
                        {String(q.number).padStart(2, "0")}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span>{q.category}</span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span>{q.difficulty}</span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">
                        {q.estimatedMinutes} min
                      </span>
                    </div>

                    <h3 className="font-display text-base font-semibold leading-snug text-slate-100 max-w-[75ch]">
                      {q.question}
                    </h3>

                    {includeHints && q.hint && (
                      <p className="text-xs leading-relaxed text-amber-200/90 max-w-[75ch]">
                        <strong className="text-amber-400">Hint:</strong> {q.hint}
                      </p>
                    )}

                    {includeAnswers && (
                      <div className="space-y-2 text-sm leading-relaxed text-slate-300 max-w-[75ch]">
                        <p>{q.answerSummary}</p>
                        {q.keyPoints.length > 0 && (
                          <ul className="list-disc pl-5 space-y-1 text-xs text-slate-400">
                            {q.keyPoints.map((pt, idx) => (
                              <li key={idx}>{pt}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
