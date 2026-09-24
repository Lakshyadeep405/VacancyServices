/**
 * Cover letter generation helpers — drafter → reviewer pipeline
 * Ported from MadsLorentzen/ai-job-search apply workflow.
 */

import type { CoverLetter, ResumeTailoringResult } from './types';


// ─────────────────────────────────────────────
//  DRAFTER prompt
// ─────────────────────────────────────────────

export function buildDrafterPrompt(
  candidateName: string,
  resumeText: string,
  jobTitle: string,
  company: string,
  jobDescription: string,
  tailoringHints: string[]
): string {
  return `You are an expert cover letter writer. Write a compelling, specific, and tailored cover letter.

CANDIDATE INFO:
Name: ${candidateName}
Resume (first 2500 chars): ${resumeText.substring(0, 2500)}

TARGET ROLE:
Title: ${jobTitle}
Company: ${company}
Job Description (first 2000 chars): ${jobDescription.substring(0, 2000)}

TAILORING HINTS (incorporate these):
${tailoringHints.map((h, i) => `${i + 1}. ${h}`).join('\n')}

COVER LETTER RULES:
- 3 paragraphs: opening hook, core value proposition (3 specific examples), forward-looking close
- NO generic phrases like "I am excited to apply" or "I believe I would be a great fit"
- Each example must be concrete and verifiable from the resume
- Total length: 250-350 words
- Professional but warm tone
- End with a specific ask

Write ONLY the cover letter body (no "Dear Hiring Manager" salutation, no headers). Start directly with the opening sentence.`;
}

// ─────────────────────────────────────────────
//  REVIEWER prompt
// ─────────────────────────────────────────────

export function buildReviewerPrompt(
  draft: string,
  jobTitle: string,
  company: string,
  redFlags: string[]
): string {
  return `You are a senior hiring manager reviewing a cover letter. Provide specific, actionable critique.

COVER LETTER TO REVIEW:
${draft}

ROLE: ${jobTitle} at ${company}
KNOWN RED FLAGS FROM EVALUATION: ${redFlags.length > 0 ? redFlags.join('; ') : 'None'}

Evaluate and return ONLY valid JSON (no markdown):
{
  "score": <integer 1-10>,
  "strengths": ["<strength>", ...],
  "weaknesses": ["<specific issue>", ...],
  "revisions": ["<specific rewrite instruction>", ...],
  "overall_feedback": "<2-3 sentence verdict>"
}

Critique focus areas:
1. Specificity — are examples concrete or vague?
2. Fit — does it address the role's actual requirements?
3. Red flags — does it address any known gaps or red flags?
4. Tone — professional but not robotic?
5. Hook — does the opening compel reading?`;
}

// ─────────────────────────────────────────────
//  REVISER prompt
// ─────────────────────────────────────────────

export function buildReviserPrompt(
  draft: string,
  reviewerFeedback: string,
  revisions: string[]
): string {
  return `You are revising a cover letter based on expert feedback. Apply ALL revisions precisely.

ORIGINAL DRAFT:
${draft}

REVIEWER FEEDBACK:
${reviewerFeedback}

SPECIFIC REVISIONS TO APPLY:
${revisions.map((r, i) => `${i + 1}. ${r}`).join('\n')}

Write the revised cover letter. Apply every revision. Maintain the 250-350 word target.
Return ONLY the cover letter body text with no headers or meta-commentary.`;
}

// ─────────────────────────────────────────────
//  Resume tailoring prompt
// ─────────────────────────────────────────────

export function buildResumeTailoringPrompt(
  resumeText: string,
  jobTitle: string,
  jobDescription: string,
  skillsRequired: string[]
): string {
  return `You are a resume optimization expert. Analyze this resume against the job and provide tailoring suggestions.

RESUME (first 3000 chars): ${resumeText.substring(0, 3000)}
JOB TITLE: ${jobTitle}
JOB DESCRIPTION (first 1500 chars): ${jobDescription.substring(0, 1500)}
REQUIRED SKILLS: ${skillsRequired.join(', ')}

Return ONLY valid JSON (no markdown, no code fences):
{
  "skills_to_emphasize": ["<skill already in resume to highlight more>", ...],
  "skills_to_add": ["<skill missing that candidate could credibly add if they have it>", ...],
  "sections_to_reorder": ["<instruction like: Move Projects section above Experience>", ...],
  "bullet_suggestions": ["<specific rewrite: Change 'Worked on backend' to 'Built REST API handling 50K daily requests'>", ...],
  "keywords_to_include": ["<ATS keyword from job description not in resume>", ...]
}

Provide 3-5 items per category. Be specific and actionable.`;
}

// ─────────────────────────────────────────────
//  Response parsers
// ─────────────────────────────────────────────

export function parseReviewerResponse(raw: string): {
  score: number;
  strengths: string[];
  weaknesses: string[];
  revisions: string[];
  overall_feedback: string;
} | null {
  try {
    let cleaned = raw.trim();
    if (cleaned.includes('```')) {
      const parts = cleaned.split('```');
      cleaned = parts[1] || parts[0];
      if (cleaned.startsWith('json')) cleaned = cleaned.slice(4);
    }
    return JSON.parse(cleaned.trim());
  } catch {
    return null;
  }
}

export function parseResumeTailoringResponse(raw: string): ResumeTailoringResult | null {
  try {
    let cleaned = raw.trim();
    if (cleaned.includes('```')) {
      const parts = cleaned.split('```');
      cleaned = parts[1] || parts[0];
      if (cleaned.startsWith('json')) cleaned = cleaned.slice(4);
    }
    return JSON.parse(cleaned.trim());
  } catch {
    return null;
  }
}
