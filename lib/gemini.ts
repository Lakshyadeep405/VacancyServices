import { GoogleGenAI } from "@google/genai";
import { aiGenerateContent } from "@/lib/ai";

// NOTE: Do NOT throw here at module load — a missing key would crash the
// entire Next.js server, taking down every page with it.
let _ai: GoogleGenAI | null = null;

function getAI(): GoogleGenAI | null {
  if (_ai) return _ai;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  _ai = new GoogleGenAI({ apiKey });
  return _ai;
}

export async function safeGenerateContent(prompt: string): Promise<string | null> {
  return aiGenerateContent(prompt);
}

export function getGeminiModel(): GoogleGenAI | null {
  return getAI();
}
