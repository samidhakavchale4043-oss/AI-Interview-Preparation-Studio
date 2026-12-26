export type SeniorityLevel = "Junior" | "Mid-Level" | "Senior" | "Staff";

export type QuestionStyle =
  | "Mixed"
  | "Technical"
  | "Conceptual"
  | "Coding & Practical";

export type QuestionsPerSet = 3 | 5 | 8 | 10;

export type DifficultyLevel = "Easy" | "Medium" | "Hard";

export type QuestionStatus = "unreviewed" | "review" | "mastered";

export type WorkspaceTab = "studio" | "saved" | "digest";

export type ViewMode = "list" | "drill";

export type StatusFilter = "all" | "mastered" | "review" | "bookmarked";

export interface CoachFeedback {
  verdict: "Strong Hire" | "Leaning Hire" | "Needs Depth" | "Revise Approach";
  summary: string;
  strengths: string[];
  gaps: string[];
  improvedAnswer: string;
  followUpProbe: string;
}

export interface InterviewQuestion {
  id: string;
  number: number;
  category: string;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  question: string;
  hint: string;
  answerSummary: string;
  keyPoints: string[];
  codeSnippet?: string;
  followUps: string[];
  rubricCriteria: string[];
  status: QuestionStatus;
  bookmarked: boolean;
  userDraft?: string;
  coachFeedback?: CoachFeedback;
}

export interface QuestionSet {
  id: string;
  topic: string;
  seniority: SeniorityLevel;
  style: QuestionStyle;
  focusNotes: string;
  createdAt: string;
  updatedAt: string;
  isSaved: boolean;
  source: "curated" | "gemini";
  questions: InterviewQuestion[];
}

export interface GeneratorConfig {
  topic: string;
  seniority: SeniorityLevel;
  style: QuestionStyle;
  count: QuestionsPerSet;
  focusNotes: string;
}

export const SUGGESTED_TOPICS: string[] = [
  "React & Hooks",
  "PostgreSQL Indexing",
  "System Design: Rate Limiter",
  "Python Concurrency",
];

export const SENIORITY_LEVELS: SeniorityLevel[] = [
  "Junior",
  "Mid-Level",
  "Senior",
  "Staff",
];

export const QUESTION_STYLES: QuestionStyle[] = [
  "Mixed",
  "Technical",
  "Conceptual",
  "Coding & Practical",
];

export const QUESTION_COUNTS: QuestionsPerSet[] = [3, 5, 8, 10];
