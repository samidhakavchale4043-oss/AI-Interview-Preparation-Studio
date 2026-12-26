import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Bookmark,
  Copy,
  FolderOpen,
  Search,
  Trash2,
} from "lucide-react";
import type { InterviewQuestion, QuestionSet } from "../types.ts";
import { formatRelativeDate, getSetMetrics } from "../utils/digest.ts";

interface SavedSetsViewProps {
  sets: QuestionSet[];
  activeSetId: string;
  onOpenSet: (setId: string) => void;
  onDuplicateSet: (setId: string) => void;
  onDeleteSet: (setId: string) => void;
  onToggleBookmark: (setId: string, questionId: string) => void;
  onStartNewSet: () => void;
}

export function SavedSetsView({
  sets,
  activeSetId,
  onOpenSet,
  onDuplicateSet,
  onDeleteSet,
  onToggleBookmark,
  onStartNewSet,
}: SavedSetsViewProps) {
  const [savedSearch, setSavedSearch] = useState("");
  const [expandedQuestionKey, setExpandedQuestionKey] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const bookmarkedEntries = useMemo(() => {
    const entries: Array<{
      setId: string;
      topic: string;
      seniority: string;
      question: InterviewQuestion;
    }> = [];

    for (const set of sets) {
      for (const q of set.questions) {
        if (q.bookmarked) {
          entries.push({
            setId: set.id,
            topic: set.topic,
            seniority: set.seniority,
            question: q,
          });
        }
      }
    }

    const query = savedSearch.trim().toLowerCase();
    if (!query) return entries;
    return entries.filter(
      (item) =>
        item.topic.toLowerCase().includes(query) ||
        item.question.question.toLowerCase().includes(query) ||
        item.question.category.toLowerCase().includes(query)
    );
  }, [sets, savedSearch]);

  return (
    <div className="space-y-10">
      {/* Saved Sets Header */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
              Saved Sets
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Revisit your interview preparation packets stored locally in this browser.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {sets.length} {sets.length === 1 ? "set" : "sets"} saved
          </span>
        </div>

        {sets.length === 0 ? (
          <div className="rounded-xl border border-slate-800/80 bg-[#0B1120] px-6 py-12 text-center">
            <FolderOpen className="mx-auto h-8 w-8 text-slate-500" />
            <h2 className="mt-3 font-display text-base font-semibold text-slate-200">
              No saved sets yet
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Generate an interview topic from the sidebar to start building your study library.
            </p>
            <button
              type="button"
              onClick={onStartNewSet}
              className="mt-5 inline-flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-500"
            >
              Create First Set
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {sets.map((set) => {
              const metrics = getSetMetrics(set);
              const isCurrent = set.id === activeSetId;
              const confirmingDelete = pendingDeleteId === set.id;

              return (
                <article
                  key={set.id}
                  className={`flex flex-col justify-between rounded-xl border bg-[#0B1120] p-5 transition-colors ${
                    isCurrent
                      ? "border-blue-500/50"
                      : "border-slate-800/90 hover:border-slate-700"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="font-display text-lg font-semibold text-slate-100 truncate">
                          {set.topic}
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span>{set.seniority}</span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span>{set.style}</span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className="font-mono tabular-nums">
                            ~{metrics.totalMinutes} min
                          </span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span>{formatRelativeDate(set.updatedAt)}</span>
                        </div>
                      </div>
                      {isCurrent && (
                        <span className="text-xs font-medium text-blue-400 shrink-0">
                          Active
                        </span>
                      )}
                    </div>

                    {/* Progress bar */}
                    <div className="mt-5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">Mastery Progress</span>
                        <span className="font-mono font-medium text-slate-200 tabular-nums">
                          {metrics.mastered}/{metrics.total} ({metrics.progressPct}%)
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-blue-500 transition-all"
                          style={{ width: `${metrics.progressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 tabular-nums">
                      <span>
                        <strong className="font-mono text-emerald-400">
                          {metrics.mastered}
                        </strong>{" "}
                        Mastered
                      </span>
                      <span>
                        <strong className="font-mono text-amber-400">
                          {metrics.review}
                        </strong>{" "}
                        Needs Review
                      </span>
                      <span>
                        <strong className="font-mono text-blue-400">
                          {metrics.bookmarked}
                        </strong>{" "}
                        Bookmarked
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-800/70">
                    <button
                      type="button"
                      onClick={() => onOpenSet(set.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-medium text-white transition-colors hover:bg-blue-500 whitespace-nowrap"
                    >
                      <span>Open in Studio</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onDuplicateSet(set.id)}
                        title="Duplicate set"
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 px-2.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Duplicate</span>
                      </button>

                      {confirmingDelete ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteSet(set.id);
                              setPendingDeleteId(null);
                            }}
                            className="inline-flex h-9 items-center rounded-lg bg-rose-600 px-3 text-xs font-medium text-white hover:bg-rose-500"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="inline-flex h-9 items-center rounded-lg border border-slate-800 px-2.5 text-xs font-medium text-slate-400 hover:text-white"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(set.id)}
                          title="Delete set"
                          aria-label={`Delete ${set.topic}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-400 transition-colors hover:border-rose-500/40 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Saved Questions (Bookmarked across all sets) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-tight text-slate-100">
              Saved Questions
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Every bookmarked question collected across your saved interview sets.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="text"
              value={savedSearch}
              onChange={(e) => setSavedSearch(e.target.value)}
              placeholder="Filter bookmarked..."
              className="h-10 w-full rounded-lg border border-slate-800 bg-[#0B1120] pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {bookmarkedEntries.length === 0 ? (
          <div className="rounded-xl border border-slate-800/80 bg-[#0B1120] px-6 py-10 text-center">
            <Bookmark className="mx-auto h-7 w-7 text-slate-500" />
            <p className="mt-2.5 text-sm font-medium text-slate-300">
              {savedSearch.trim()
                ? "No bookmarked questions match your search."
                : "No bookmarked questions yet."}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Use the Bookmark button on any question card in Study Studio to save it here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80 overflow-hidden rounded-xl border border-slate-800/90 bg-[#0B1120]">
            {bookmarkedEntries.map(({ setId, topic, seniority, question }) => {
              const key = `${setId}:${question.id}`;
              const isExpanded = expandedQuestionKey === key;

              return (
                <div key={key} className="p-5 transition-colors hover:bg-slate-900/40">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-blue-400">{topic}</span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span>{seniority}</span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span>{question.category}</span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">
                        {question.estimatedMinutes} min
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenSet(setId)}
                        className="text-xs font-medium text-slate-300 hover:text-blue-400 whitespace-nowrap"
                      >
                        Open Set
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(setId, question.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-slate-300 whitespace-nowrap"
                      >
                        <Bookmark className="h-3.5 w-3.5 fill-blue-400" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedQuestionKey(isExpanded ? null : key)
                    }
                    className="mt-2.5 block w-full text-left font-display text-sm sm:text-base font-medium leading-snug text-slate-100 hover:text-white"
                  >
                    {question.question}
                  </button>

                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-slate-800/70 text-sm leading-relaxed text-slate-300 max-w-[75ch]">
                      <span className="text-xs font-semibold text-blue-400 block mb-1">
                        Answer Summary
                      </span>
                      {question.answerSummary}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
