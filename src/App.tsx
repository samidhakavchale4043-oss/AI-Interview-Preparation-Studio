import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  Check,
  LayoutList,
  Mail,
  Printer,
  Rows3,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { DrillView } from "./components/DrillView.tsx";
import { EmailDigestView } from "./components/EmailDigestView.tsx";
import { QuestionCard } from "./components/QuestionCard.tsx";
import { SavedSetsView } from "./components/SavedSetsView.tsx";
import { Sidebar } from "./components/Sidebar.tsx";
import { TopNav } from "./components/TopNav.tsx";
import { STARTER_SETS } from "./data/starterSets.ts";
import type {
  CoachFeedback,
  GeneratorConfig,
  InterviewQuestion,
  QuestionSet,
  QuestionStatus,
  StatusFilter,
  ViewMode,
  WorkspaceTab,
} from "./types.ts";
import { getSetMetrics } from "./utils/digest.ts";

const STORAGE_KEY_SETS = "prepdesk_sets_v1";
const STORAGE_KEY_ACTIVE = "prepdesk_active_set_v1";
const STORAGE_KEY_EMAIL = "prepdesk_digest_email_v1";

function loadStoredSets(): QuestionSet[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETS);
    if (!raw) return STARTER_SETS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as QuestionSet[];
    }
    return STARTER_SETS;
  } catch {
    return STARTER_SETS;
  }
}

function loadStoredActiveId(sets: QuestionSet[]): string {
  try {
    const savedId = localStorage.getItem(STORAGE_KEY_ACTIVE);
    if (savedId && sets.some((s) => s.id === savedId)) {
      return savedId;
    }
  } catch {
    // ignore storage errors
  }
  return sets[0]?.id ?? "";
}

function loadStoredEmail(): string {
  try {
    return localStorage.getItem(STORAGE_KEY_EMAIL) ?? "";
  } catch {
    return "";
  }
}

