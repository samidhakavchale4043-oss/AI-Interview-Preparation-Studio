import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import { createServer as createViteServer } from "vite";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-helium";

const ALLOWED_SENIORITY = ["Junior", "Mid-Level", "Senior", "Staff"];
const ALLOWED_STYLES = ["Mixed", "Technical", "Conceptual", "Coding & Practical"];
const ALLOWED_COUNTS = [3, 5, 8, 10];

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to generate questions."
    );
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const lower = rawMessage.toLowerCase();

  if (
    lower.includes("gemini_api_key") &&
    lower.includes("not configured")
  ) {
    return { status: 500, message: rawMessage };
  }

  if (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("permission_denied") ||
    lower.includes("403")
  ) {
    return {
      status: 401,
      message:
        "Gemini API key appears invalid or lacks permission. Please verify it in Settings > Secrets.",
    };
  }

  if (lower.includes("resource_exhausted") || lower.includes("429")) {
    return {
      status: 429,
      message:
        "Gemini API rate limit reached. Wait a moment and try again, or check your quota in Settings > Secrets.",
    };
  }

  return {
    status: 502,
    message: rawMessage || "Failed to reach the Gemini API. Please try again.",
  };
}

function parseJsonResponse<T>(text: string | undefined, fallbackLabel: string): T {
  const trimmed = (text ?? "").trim();
  if (!trimmed) {
    throw new Error(`Empty response received while generating ${fallbackLabel}.`);
  }
  const cleaned = trimmed
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  return JSON.parse(cleaned) as T;
}

const app = express();
app.use(express.json({ limit: "1mb" }));

