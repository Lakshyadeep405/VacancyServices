/**
 * Fit evaluation engine — ported from MadsLorentzen/ai-job-search rubric.
 * 5 dimensions: core skills, seniority alignment, domain relevance,
 * growth potential, culture signal.
 */

import type { FitReport, FitDimension } from './types';

// ─────────────────────────────────────────────
//  Prompt builders
// ─────────────────────────────────────────────

export function buildFitEvaluationPrompt(
  resumeText: string,
  jobTitle: string,
  jobDescription: string,
  skillsRequired: string[],
  experienceRequired: string
): string {
  return `You are a professional job-fit analyst. Evaluate this candidate for this role using a structured rubric.

CANDIDATE RESUME (first 3000 chars):
${resumeText.substring(0, 3000)}

JOB TITLE: ${jobTitle}
JOB DESCRIPTION (first 2000 chars):
${jobDescription.substring(0, 2000)}
SKILLS REQUIRED: ${skillsRequired.join(', ')}
EXPERIENCE REQUIRED: ${experienceRequired || 'Not specified'}

Evaluate across these 5 dimensions and return ONLY valid JSON (no markdown, no code fences):

{
  "overall_score": <integer 0-100>,
  "recommendation": <"strong_apply"|"apply"|"maybe"|"skip">,
  "dimensions": {
    "core_skills": {
      "name": "Core Skills Match",
      "score": <integer 0-40>,
      "max_score": 40,
      "explanation": "<1-2 sentences>"
    },
    "seniority_alignment": {
      "name": "Seniority Alignment",
      "score": <integer 0-20>,
      "max_score": 20,
      "explanation": "<1-2 sentences>"
    },
    "domain_relevance": {
      "name": "Domain / Industry Relevance",
      "score": <integer 0-20>,
      "max_score": 20,
      "explanation": "<1-2 sentences>"
    },
    "growth_potential": {
      "name": "Growth Potential",
      "score": <integer 0-10>,
      "max_score": 10,
      "explanation": "<1-2 sentences>"
    },
    "culture_signal": {
      "name": "Culture & Soft Skills Signal",
      "score": <integer 0-10>,
      "max_score": 10,
      "explanation": "<1-2 sentences>"
    }
  },
  "red_flags": ["<string>", ...],
  "tailoring_hints": ["<actionable suggestion>", ...],
  "one_line_summary": "<max 120 chars>"
}

Rules:
- overall_score should equal the sum of all dimension scores
- red_flags: list genuine blockers (missing hard requirement, location mismatch, etc). Empty array if none.
- tailoring_hints: 2-4 specific, actionable suggestions to improve the application
- recommendation mapping: 80+ = strong_apply, 60-79 = apply, 40-59 = maybe, <40 = skip`;
}

// ─────────────────────────────────────────────
//  Response parser
// ─────────────────────────────────────────────

export function parseFitReportResponse(raw: string): FitReport | null {
  try {
    let cleaned = raw.trim();
    // Strip markdown code fences if present
    if (cleaned.includes('```')) {
      const parts = cleaned.split('```');
      cleaned = parts[1] || parts[0];
      if (cleaned.startsWith('json')) cleaned = cleaned.slice(4);
    }
    const parsed = JSON.parse(cleaned.trim());
    // Validate required fields
    if (
      typeof parsed.overall_score !== 'number' ||
      !parsed.dimensions ||
      !parsed.recommendation
    ) {
      return null;
    }
    return parsed as FitReport;
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────
//  Keyword-based fallback (no AI)
// ─────────────────────────────────────────────

export function buildKeywordFallbackReport(
  resumeText: string,
  skillsRequired: string[],
  experienceRequired: string
): FitReport {
  const resumeLower = resumeText.toLowerCase();
  const matched = skillsRequired.filter(s => resumeLower.includes(s.toLowerCase()));
  const missing = skillsRequired.filter(s => !resumeLower.includes(s.toLowerCase()));

  const coreScore = skillsRequired.length > 0
    ? Math.round((matched.length / skillsRequired.length) * 40)
    : 20;

  // Simple seniority heuristic
  const seniorityScore = (() => {
    if (!experienceRequired) return 10;
    const yearsMatch = experienceRequired.match(/(\d+)/);
    const required = yearsMatch ? parseInt(yearsMatch[1]) : 0;
    const hasEnough = required <= 3
      ? resumeLower.includes('intern') || resumeLower.includes('junior') || true
      : resumeLower.includes('senior') || resumeLower.includes('lead') || resumeLower.includes('manager');
    return hasEnough ? 15 : 8;
  })();

  const overall = coreScore + seniorityScore + 10 + 5 + 5;

  const makeDim = (name: string, score: number, max: number, explanation: string): FitDimension => ({
    name, score, max_score: max, explanation
  });

  return {
    overall_score: Math.min(overall, 100),
    recommendation: overall >= 80 ? 'strong_apply' : overall >= 60 ? 'apply' : overall >= 40 ? 'maybe' : 'skip',
    dimensions: {
      core_skills: makeDim('Core Skills Match', coreScore, 40, `Matched ${matched.length} of ${skillsRequired.length} required skills: ${matched.slice(0, 3).join(', ')}${matched.length > 3 ? '...' : ''}`),
      seniority_alignment: makeDim('Seniority Alignment', seniorityScore, 20, 'Estimated from resume keywords and experience requirement.'),
      domain_relevance: makeDim('Domain / Industry Relevance', 10, 20, 'Estimated — AI unavailable for full analysis.'),
      growth_potential: makeDim('Growth Potential', 5, 10, 'Unable to assess without AI analysis.'),
      culture_signal: makeDim('Culture & Soft Skills Signal', 5, 10, 'Unable to assess without AI analysis.'),
    },
    red_flags: missing.length > 0 ? [`Missing skills: ${missing.slice(0, 5).join(', ')}`] : [],
    tailoring_hints: [
      `Emphasize your experience with: ${matched.slice(0, 3).join(', ')}`,
      missing.length > 0 ? `Consider learning: ${missing.slice(0, 2).join(', ')}` : 'Your skill set looks well-aligned.',
    ].filter(Boolean),
    one_line_summary: `Keyword match: ${matched.length}/${skillsRequired.length} skills found in resume.`,
  };
}

// ─────────────────────────────────────────────
//  Recommendation label helpers
// ─────────────────────────────────────────────

export function getRecommendationLabel(rec: FitReport['recommendation']): string {
  switch (rec) {
    case 'strong_apply': return '🟢 Strong Apply';
    case 'apply': return '🟡 Apply';
    case 'maybe': return '🟠 Maybe';
    case 'skip': return '🔴 Skip';
  }
}

export function getRecommendationColor(rec: FitReport['recommendation']): string {
  switch (rec) {
    case 'strong_apply': return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    case 'apply': return 'text-blue-600 bg-blue-50 border-blue-200';
    case 'maybe': return 'text-amber-600 bg-amber-50 border-amber-200';
    case 'skip': return 'text-red-600 bg-red-50 border-red-200';
  }
}
