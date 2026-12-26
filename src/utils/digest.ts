import type { InterviewQuestion, QuestionSet } from "../types.ts";

export interface DigestOptions {
  scope: "all" | "review" | "bookmarked";
  includeHints: boolean;
  includeAnswers: boolean;
  includeStats: boolean;
  recipientEmail: string;
}

export function getSetMetrics(set: QuestionSet) {
  const total = set.questions.length;
  const mastered = set.questions.filter((q) => q.status === "mastered").length;
  const review = set.questions.filter((q) => q.status === "review").length;
  const bookmarked = set.questions.filter((q) => q.bookmarked).length;
  const remaining = Math.max(0, total - mastered);
  const totalMinutes = set.questions.reduce(
    (sum, q) => sum + (Number(q.estimatedMinutes) || 0),
    0
  );
  const progressPct = total === 0 ? 0 : Math.round((mastered / total) * 100);
  return {
    total,
    mastered,
    review,
    bookmarked,
    remaining,
    totalMinutes,
    progressPct,
  };
}

export function filterQuestionsForDigest(
  set: QuestionSet,
  scope: DigestOptions["scope"]
): InterviewQuestion[] {
  if (scope === "review") {
    return set.questions.filter((q) => q.status === "review");
  }
  if (scope === "bookmarked") {
    return set.questions.filter((q) => q.bookmarked);
  }
  return set.questions;
}

export function buildDigestMarkdown(
  set: QuestionSet,
  options: DigestOptions
): string {
  const metrics = getSetMetrics(set);
  const selected = filterQuestionsForDigest(set, options.scope);
  const scopeLabel =
    options.scope === "review"
      ? "Needs Review Questions"
      : options.scope === "bookmarked"
      ? "Bookmarked Questions"
      : "Full Study Set";

  const lines: string[] = [
    `# PrepDesk Study Digest: ${set.topic}`,
    ``,
    `**Level:** ${set.seniority} · **Style:** ${set.style} · **Scope:** ${scopeLabel}`,
  ];

  if (options.recipientEmail.trim()) {
    lines.push(`**Prepared for:** ${options.recipientEmail.trim()}`);
  }

  lines.push(``);

  if (options.includeStats) {
    lines.push(
      `## Session Snapshot`,
      `- Progress: ${metrics.progressPct}% (${metrics.mastered}/${metrics.total} mastered)`,
      `- Needs Review: ${metrics.review}`,
      `- Bookmarked: ${metrics.bookmarked}`,
      `- Estimated Prep Time: ~${metrics.totalMinutes} min`,
      ``
    );
  }

  if (selected.length === 0) {
    lines.push(`No questions match the selected filter (${scopeLabel}).`);
    return lines.join("\n");
  }

  lines.push(`## Questions (${selected.length})`, ``);

  selected.forEach((q) => {
    const statusText =
      q.status === "mastered"
        ? "Mastered"
        : q.status === "review"
        ? "Needs Review"
        : "Not Reviewed";

    lines.push(
      `### ${String(q.number).padStart(2, "0")}. ${q.category} · ${q.difficulty} · ${q.estimatedMinutes} min · ${statusText}${q.bookmarked ? " · Bookmarked" : ""}`,
      ``,
      q.question,
      ``
    );

    if (options.includeHints && q.hint) {
      lines.push(`> **Hint:** ${q.hint}`, ``);
    }

    if (options.includeAnswers) {
      lines.push(`**Model Answer Summary:** ${q.answerSummary}`, ``);
      if (q.keyPoints.length > 0) {
        lines.push(`**Key Talking Points:**`);
        q.keyPoints.forEach((pt) => lines.push(`- ${pt}`));
        lines.push(``);
      }
      if (q.codeSnippet) {
        lines.push("```", q.codeSnippet, "```", ``);
      }
    }

    lines.push(`---`, ``);
  });

  lines.push(`Generated locally in PrepDesk (Phase 1 Workspace).`);
  return lines.join("\n");
}

export function buildDigestPlainText(
  set: QuestionSet,
  options: DigestOptions
): string {
  const metrics = getSetMetrics(set);
  const selected = filterQuestionsForDigest(set, options.scope);
  const lines: string[] = [
    `PrepDesk Study Digest — ${set.topic}`,
    `${set.seniority} | ${set.style} | ${selected.length} questions`,
    ``,
  ];

  if (options.includeStats) {
    lines.push(
      `Progress: ${metrics.progressPct}% (${metrics.mastered}/${metrics.total} mastered) | Needs Review: ${metrics.review} | Bookmarked: ${metrics.bookmarked} | Est. Time: ~${metrics.totalMinutes} min`,
      ``
    );
  }

  selected.forEach((q) => {
    lines.push(
      `${String(q.number).padStart(2, "0")}. [${q.category} · ${q.difficulty} · ${q.estimatedMinutes} min]`,
      q.question
    );
    if (options.includeHints && q.hint) {
      lines.push(`Hint: ${q.hint}`);
    }
    if (options.includeAnswers) {
      lines.push(`Answer: ${q.answerSummary}`);
      q.keyPoints.forEach((pt) => lines.push(`  - ${pt}`));
    }
    lines.push(``);
  });

  return lines.join("\n");
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