app.post("/api/generate-questions", async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const topic = typeof body.topic === "string" ? body.topic.trim() : "";
    const seniorityRaw =
      typeof body.seniority === "string" ? body.seniority.trim() : "Senior";
    const styleRaw =
      typeof body.style === "string" ? body.style.trim() : "Mixed";
    const countNum = Number(body.count);
    const focusNotes =
      typeof body.focusNotes === "string" ? body.focusNotes.trim().slice(0, 800) : "";

    if (!topic || topic.length < 2) {
      res.status(400).json({ error: "Please enter an interview topic (at least 2 characters)." });
      return;
    }

    if (topic.length > 160) {
      res.status(400).json({ error: "Topic must be 160 characters or fewer." });
      return;
    }

    const seniority = ALLOWED_SENIORITY.includes(seniorityRaw) ? seniorityRaw : "Senior";
    const style = ALLOWED_STYLES.includes(styleRaw) ? styleRaw : "Mixed";
    const count = ALLOWED_COUNTS.includes(countNum) ? countNum : 5;

    const ai = getGeminiClient();

    const systemInstruction = `You are a Principal Engineer and technical hiring bar-raiser creating rigorous, realistic interview preparation sets for PrepDesk.
Design questions tailored precisely to the requested topic, seniority level, and question style.
Keep every prompt clear, direct, and grounded in real-world engineering tradeoffs rather than trivia.
Provide thorough, crisp model answers with actionable bulleted key points, realistic follow-up probes, and optional concise code snippets (only when helpful, otherwise empty string).
Keep hint text brief (1-2 sentences) so candidates get a nudge without spoiling the full solution.
Return valid JSON matching the requested schema.`;

    const prompt = `Generate exactly ${count} technical interview questions.
- Interview Topic: ${topic}
- Seniority Level: ${seniority}
- Question Style: ${style}
${focusNotes ? `- Specific Focus Notes: ${focusNotes}` : "- Specific Focus Notes: None provided — cover the highest-signal subtopics for this role."}

Ensure a balanced progression of difficulty suited for a ${seniority} candidate, with realistic estimated answer times between 5 and 20 minutes per question. Assign concise 1-3 word categories (for example: "Architecture", "Performance", "Concurrency", "Query Planning", "Hooks & State").`;

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: {
        thinking_level: "low",
      },
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            questions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  category: { type: "string" },
                  difficulty: {
                    type: "string",
                    enum: ["Easy", "Medium", "Hard"],
                  },
                  estimatedMinutes: { type: "integer" },
                  question: { type: "string" },
                  hint: { type: "string" },
                  answerSummary: { type: "string" },
                  keyPoints: {
                    type: "array",
                    items: { type: "string" },
                  },
                  codeSnippet: { type: "string" },
                  followUps: {
                    type: "array",
                    items: { type: "string" },
                  },
                  rubricCriteria: {
                    type: "array",
                    items: { type: "string" },
                  },
                },
                required: [
                  "category",
                  "difficulty",
                  "estimatedMinutes",
                  "question",
                  "hint",
                  "answerSummary",
                  "keyPoints",
                  "codeSnippet",
                  "followUps",
                  "rubricCriteria",
                ],
              },
            },
          },
          required: ["questions"],
        },
      },
    });

    const parsed = parseJsonResponse<{
      questions: Array<{
        category: string;
        difficulty: "Easy" | "Medium" | "Hard";
        estimatedMinutes: number;
        question: string;
        hint: string;
        answerSummary: string;
        keyPoints: string[];
        codeSnippet: string;
        followUps: string[];
        rubricCriteria: string[];
      }>;
    }>(interaction.output_text, "interview questions");

    if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      throw new Error("The model returned an empty question list. Please try again.");
    }

    const normalized = parsed.questions.slice(0, count).map((q, idx) => ({
      category: (q.category || "General").trim(),
      difficulty:
        q.difficulty === "Easy" || q.difficulty === "Medium" || q.difficulty === "Hard"
          ? q.difficulty
          : "Medium",
      estimatedMinutes: Math.max(3, Math.min(30, Math.round(Number(q.estimatedMinutes) || 8))),
      question: (q.question || "").trim(),
      hint: (q.hint || "").trim(),
      answerSummary: (q.answerSummary || "").trim(),
      keyPoints: Array.isArray(q.keyPoints)
        ? q.keyPoints.filter((p) => typeof p === "string" && p.trim().length > 0)
        : [],
      codeSnippet: typeof q.codeSnippet === "string" ? q.codeSnippet.trim() : "",
      followUps: Array.isArray(q.followUps)
        ? q.followUps.filter((p) => typeof p === "string" && p.trim().length > 0)
        : [],
      rubricCriteria: Array.isArray(q.rubricCriteria)
        ? q.rubricCriteria.filter((p) => typeof p === "string" && p.trim().length > 0)
        : [],
      number: idx + 1,
    }));

    res.json({
      topic,
      seniority,
      style,
      focusNotes,
      questions: normalized,
    });
  } catch (error) {
    const formatted = formatGeminiError(error);
    console.error("[generate-questions]", error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post("/api/coach-answer", async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const topic = typeof body.topic === "string" ? body.topic.trim() : "Technical Interview";
    const seniority =
      typeof body.seniority === "string" ? body.seniority.trim() : "Senior";
    const question = typeof body.question === "string" ? body.question.trim() : "";
    const userAnswer = typeof body.userAnswer === "string" ? body.userAnswer.trim() : "";
    const modelSummary =
      typeof body.modelSummary === "string" ? body.modelSummary.trim() : "";
    const rubricCriteria = Array.isArray(body.rubricCriteria)
      ? body.rubricCriteria.filter((item): item is string => typeof item === "string")
      : [];

    if (!question || userAnswer.length < 10) {
      res.status(400).json({
        error: "Please write a brief answer (at least 10 characters) before requesting coaching.",
      });
      return;
    }

    const ai = getGeminiClient();

    const systemInstruction = `You are a supportive yet rigorous Staff Engineer interviewer coaching a ${seniority} candidate.
Evaluate their practice response directly against the question and key engineering criteria.
Be honest, specific, and practical — highlight concrete technical strengths, point out missed tradeoffs or edge cases, provide a crisp upgraded phrasing of their answer, and ask one realistic follow-up probe.`;

    const prompt = `Topic: ${topic}
Seniority Bar: ${seniority}
Interview Question: ${question}
${modelSummary ? `Reference Concept Summary: ${modelSummary}` : ""}
${rubricCriteria.length > 0 ? `Key Evaluation Criteria: ${rubricCriteria.join(" | ")}` : ""}

Candidate's Practice Answer:
"""
${userAnswer.slice(0, 4000)}
"""

Return structured JSON coaching feedback. For "verdict", choose exactly one of: "Strong Hire", "Leaning Hire", "Needs Depth", or "Revise Approach".`;

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: {
        thinking_level: "low",
      },
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            verdict: {
              type: "string",
              enum: ["Strong Hire", "Leaning Hire", "Needs Depth", "Revise Approach"],
            },
            summary: { type: "string" },
            strengths: {
              type: "array",
              items: { type: "string" },
            },
            gaps: {
              type: "array",
              items: { type: "string" },
            },
            improvedAnswer: { type: "string" },
            followUpProbe: { type: "string" },
          },
          required: [
            "verdict",
            "summary",
            "strengths",
            "gaps",
            "improvedAnswer",
            "followUpProbe",
          ],
        },
      },
    });

    const parsed = parseJsonResponse<{
      verdict: "Strong Hire" | "Leaning Hire" | "Needs Depth" | "Revise Approach";
      summary: string;
      strengths: string[];
      gaps: string[];
      improvedAnswer: string;
      followUpProbe: string;
    }>(interaction.output_text, "coaching feedback");

    res.json(parsed);
  } catch (error) {
    const formatted = formatGeminiError(error);
    console.error("[coach-answer]", error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ ok: true });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PrepDesk server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start PrepDesk server:", err);
  process.exit(1);
});
