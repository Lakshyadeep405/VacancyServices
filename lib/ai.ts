import { GoogleGenAI } from "@google/genai";
import { sanitizeForPrompt } from "@/lib/sanitize";

export interface AIChatOptions {
  systemPrompt?: string;
  model?: string;
  jsonMode?: boolean;
  maxTokens?: number;
  temperature?: number;
}

/**
 * Unified AI client for Next.js.
 * Priority: FreeLLMAPI (localhost:3001/v1) -> Groq -> Gemini Direct.
 */
export async function aiGenerateContent(
  prompt: string,
  options: AIChatOptions = {}
): Promise<string | null> {
  const {
    systemPrompt = "",
    model = process.env.FREELLMAPI_MODEL || "auto",
    jsonMode = false,
    maxTokens = 2400,
    temperature = 0.2,
  } = options;

  const safePrompt = sanitizeForPrompt(prompt, 14000);
  const freellmUrl = (process.env.FREELLMAPI_URL || "http://localhost:3001/v1").replace(/\/+$/, "");
  const freellmKey = process.env.FREELLMAPI_API_KEY;

  // 1. Try FreeLLMAPI gateway (OpenAI-compatible)
  if (freellmKey) {
    const modelsToTry = [model, "auto", "gemini-3.8-flash", "glm-5.3-flash"].filter(
      (v, i, arr) => v && arr.indexOf(v) === i
    );

    for (const candidateModel of modelsToTry) {
      try {
        const messages: Array<{ role: string; content: string }> = [];
        if (systemPrompt) messages.push({ role: "system", content: systemPrompt });
        messages.push({ role: "user", content: safePrompt });

        const body: Record<string, any> = {
          model: candidateModel,
          messages,
          max_tokens: maxTokens,
          temperature,
        };
        if (jsonMode) {
          body.response_format = { type: "json_object" };
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 35000);
        const res = await fetch(`${freellmUrl}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${freellmKey}`,
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        clearTimeout(timer);

        if (res.ok) {
          const data = await res.json();
          const content = data?.choices?.[0]?.message?.content?.trim();
          if (content) return content;
        }
      } catch (err: any) {
        console.warn(`[FreeLLMAPI:${candidateModel}] failed:`, err?.message || err);
      }
    }
  }

  // 2. Fallback to Groq direct if configured
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    try {
      const messages: Array<{ role: string; content: string }> = [];
      if (systemPrompt) messages.push({ role: "system", content: systemPrompt });
      messages.push({ role: "user", content: safePrompt });

      const body: Record<string, any> = {
        model: "llama-3.3-70b-versatile",
        messages,
        max_tokens: maxTokens,
        temperature,
      };
      if (jsonMode) body.response_format = { type: "json_object" };

      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const data = await res.json();
        const content = data?.choices?.[0]?.message?.content?.trim();
        if (content) return content;
      }
    } catch (err: any) {
      console.warn("[Groq Fallback] failed:", err?.message || err);
    }
  }

  // 3. Fallback to Gemini direct
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: geminiKey });
      const combined = systemPrompt ? `${systemPrompt}\n\n${safePrompt}` : safePrompt;
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: combined,
      });
      return response.text?.trim() || null;
    } catch (err: any) {
      console.error("[Gemini Fallback] failed:", err?.message || err);
    }
  }

  return null;
}

export async function checkFreeLLMHealth(): Promise<{
  ok: boolean;
  url: string;
  modelsCount: number;
  sampleModels: string[];
  error?: string;
}> {
  const url = (process.env.FREELLMAPI_URL || "http://localhost:3001/v1").replace(/\/+$/, "");
  const key = process.env.FREELLMAPI_API_KEY || "";
  if (!key) {
    return { ok: false, url, modelsCount: 0, sampleModels: [], error: "FREELLMAPI_API_KEY missing" };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${url}/models`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) {
      return { ok: false, url, modelsCount: 0, sampleModels: [], error: `HTTP ${res.status}` };
    }
    const json = await res.json();
    const ids: string[] = Array.isArray(json?.data) ? json.data.map((m: any) => m.id).filter(Boolean) : [];
    return {
      ok: true,
      url,
      modelsCount: ids.length,
      sampleModels: ids.slice(0, 8),
    };
  } catch (e: any) {
    return { ok: false, url, modelsCount: 0, sampleModels: [], error: e?.message || "Connection failed" };
  }
}
