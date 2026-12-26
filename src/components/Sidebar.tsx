import { ChevronDown, Loader2, Sparkles, X } from "lucide-react";
import {
  QUESTION_COUNTS,
  QUESTION_STYLES,
  SENIORITY_LEVELS,
  SUGGESTED_TOPICS,
  type GeneratorConfig,
  type QuestionStyle,
  type QuestionsPerSet,
  type SeniorityLevel,
} from "../types.ts";

interface SidebarProps {
  config: GeneratorConfig;
  onChangeConfig: (next: Partial<GeneratorConfig>) => void;
  onGenerate: () => void;
  isGenerating: boolean;
  errorMessage: string | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  topicInputRef?: React.RefObject<HTMLInputElement | null>;
}

export function Sidebar({
  config,
  onChangeConfig,
  onGenerate,
  isGenerating,
  errorMessage,
  mobileOpen,
  onCloseMobile,
  topicInputRef,
}: SidebarProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate();
  };

  const sidebarContent = (
    <form
      onSubmit={handleSubmit}
      className="flex h-full flex-col overflow-y-auto px-5 py-6"
    >
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-100">
            Session Builder
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Configure your tailored interview set
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-400 transition-colors hover:border-slate-700 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-5 flex-1">
        {/* Interview Topic */}
        <div>
          <label
            htmlFor="topic-input"
            className="mb-2 block text-xs font-medium text-slate-300"
          >
            Interview Topic
          </label>
          <input
            ref={topicInputRef}
            id="topic-input"
            type="text"
            value={config.topic}
            onChange={(e) => onChangeConfig({ topic: e.target.value })}
            placeholder="e.g., Distributed Caching, GraphQL..."
            maxLength={160}
            className="w-full rounded-lg border border-slate-800 bg-[#060A13] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-blue-500 focus:outline-none"
          />

          <div className="mt-3">
            <span className="mb-2 block text-xs text-slate-500">
              Suggested Topics
            </span>
            <div className="flex flex-col gap-1.5">
              {SUGGESTED_TOPICS.map((topic) => {
                const isSelected =
                  config.topic.trim().toLowerCase() === topic.toLowerCase();
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => onChangeConfig({ topic })}
                    className={`w-full rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors truncate ${
                      isSelected
                        ? "border-blue-500/60 bg-blue-500/12 text-blue-300"
                        : "border-slate-800/80 bg-[#060A13]/60 text-slate-300 hover:border-slate-700 hover:text-white"
                    }`}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <hr className="border-slate-800/70" />

        {/* Seniority Level */}
        <div>
          <span className="mb-2 block text-xs font-medium text-slate-300">
            Seniority Level
          </span>
          <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#060A13] p-1 border border-slate-800/80">
            {SENIORITY_LEVELS.map((level: SeniorityLevel) => {
              const active = config.seniority === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => onChangeConfig({ seniority: level })}
                  className={`h-9 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? "bg-blue-600 text-white"
                      : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
                  }`}
                >
                  {level}
                </button>
              );
            })}
          </div>
        </div>

        {/* Question Style */}
        <div>
          <label
            htmlFor="style-select"
            className="mb-2 block text-xs font-medium text-slate-300"
          >
            Question Style
          </label>
          <div className="relative">
            <select
              id="style-select"
              value={config.style}
              onChange={(e) =>
                onChangeConfig({ style: e.target.value as QuestionStyle })
              }
              className="w-full appearance-none rounded-lg border border-slate-800 bg-[#060A13] px-3.5 py-2.5 pr-10 text-sm text-slate-100 transition-colors focus:border-blue-500 focus:outline-none"
            >
              {QUESTION_STYLES.map((style) => (
                <option key={style} value={style} className="bg-[#0B1120]">
                  {style}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Questions per Set */}
        <div>
          <span className="mb-2 block text-xs font-medium text-slate-300">
            Questions per Set
          </span>
          <div className="grid grid-cols-4 gap-1.5 rounded-lg border border-slate-800/80 bg-[#060A13] p-1">
            {QUESTION_COUNTS.map((count: QuestionsPerSet) => {
              const active = config.count === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => onChangeConfig({ count })}
                  className={`h-9 rounded-md font-mono text-xs font-medium tabular-nums transition-colors ${
                    active
                      ? "bg-blue-600 text-white"
                      : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
                  }`}
                >
                  {count}
                </button>
              );
            })}
          </div>
        </div>

        {/* Focus Notes */}
        <div>
          <label
            htmlFor="focus-notes"
            className="mb-2 block text-xs font-medium text-slate-300"
          >
            Focus Notes
          </label>
          <textarea
            id="focus-notes"
            value={config.focusNotes}
            onChange={(e) => onChangeConfig({ focusNotes: e.target.value })}
            rows={3}
            maxLength={800}
            placeholder="Target areas, stack constraints, or interview round notes..."
            className="w-full resize-none rounded-lg border border-slate-800 bg-[#060A13] px-3.5 py-2.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 transition-colors focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200"
        >
          {errorMessage}
        </div>
      )}

      <div className="mt-6 pt-4 border-t border-slate-800/70">
        <button
          type="submit"
          disabled={isGenerating || config.topic.trim().length < 2}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-500 active:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Generating Set...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              <span>Generate Questions</span>
            </>
          )}
        </button>
        <p className="mt-2.5 text-center text-xs text-slate-500">
          Local workspace · Auto-saved on device
        </p>
      </div>
    </form>
  );

  return (
    <>
      {/* Desktop fixed left sidebar */}
      <aside
        aria-label="Question generator sidebar"
        className="no-print hidden lg:block w-[320px] shrink-0 border-r border-slate-800/80 bg-[#0B1120] lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)]"
      >
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet slide-over drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="Close drawer backdrop"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />
          <aside className="relative z-50 h-full w-full max-w-[320px] border-r border-slate-800 bg-[#0B1120] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
