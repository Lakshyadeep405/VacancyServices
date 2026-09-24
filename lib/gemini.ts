import { GoogleGenAI } from "@google/genai";
import { sanitizeForPrompt } from "@/lib/sanitize";

// NOTE: Do NOT throw here at module load — a missing key would crash the
// entire Next.js server, taking down every page with it.
// Instead, we guard inside the function and return null (callers all have fallbacks).
let _ai: GoogleGenAI | null = null;

function getAI(): GoogleGenAI | null {
  if (_ai) return _ai;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("[Gemini] GEMINI_API_KEY is not set — AI features will use fallback responses.");
    return null;
  }
  _ai = new GoogleGenAI({ apiKey });
  return _ai;
}

export async function safeGenerateContent(prompt: string): Promise<string | null> {
  const ai = getAI();
  if (!ai) return null;
  try {
    const safePrompt = sanitizeForPrompt(prompt, 8000); // Prompts can be longer than user text
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: safePrompt,
    });
    return response.text?.trim() || null;
  } catch (err: any) {
    console.error("Gemini call failed:", err.message);
    return null;
  }
}

export function getGeminiModel(): GoogleGenAI | null {
  return getAI();
}
