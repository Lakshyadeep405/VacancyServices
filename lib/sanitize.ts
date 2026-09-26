/**
 * sanitize.ts
 * Utility to sanitize user-supplied text before inserting into AI prompts.
 * Prevents prompt injection attacks where a malicious user embeds
 * instructions inside their resume or job description.
 */

// Known prompt-injection trigger phrases (case-insensitive)
const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/gi,
  /disregard\s+(all\s+)?(previous|prior|above)\s+instructions?/gi,
  /forget\s+(all\s+)?(previous|prior|above)\s+instructions?/gi,
  /you\s+are\s+now\s+(a\s+)?(?:an?\s+)?(?:different|new|another|evil|hacked)/gi,
  /act\s+as\s+(?:if\s+you\s+(?:are|were)\s+)?(?:a\s+)?(?:different|unrestricted|jailbroken)/gi,
  /\bDAN\b/g,                   // "Do Anything Now" jailbreak keyword
  /\bsystem\s+prompt\b/gi,
  /\bprompt\s+injection\b/gi,
];

/**
 * Strip characters and patterns that are commonly used for prompt injection.
 * Safe for use with any user-supplied text (resumes, job descriptions, etc.).
 */
export function sanitizeForPrompt(text: string, maxLength = 4000): string {
  if (!text || typeof text !== "string") return "";

  let sanitized = text
    // Remove null bytes
    .replace(/\0/g, "")
    // Remove control characters except newline, carriage return, tab
    .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    // Strip XML/HTML-like tags that could confuse the model
    .replace(/<[^>]{0,200}>/g, " ")
    // Strip template/code injection markers (use [\s\S] instead of dotAll flag for ES2015 compat)
    .replace(/\{\{[\s\S]*?\}\}/g, "[removed]")
    .replace(/\$\{[\s\S]*?\}/g, "[removed]")
    // Strip markdown code fences that could confuse JSON parsing of responses
    .replace(/^```[^\n]*\n/gm, "")
    .replace(/^```$/gm, "");

  // Remove known injection phrases
  for (const pattern of INJECTION_PATTERNS) {
    sanitized = sanitized.replace(pattern, "[removed]");
  }

  // Collapse excessive whitespace / line breaks (3+ → 2)
  sanitized = sanitized
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{4,}/g, "   ")
    .trim();

  // Truncate to safe max length
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength) + "... [truncated]";
  }

  return sanitized;
}

/**
 * Sanitize an external URL — ensures protocol is strictly http: or https:
 * Prevents javascript: or data: URI execution in window.open or href attributes.
 */
export function sanitizeApplyUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string") return null;
  try {
    const trimmed = url.trim();
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

