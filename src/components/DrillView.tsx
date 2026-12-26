import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import type {
  CoachFeedback,
  InterviewQuestion,
  QuestionStatus,
  SeniorityLevel,
} from "../types.ts";
import { formatTimer } from "../utils/digest.ts";
import { QuestionCard } from "./QuestionCard.tsx";

interface DrillViewProps {
  questions: InterviewQuestion[];
  topic: string;
  seniority: SeniorityLevel;
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  onSetStatus: (questionId: string, status: QuestionStatus) => void;
  onToggleBookmark: (questionId: string) => void;
  onUpdateDraft: (questionId: string, draft: string) => void;
  onSaveCoachFeedback: (questionId: string, feedback: CoachFeedback) => void;
}

export function DrillView({
  questions,
  topic,
  seniority,
  activeIndex,
  onChangeIndex,
  onSetStatus,
  onToggleBookmark,
  onUpdateDraft,
  onSaveCoachFeedback,
}: DrillViewProps) {
  const safeIndex = Math.min(Math.max(0, activeIndex), Math.max(0, questions.length - 1));
  const current = questions[safeIndex];

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    setElapsedSeconds(0);
    setTimerRunning(false);
  }, [current?.id]);

  if (!current) {
    return null;
  }

  const targetSeconds = current.estimatedMinutes * 60;
  const overTime = elapsedSeconds > targetSeconds;

  return (
    <div className="space-y-5">
      {/* Drill Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800/80 bg-[#0B1120] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs font-medium text-slate-300 tabular-nums">
            Question {safeIndex + 1} of {questions.length}
          </span>
          <div className="hidden sm:flex items-center gap-1.5">
            {questions.map((q, idx) => {
              const isCurrent = idx === safeIndex;
              let colorClass = "bg-slate-800 hover:bg-slate-700";
              if (q.status === "mastered") {
                colorClass = "bg-emerald-500/70 hover:bg-emerald-500";
              } else if (q.status === "review") {
                colorClass = "bg-amber-500/70 hover:bg-amber-500";
              }
              return (
                <button
                  key={q.id}
                  type="button"
                  aria-label={`Jump to question ${q.number}`}
                  onClick={() => onChangeIndex(idx)}
                  className={`h-2 rounded-full transition-all ${
                    isCurrent ? "w-7 bg-blue-500" : `w-2.5 ${colorClass}`
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 pr-2 border-r border-slate-800/80">
            <span
              className={`font-mono text-sm font-semibold tabular-nums ${
                overTime ? "text-amber-400" : "text-slate-100"
              }`}
            >
              {formatTimer(elapsedSeconds)}
            </span>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              / {formatTimer(targetSeconds)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setTimerRunning((prev) => !prev)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#060A13] px-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white"
          >
            {timerRunning ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Start Timer</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setTimerRunning(false);
              setElapsedSeconds(0);
            }}
            aria-label="Reset timer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-[#060A13] text-slate-400 transition-colors hover:border-slate-700 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Focused Single Question Stage */}
      <QuestionCard
        key={current.id}
        question={current}
        topic={topic}
        seniority={seniority}
        onSetStatus={onSetStatus}
        onToggleBookmark={onToggleBookmark}
        onUpdateDraft={onUpdateDraft}
        onSaveCoachFeedback={onSaveCoachFeedback}
        expandedMode
      />

      {/* Previous / Next Navigation */}
      <div className="flex items-center justify-between gap-4 pt-1">
        <button
          type="button"
          onClick={() => onChangeIndex(Math.max(0, safeIndex - 1))}
          disabled={safeIndex === 0}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-800 bg-[#0B1120] px-4 text-sm font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Previous</span>
        </button>

        <button
          type="button"
          onClick={() =>
            onChangeIndex(Math.min(questions.length - 1, safeIndex + 1))
          }
          disabled={safeIndex === questions.length - 1}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>Next Question</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
