import { useState } from "react";
import {
  AlertCircle,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Lightbulb,
  Loader2,
  MessageSquareText,
  Send,
} from "lucide-react";
import type {
  CoachFeedback,
  DifficultyLevel,
  InterviewQuestion,
  QuestionStatus,
  SeniorityLevel,
} from "../types.ts";

interface QuestionCardProps {
  question: InterviewQuestion;
  topic: string;
  seniority: SeniorityLevel;
  onSetStatus: (questionId: string, status: QuestionStatus) => void;
  onToggleBookmark: (questionId: string) => void;
  onUpdateDraft: (questionId: string, draft: string) => void;
  onSaveCoachFeedback: (questionId: string, feedback: CoachFeedback) => void;
  defaultShowAnswer?: boolean;
  defaultShowHint?: boolean;
  defaultShowCoach?: boolean;
  expandedMode?: boolean;
}

function getDifficultyColor(difficulty: DifficultyLevel): string {
  switch (difficulty) {
    case "Easy":
      return "text-emerald-400";
    case "Medium":
      return "text-amber-400";
    case "Hard":
      return "text-rose-400";
    default:
      return "text-slate-300";
  }
}

function getVerdictStyle(verdict: CoachFeedback["verdict"]): string {
  switch (verdict) {
    case "Strong Hire":
      return "text-emerald-300";
    case "Leaning Hire":
      return "text-blue-300";
    case "Needs Depth":
      return "text-amber-300";
    case "Revise Approach":
      return "text-rose-300";
  }
}