export default function App() {
  const [sets, setSets] = useState<QuestionSet[]>(() => loadStoredSets());
  const [activeSetId, setActiveSetId] = useState<string>(() =>
    loadStoredActiveId(loadStoredSets())
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("studio");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [drillIndex, setDrillIndex] = useState(0);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [digestEmail, setDigestEmail] = useState<string>(() => loadStoredEmail());

  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const topicInputRef = useRef<HTMLInputElement | null>(null);

  const activeSet = useMemo(() => {
    return sets.find((s) => s.id === activeSetId) ?? sets[0] ?? STARTER_SETS[0];
  }, [sets, activeSetId]);

  const [config, setConfig] = useState<GeneratorConfig>(() => ({
    topic: activeSet.topic,
    seniority: activeSet.seniority,
    style: activeSet.style,
    count: 5,
    focusNotes: activeSet.focusNotes,
  }));

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SETS, JSON.stringify(sets));
    } catch {
      // ignore quota errors
    }
  }, [sets]);

  useEffect(() => {
    if (!activeSetId) return;
    try {
      localStorage.setItem(STORAGE_KEY_ACTIVE, activeSetId);
    } catch {
      // ignore
    }
  }, [activeSetId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_EMAIL, digestEmail);
    } catch {
      // ignore
    }
  }, [digestEmail]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  };

  const handleChangeConfig = (next: Partial<GeneratorConfig>) => {
    setConfig((prev) => ({ ...prev, ...next }));
    if (generateError) setGenerateError(null);
  };

  const handleNewSet = () => {
    setActiveTab("studio");
    setGenerateError(null);
    setConfig((prev) => ({ ...prev, topic: "", focusNotes: "" }));
    if (window.innerWidth < 1024) {
      setMobileSidebarOpen(true);
    }
    window.setTimeout(() => {
      topicInputRef.current?.focus();
    }, 80);
  };

  const handleGenerateQuestions = async () => {
    const trimmedTopic = config.topic.trim();
    if (trimmedTopic.length < 2) {
      setGenerateError("Please enter an interview topic first.");
      return;
    }

    setGenerateError(null);
    setIsGenerating(true);
    setActiveTab("studio");
    setMobileSidebarOpen(false);

    try {
      const response = await fetch("/api/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: trimmedTopic,
          seniority: config.seniority,
          style: config.style,
          count: config.count,
          focusNotes: config.focusNotes,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Could not generate interview questions.");
      }

      const now = new Date().toISOString();
      const setId = `set-${Date.now()}`;
      const rawQuestions = Array.isArray(data.questions) ? data.questions : [];

      const questions: InterviewQuestion[] = rawQuestions.map(
        (q: Omit<InterviewQuestion, "id" | "status" | "bookmarked">, idx: number) => ({
          ...q,
          id: `${setId}-q${idx + 1}`,
          number: idx + 1,
          status: "unreviewed",
          bookmarked: false,
        })
      );

      const newSet: QuestionSet = {
        id: setId,
        topic: data.topic || trimmedTopic,
        seniority: data.seniority || config.seniority,
        style: data.style || config.style,
        focusNotes: data.focusNotes || config.focusNotes,
        createdAt: now,
        updatedAt: now,
        isSaved: true,
        source: "gemini",
        questions,
      };

      setSets((prev) => [newSet, ...prev]);
      setActiveSetId(newSet.id);
      setSearchQuery("");
      setStatusFilter("all");
      setDrillIndex(0);
      showToast(`Generated ${questions.length} questions for ${newSet.topic}`);
    } catch (err) {
      setGenerateError(
        err instanceof Error
          ? err.message
          : "Network error while generating questions."
      );
      if (window.innerWidth < 1024) {
        setMobileSidebarOpen(true);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const updateQuestionInSet = (
    setId: string,
    questionId: string,
    updater: (q: InterviewQuestion) => InterviewQuestion
  ) => {
    const now = new Date().toISOString();
    setSets((prev) =>
      prev.map((set) => {
        if (set.id !== setId) return set;
        return {
          ...set,
          updatedAt: now,
          questions: set.questions.map((q) =>
            q.id === questionId ? updater(q) : q
          ),
        };
      })
    );
  };

  const handleSetStatus = (questionId: string, status: QuestionStatus) => {
    updateQuestionInSet(activeSet.id, questionId, (q) => ({ ...q, status }));
  };

  const handleToggleBookmark = (questionId: string, targetSetId = activeSet.id) => {
    updateQuestionInSet(targetSetId, questionId, (q) => ({
      ...q,
      bookmarked: !q.bookmarked,
    }));
  };

  const handleUpdateDraft = (questionId: string, draft: string) => {
    updateQuestionInSet(activeSet.id, questionId, (q) => ({
      ...q,
      userDraft: draft,
    }));
  };

  const handleSaveCoachFeedback = (
    questionId: string,
    coachFeedback: CoachFeedback
  ) => {
    updateQuestionInSet(activeSet.id, questionId, (q) => ({
      ...q,
      coachFeedback,
    }));
  };

  const handleOpenSavedSet = (setId: string) => {
    const target = sets.find((s) => s.id === setId);
    if (!target) return;
    setActiveSetId(target.id);
    setConfig({
      topic: target.topic,
      seniority: target.seniority,
      style: target.style,
      count: target.questions.length === 3 || target.questions.length === 5 || target.questions.length === 8 || target.questions.length === 10
        ? target.questions.length
        : 5,
      focusNotes: target.focusNotes,
    });
    setSearchQuery("");
    setStatusFilter("all");
    setDrillIndex(0);
    setActiveTab("studio");
  };

  const handleDuplicateSet = (setId: string) => {
    const original = sets.find((s) => s.id === setId);
    if (!original) return;
    const now = new Date().toISOString();
    const copyId = `set-${Date.now()}`;
    const duplicate: QuestionSet = {
      ...original,
      id: copyId,
      topic: `${original.topic} (Copy)`,
      createdAt: now,
      updatedAt: now,
      questions: original.questions.map((q, idx) => ({
        ...q,
        id: `${copyId}-q${idx + 1}`,
      })),
    };
    setSets((prev) => [duplicate, ...prev]);
    showToast(`Duplicated "${original.topic}"`);
  };

  const handleDeleteSet = (setId: string) => {
    setSets((prev) => {
      const next = prev.filter((s) => s.id !== setId);
      if (setId === activeSetId && next.length > 0) {
        setActiveSetId(next[0].id);
      }
      return next;
    });
    showToast("Removed saved set");
  };

  const metrics = useMemo(() => getSetMetrics(activeSet), [activeSet]);

  const totalBookmarkedAcrossSets = useMemo(
    () =>
      sets.reduce(
        (sum, set) => sum + set.questions.filter((q) => q.bookmarked).length,
        0
      ),
    [sets]
  );

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeSet.questions.filter((item) => {
      if (statusFilter === "mastered" && item.status !== "mastered") return false;
      if (statusFilter === "review" && item.status !== "review") return false;
      if (statusFilter === "bookmarked" && !item.bookmarked) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.difficulty.toLowerCase().includes(q) ||
        item.answerSummary.toLowerCase().includes(q)
      );
    });
  }, [activeSet.questions, searchQuery, statusFilter]);

  useEffect(() => {
    if (drillIndex >= filteredQuestions.length && filteredQuestions.length > 0) {
      setDrillIndex(0);
    }
  }, [filteredQuestions.length, drillIndex]);

  return (
    <div className="min-h-screen bg-[#060A13] text-slate-100 flex flex-col">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewSet={handleNewSet}
        onToggleMobileSidebar={() => setMobileSidebarOpen((prev) => !prev)}
      />

      <div className="flex flex-1 min-h-0">
        <Sidebar
          config={config}
          onChangeConfig={handleChangeConfig}
          onGenerate={handleGenerateQuestions}
          isGenerating={isGenerating}
          errorMessage={generateError}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          topicInputRef={topicInputRef}
        />

        <main className="print-container flex-1 min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <div className="mx-auto max-w-[1040px]">
            {activeTab === "studio" && (
              <div className="space-y-6">
                {/* Workspace Header */}
                <section className="space-y-5 border-b border-slate-800/80 pb-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 space-y-2">
                      <h1
                        className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white"
                        style={{ textWrap: "balance" }}
                      >
                        {activeSet.topic}
                      </h1>
                      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-400">
                        <span className="font-medium text-slate-200">
                          {activeSet.seniority} Level
                        </span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span>{activeSet.style}</span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-slate-300">
                          ~{metrics.totalMinutes} min prep
                        </span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span className="font-mono tabular-nums">
                          {metrics.total} questions
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setMobileSidebarOpen(true)}
                      className="no-print inline-flex h-10 items-center gap-2 rounded-lg border border-slate-800 bg-[#0B1120] px-3.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white lg:hidden"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      <span>Configure Topic</span>
                    </button>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-300">
                        Preparation Progress
                      </span>
                      <span className="font-mono font-semibold text-blue-400 tabular-nums">
                        {metrics.progressPct}% complete
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-valuenow={metrics.progressPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90"
                    >
                      <div
                        className="h-full rounded-full bg-blue-500 transition-all duration-300"
                        style={{ width: `${metrics.progressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Clean Hairline Metric Strip */}
                  <div className="grid grid-cols-3 gap-4 sm:gap-8 pt-1">
                    <div>
                      <div className="text-xs text-slate-400">
                        Questions Mastered
                      </div>
                      <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
                          {metrics.mastered}
                        </span>
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          / {metrics.total}
                        </span>
                      </div>
                    </div>

                    <div className="border-l border-slate-800/80 pl-4 sm:pl-8">
                      <div className="text-xs text-slate-400">Needs Review</div>
                      <div className="mt-1 font-mono text-2xl font-semibold text-amber-400 tabular-nums">
                        {metrics.review}
                      </div>
                    </div>

                    <div className="border-l border-slate-800/80 pl-4 sm:pl-8">
                      <div className="text-xs text-slate-400">Bookmarked</div>
                      <div className="mt-1 font-mono text-2xl font-semibold text-blue-400 tabular-nums">
                        {metrics.bookmarked}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Studio Toolbar */}
                <section className="no-print flex flex-col gap-3 sm:gap-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    {/* Search Input */}
                    <div className="relative flex-1 max-w-md">
                      <Search
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search questions, categories, or answers..."
                        className="h-10 w-full rounded-lg border border-slate-800 bg-[#0B1120] pl-10 pr-9 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-blue-500 focus:outline-none"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery("")}
                          aria-label="Clear search"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    {/* View Mode Switch + Utility Actions */}
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center rounded-lg border border-slate-800 bg-[#0B1120] p-1">
                        <button
                          type="button"
                          onClick={() => setViewMode("list")}
                          className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                            viewMode === "list"
                              ? "bg-blue-600 text-white"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          <LayoutList className="h-3.5 w-3.5" />
                          <span>List View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewMode("drill")}
                          className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                            viewMode === "drill"
                              ? "bg-blue-600 text-white"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          <Rows3 className="h-3.5 w-3.5" />
                          <span>Drill Mode</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B1120] px-3 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>Print</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab("digest")}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B1120] px-3 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span>Email Digest</span>
                      </button>
                    </div>
                  </div>

                  {/* Interactive Filter Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: "all", label: "All", count: metrics.total },
                          {
                            id: "mastered",
                            label: "Mastered",
                            count: metrics.mastered,
                          },
                          {
                            id: "review",
                            label: "Needs Review",
                            count: metrics.review,
                          },
                          {
                            id: "bookmarked",
                            label: "Bookmarked",
                            count: metrics.bookmarked,
                          },
                        ] as Array<{
                          id: StatusFilter;
                          label: string;
                          count: number;
                        }>
                      ).map((tab) => {
                        const active = statusFilter === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setStatusFilter(tab.id)}
                            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                              active
                                ? "bg-slate-800 text-white"
                                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                            }`}
                          >
                            <span>{tab.label}</span>
                            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                              {tab.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveTab("saved")}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-blue-400 whitespace-nowrap"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      <span>
                        Saved Questions ({totalBookmarkedAcrossSets})
                      </span>
                    </button>
                  </div>
                </section>

                {/* Loading Skeleton State while generating via Gemini */}
                {isGenerating ? (
                  <div className="space-y-4" aria-busy="true" aria-live="polite">
                    {Array.from({ length: Math.min(config.count, 4) }).map(
                      (_, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-slate-800/80 bg-[#0B1120] p-6 animate-pulse"
                        >
                          <div className="h-3 w-44 rounded bg-slate-800" />
                          <div className="mt-4 h-5 w-11/12 rounded bg-slate-800" />
                          <div className="mt-2 h-5 w-2/3 rounded bg-slate-800/80" />
                          <div className="mt-6 flex gap-2 pt-4 border-t border-slate-800/70">
                            <div className="h-9 w-28 rounded-lg bg-slate-800" />
                            <div className="h-9 w-32 rounded-lg bg-slate-800/80" />
                            <div className="h-9 w-20 rounded-lg bg-slate-800/60" />
                          </div>
                        </div>
                      )
                    )}
                  </div>
                ) : filteredQuestions.length === 0 ? (
                  <div className="rounded-xl border border-slate-800/80 bg-[#0B1120] px-6 py-12 text-center">
                    <p className="font-display text-base font-semibold text-slate-200">
                      No matching questions found
                    </p>
                    <p className="mt-1.5 text-sm text-slate-400">
                      Try clearing your search term or switching back to the All filter.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setStatusFilter("all");
                      }}
                      className="mt-4 inline-flex h-9 items-center rounded-lg border border-slate-700 px-4 text-xs font-medium text-slate-200 hover:bg-slate-800"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : viewMode === "list" ? (
                  <section className="space-y-4">
                    {filteredQuestions.map((question) => (
                      <QuestionCard
                        key={question.id}
                        question={question}
                        topic={activeSet.topic}
                        seniority={activeSet.seniority}
                        onSetStatus={handleSetStatus}
                        onToggleBookmark={(id) => handleToggleBookmark(id)}
                        onUpdateDraft={handleUpdateDraft}
                        onSaveCoachFeedback={handleSaveCoachFeedback}
                      />
                    ))}
                  </section>
                ) : (
                  <DrillView
                    questions={filteredQuestions}
                    topic={activeSet.topic}
                    seniority={activeSet.seniority}
                    activeIndex={drillIndex}
                    onChangeIndex={setDrillIndex}
                    onSetStatus={handleSetStatus}
                    onToggleBookmark={(id) => handleToggleBookmark(id)}
                    onUpdateDraft={handleUpdateDraft}
                    onSaveCoachFeedback={handleSaveCoachFeedback}
                  />
                )}
              </div>
            )}

            {activeTab === "saved" && (
              <SavedSetsView
                sets={sets}
                activeSetId={activeSet.id}
                onOpenSet={handleOpenSavedSet}
                onDuplicateSet={handleDuplicateSet}
                onDeleteSet={handleDeleteSet}
                onToggleBookmark={(setId, questionId) =>
                  handleToggleBookmark(questionId, setId)
                }
                onStartNewSet={handleNewSet}
              />
            )}

            {activeTab === "digest" && (
              <EmailDigestView
                activeSet={activeSet}
                savedEmail={digestEmail}
                onChangeEmail={setDigestEmail}
              />
            )}
          </div>
        </main>
      </div>

      {/* Transient non-blocking confirmation toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-lg border border-blue-500/30 bg-[#0F172A] px-4 py-2.5 text-xs font-medium text-slate-100 shadow-xl"
        >
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