export function QuestionCard({
  question,
  topic,
  seniority,
  onSetStatus,
  onToggleBookmark,
  onUpdateDraft,
  onSaveCoachFeedback,
  defaultShowAnswer = false,
  defaultShowHint = false,
  defaultShowCoach = false,
  expandedMode = false,
}: QuestionCardProps) {
  const [showAnswer, setShowAnswer] = useState(defaultShowAnswer);
  const [showHint, setShowHint] = useState(defaultShowHint);
  const [showCoach, setShowCoach] = useState(defaultShowCoach);
  const [copiedQuestion, setCopiedQuestion] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);

  const handleCopyQuestion = async () => {
    const text = `${String(question.number).padStart(2, "0")}. [${question.category} · ${question.difficulty} · ${question.estimatedMinutes} min]\n${question.question}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedQuestion(true);
      window.setTimeout(() => setCopiedQuestion(false), 1800);
    } catch {
      setCopiedQuestion(false);
    }
  };

  const handleCopyCode = async () => {
    if (!question.codeSnippet) return;
    try {
      await navigator.clipboard.writeText(question.codeSnippet);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  const handleEvaluateAnswer = async () => {
    const draft = (question.userDraft ?? "").trim();
    if (draft.length < 10) {
      setCoachError("Write at least a sentence or two before requesting coaching.");
      return;
    }

    setCoachError(null);
    setIsEvaluating(true);
    try {
      const response = await fetch("/api/coach-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          seniority,
          question: question.question,
          userAnswer: draft,
          modelSummary: question.answerSummary,
          rubricCriteria: question.rubricCriteria,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Unable to evaluate your answer right now.");
      }
      onSaveCoachFeedback(question.id, data as CoachFeedback);
    } catch (err) {
      setCoachError(
        err instanceof Error
          ? err.message
          : "Network error while contacting the coaching service."
      );
    } finally {
      setIsEvaluating(false);
    }
  };

  const isMastered = question.status === "mastered";
  const isReview = question.status === "review";

  return (
    <article
      className={`print-card rounded-xl border transition-colors ${
        isMastered
          ? "border-emerald-500/25 bg-[#0B1120]"
          : isReview
          ? "border-amber-500/25 bg-[#0B1120]"
          : "border-slate-800/90 bg-[#0B1120]"
      }`}
    >
      <div className={expandedMode ? "p-6 sm:p-8" : "p-5 sm:p-6"}>
        {/* Top Metadata Line (Zero-pill unboxed typography) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="font-mono font-semibold text-blue-400 tabular-nums">
              {String(question.number).padStart(2, "0")}
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="font-medium text-slate-300">
              {question.category}
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className={`font-medium ${getDifficultyColor(question.difficulty)}`}>
              {question.difficulty}
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="font-mono tabular-nums text-slate-400">
              {question.estimatedMinutes} min
            </span>
            {isMastered && (
              <>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mastered
                </span>
              </>
            )}
            {isReview && (
              <>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-amber-400">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Needs Review
                </span>
              </>
            )}
          </div>

          <div className="no-print flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyQuestion}
              title="Copy question"
              aria-label="Copy question"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-400 transition-colors hover:bg-slate-800/80 hover:text-slate-100 whitespace-nowrap"
            >
              {copiedQuestion ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="hidden sm:inline text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(question.id)}
              title={question.bookmarked ? "Remove bookmark" : "Bookmark question"}
              aria-label={question.bookmarked ? "Remove bookmark" : "Bookmark question"}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                question.bookmarked
                  ? "bg-blue-500/15 text-blue-300 hover:bg-blue-500/25"
                  : "text-slate-400 hover:bg-slate-800/80 hover:text-slate-100"
              }`}
            >
              <Bookmark
                className={`h-3.5 w-3.5 ${question.bookmarked ? "fill-blue-400 text-blue-400" : ""}`}
              />
              <span className="hidden sm:inline">
                {question.bookmarked ? "Saved" : "Bookmark"}
              </span>
            </button>
          </div>
        </div>

        {/* Question Text */}
        <h3
          className={`mt-4 font-display font-semibold leading-snug tracking-tight text-slate-100 ${
            expandedMode ? "text-xl sm:text-2xl max-w-[70ch]" : "text-base sm:text-[17px] max-w-[78ch]"
          }`}
        >
          {question.question}
        </h3>

        {/* Action Controls Row */}
        <div className="no-print mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-800/70">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAnswer((prev) => !prev)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                showAnswer
                  ? "bg-blue-600 text-white hover:bg-blue-500"
                  : "border border-slate-700/80 bg-[#0F172A] text-slate-200 hover:border-slate-600 hover:text-white"
              }`}
            >
              {showAnswer ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Hide Answer</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Show Answer</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowCoach((prev) => !prev)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                showCoach
                  ? "bg-blue-500/18 text-blue-200 border border-blue-500/40"
                  : "border border-slate-800 bg-transparent text-slate-300 hover:border-slate-700 hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              <span>Practice &amp; Coach</span>
            </button>

            <button
              type="button"
              onClick={() => setShowHint((prev) => !prev)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                showHint
                  ? "bg-amber-500/15 text-amber-200 border border-amber-500/35"
                  : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span>Hint</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onSetStatus(question.id, isReview ? "unreviewed" : "review")
              }
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                isReview
                  ? "bg-amber-500/15 text-amber-300 border border-amber-500/40"
                  : "border border-slate-800 text-slate-400 hover:border-slate-700 hover:text-amber-300"
              }`}
            >
              <AlertCircle className="h-3.5 w-3.5" />
              <span>Needs Review</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onSetStatus(question.id, isMastered ? "unreviewed" : "mastered")
              }
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                isMastered
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/40"
                  : "border border-slate-800 text-slate-400 hover:border-slate-700 hover:text-emerald-300"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Mastered</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hint Section */}
      {showHint && question.hint && (
        <div className="border-t border-slate-800/70 bg-amber-500/[0.04] px-5 py-4 sm:px-6">
          <div className="flex items-start gap-2.5 text-sm leading-relaxed text-amber-100/90">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <span className="font-medium text-amber-300">Hint: </span>
              {question.hint}
            </div>
          </div>
        </div>
      )}

      {/* Model Answer Section */}
      {(showAnswer || false) && (
        <div className="border-t border-slate-800/70 bg-[#080D18] px-5 py-5 sm:px-6 space-y-4">
          <div>
            <h4 className="text-xs font-semibold text-blue-400">
              Model Answer Summary
            </h4>
            <p className="mt-2 text-sm leading-relaxed text-slate-200 max-w-[75ch]">
              {question.answerSummary}
            </p>
          </div>

          {question.keyPoints.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-slate-300">
                Key Talking Points
              </h4>
              <ul className="mt-2 space-y-2 text-sm leading-relaxed text-slate-300 max-w-[75ch]">
                {question.keyPoints.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {question.codeSnippet && (
            <div className="overflow-hidden rounded-lg border border-slate-800/90 bg-[#050810] print-code">
              <div className="flex items-center justify-between border-b border-slate-800/70 px-3.5 py-2">
                <span className="font-mono text-[11px] text-slate-400">
                  Reference Pattern
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="no-print inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-slate-200"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy code</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-slate-200">
                <code>{question.codeSnippet}</code>
              </pre>
            </div>
          )}

          {question.followUps.length > 0 && (
            <div className="pt-2 border-t border-slate-800/60">
              <h4 className="text-xs font-semibold text-slate-400">
                Likely Follow-Up Probes
              </h4>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-300">
                {question.followUps.map((followUp, idx) => (
                  <li key={idx} className="leading-relaxed">
                    <span className="mr-2 font-mono text-xs text-slate-500 tabular-nums">
                      {idx + 1}.
                    </span>
                    {followUp}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Practice & Coach Section */}
      {showCoach && (
        <div className="no-print border-t border-slate-800/70 bg-[#070C17] px-5 py-5 sm:px-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-semibold text-slate-200">
                Practice &amp; Coach
              </h4>
              <p className="mt-0.5 text-xs text-slate-400">
                Draft how you would answer in a live {seniority.toLowerCase()} interview and get structured feedback.
              </p>
            </div>
            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
              {(question.userDraft ?? "").trim().length} chars
            </span>
          </div>

          <textarea
            value={question.userDraft ?? ""}
            onChange={(e) => onUpdateDraft(question.id, e.target.value)}
            rows={expandedMode ? 6 : 4}
            placeholder="Outline your approach, tradeoffs, edge cases, and complexity..."
            className="w-full rounded-lg border border-slate-800 bg-[#050912] px-3.5 py-3 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
          />

          {coachError && (
            <p className="text-xs text-rose-300" role="alert">
              {coachError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              {question.rubricCriteria.length > 0
                ? `Rubric checks: ${question.rubricCriteria.slice(0, 2).join(" · ")}`
                : "Evaluated against senior engineering clarity and tradeoffs"}
            </p>
            <button
              type="button"
              onClick={handleEvaluateAnswer}
              disabled={isEvaluating}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
            >
              {isEvaluating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Evaluating...</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>Evaluate Answer</span>
                </>
              )}
            </button>
          </div>

          {question.coachFeedback && (
            <div className="pt-4 border-t border-slate-800/70 space-y-4">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-xs font-medium text-slate-400">
                  Coach Verdict:
                </span>
                <span
                  className={`font-display text-sm font-semibold ${getVerdictStyle(
                    question.coachFeedback.verdict
                  )}`}
                >
                  {question.coachFeedback.verdict}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-slate-200 max-w-[75ch]">
                {question.coachFeedback.summary}
              </p>

              <div className="grid gap-5 sm:grid-cols-2">
                {question.coachFeedback.strengths.length > 0 && (
                  <div>
                    <h5 className="text-xs font-semibold text-emerald-400">
                      What Worked Well
                    </h5>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
                      {question.coachFeedback.strengths.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span aria-hidden="true" className="text-emerald-400">
                            +
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {question.coachFeedback.gaps.length > 0 && (
                  <div>
                    <h5 className="text-xs font-semibold text-amber-400">
                      Areas to Strengthen
                    </h5>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
                      {question.coachFeedback.gaps.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span aria-hidden="true" className="text-amber-400">
                            −
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {question.coachFeedback.improvedAnswer && (
                <div className="pt-3 border-t border-slate-800/60">
                  <h5 className="text-xs font-semibold text-blue-400">
                    Stronger Framing
                  </h5>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-200 max-w-[75ch]">
                    {question.coachFeedback.improvedAnswer}
                  </p>
                </div>
              )}

              {question.coachFeedback.followUpProbe && (
                <div className="text-xs text-slate-400">
                  <span className="font-semibold text-slate-300">
                    Next Follow-Up:{" "}
                  </span>
                  {question.coachFeedback.followUpProbe}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
