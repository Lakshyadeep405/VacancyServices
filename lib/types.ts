/**
 * core database types and interfaces for VacancyServices
 */

export type UserRole = 'candidate' | 'recruiter';
export type ApplicationStatus = 'applied' | 'shortlisted' | 'rejected' | 'hired';
export type JobSourceType = 'crawled' | 'manual' | 'recruiter' | 'live_search';
export type JobType = 'job' | 'internship';

/**
 * Application pipeline stage for kanban tracker
 */
export type ApplicationStage =
  | 'saved'
  | 'evaluating'
  | 'cover_letter_ready'
  | 'applied'
  | 'interviewing'
  | 'offered'
  | 'rejected'
  | 'no_response';

/**
 * 5-dimension fit evaluation rubric (from MadsLorentzen/ai-job-search)
 */
export interface FitDimension {
  name: string;
  score: number; // 0-100
  max_score: number;
  explanation: string;
}

export interface FitReport {
  overall_score: number; // 0-100
  recommendation: 'strong_apply' | 'apply' | 'maybe' | 'skip';
  dimensions: {
    core_skills: FitDimension;
    seniority_alignment: FitDimension;
    domain_relevance: FitDimension;
    growth_potential: FitDimension;
    culture_signal: FitDimension;
  };
  red_flags: string[];
  tailoring_hints: string[];
  one_line_summary: string;
}

/**
 * Cover letter with drafter → reviewer pipeline
 */
export interface CoverLetter {
  id?: string;
  candidate_id: string;
  job_id: string;
  draft_text: string;
  reviewer_feedback: string;
  final_text: string;
  created_at?: string;
}

/**
 * Resume tailoring suggestions
 */
export interface ResumeTailoring {
  skills_to_emphasize: string[];
  skills_to_add: string[];
  sections_to_reorder: string[];
  bullet_suggestions: string[];
  keywords_to_include: string[];
}

/**
 * Interview prep for a specific application
 */
export interface InterviewQuestion {
  question: string;
  type: 'behavioral' | 'technical' | 'situational';
  framework?: string; // e.g. "Use STAR method"
  answer_guidance: string;
}

export interface InterviewPrep {
  id?: string;
  application_id: string;
  behavioral_questions: InterviewQuestion[];
  technical_questions: InterviewQuestion[];
  your_best_angle: string;
  salary_negotiation_tips: string;
  company_briefing: string;
  created_at?: string;
}

/**
 * Company research summary
 */
export interface CompanyResearch {
  company_name: string;
  overview: string;
  culture_signals: string[];
  tech_stack: string[];
  interview_process: string;
  recent_news: string;
  glassdoor_rating?: number | null;
  size_estimate?: string | null;
  created_at?: string;
}

/**
 * Salary insight
 */
export interface SalaryData {
  role: string;
  location: string;
  experience_level: string;
  min_salary: number;
  max_salary: number;
  median_salary: number;
  currency: string;
  source_note: string;
}

/**
 * Live scraped job (from LinkedIn / external sources)
 */
export interface LiveJob {
  external_id: string;
  title: string;
  company: string;
  location: string;
  description: string;
  apply_url: string;
  posted_at?: string;
  job_type?: JobType | string | null;
  employment_type?: string;
  work_mode?: string; // 'remote' | 'hybrid' | 'onsite'
  source: 'linkedin' | 'indeed' | 'naukri' | 'other';
}

/**
 * Tracker application — an enriched job_applications row
 */
export interface TrackerApplication {
  id: string;
  candidate_id: string;
  job_id: string;
  stage: ApplicationStage;
  applied_at?: string;
  cover_letter_text?: string | null;
  interview_notes?: string | null;
  outcome?: string | null;
  outcome_date?: string | null;
  fit_score?: number | null;
  job?: Job;
}


export interface User {
  id: string; // uuid
  email: string;
  role: UserRole;
  created_at: string;
}

export interface Candidate {
  id: string;
  user_id: string;
  resume_url: string | null;
  resume_text: string | null;
  skills: string[] | null;
  college: string | null;
  cgpa: number | null;
  city: string | null;
  experience_level: string | null;
  preferred_cities: string[] | null;
  preferred_categories: string[] | null;
  created_at: string;
}

export interface Recruiter {
  id: string;
  user_id: string;
  company_name: string;
  company_logo?: string | null;
  company_website?: string | null;
  company_size?: string | null;
  industry?: string | null;
  description?: string | null;
  verified: boolean;
  created_at: string;
}

export interface Job {
  id: string;
  recruiter_id: string | null;
  title: string;
  company: string;
  city: string | null;
  state: string | null;
  category: string | null;
  description: string | null;
  skills_required: string[] | null;
  experience_required: string | null;
  salary_range: string | null;
  apply_url: string | null;
  source_url: string | null;
  source_type: JobSourceType | null;
  is_active: boolean;
  crawled_at: string;
  created_at: string;
  // Recruiter & Listing fields
  job_type?: JobType | string | null;
  is_manual_post?: boolean;
  employment_type?: string | null;
  work_mode?: string | null;
  application_deadline?: string | null;
  applicant_count?: number;
}

export interface MatchScore {
  id?: string;
  candidate_id?: string;
  job_id?: string;
  score: number;
  matched_skills: string[] | null;
  missing_skills: string[] | null;
  one_line_reason: string | null;
  computed_at?: string;
}

export interface JobApplication {
  id: string;
  candidate_id: string;
  job_id: string;
  recruiter_id: string;
  status: 'applied' | 'shortlisted' | 'rejected' | 'in_review' | 'hired';
  applied_at: string;
  notes?: string | null;
}

// Keep the old Application type for compatibility if needed, but promote JobApplication
export interface Application {
  id: string;
  candidate_id: string;
  job_id: string;
  status: ApplicationStatus;
  applied_at: string;
}

// ─────────────────────────────────────────────
// Phase 2 — Enhanced Fit Evaluation
// ─────────────────────────────────────────────

export interface FitDimension {
  name: string;
  score: number;         // raw points earned
  max_score: number;     // max points for this dimension
  explanation: string;
}

export interface FitDimensionMap {
  core_skills: FitDimension;
  seniority_alignment: FitDimension;
  domain_relevance: FitDimension;
  growth_potential: FitDimension;
  culture_signal: FitDimension;
}

export interface FitReport {
  overall_score: number;   // 0–100 (sum of dimension scores)
  recommendation: 'strong_apply' | 'apply' | 'maybe' | 'skip';
  dimensions: FitDimensionMap;
  red_flags: string[];
  tailoring_hints: string[];
  one_line_summary: string;
}

// ─────────────────────────────────────────────
// Phase 3 — Cover Letter & CV Tailoring
// ─────────────────────────────────────────────

export interface CoverLetter {
  id?: string;
  candidate_id: string;
  job_id: string;
  draft_text: string;
  review_notes: string;
  final_text: string;
  created_at?: string;
}

/** @deprecated Use ResumeTailoring directly. Kept for backward compat. */
export interface ResumeTailoringResult {
  bullet_suggestions: string[];
  skills_to_emphasize: string[];   // was: skills_to_emphasise (typo fixed)
  skills_to_add: string[];
  sections_to_reorder: string[];
  keywords_to_include: string[];   // was: keywords_to_add
}

// ─────────────────────────────────────────────
// Phase 4 — Application Tracker
// ─────────────────────────────────────────────

// NOTE: ApplicationStage is defined once at the top of this file.

export interface TrackedApplication {
  id: string;
  candidate_id: string;
  job_id: string;
  stage: ApplicationStage;
  cover_letter_text: string | null;
  interview_notes: string | null;
  outcome: string | null;
  outcome_date: string | null;
  applied_at: string;
  updated_at: string;
  // joined
  job?: Job;
  fit_score?: number;
}

// ─────────────────────────────────────────────
// Phase 5 — Interview Prep (duplicate removed — see definitions above)
// ─────────────────────────────────────────────

// ─────────────────────────────────────────────
// Phase 6 — Company Research & Salary
// ─────────────────────────────────────────────

// CompanyResearch is defined above — duplicate removed.

export interface SalaryData {
  role: string;
  location: string;
  experience_level: string;
  min_salary: number;
  max_salary: number;
  median_salary: number;
  currency: string;
  source_note: string;
}

// ─────────────────────────────────────────────
// Phase 1 — Live Job Scraper (live search result)
// ─────────────────────────────────────────────

export interface LiveJobResult {
  external_id: string;
  title: string;
  company: string;
  location: string;
  description: string;
  apply_url: string;
  posted_at: string | null;
  source: 'linkedin' | 'indeed' | 'naukri';
  salary_range?: string | null;
  employment_type?: string | null;
}

export interface FailedCrawl {
  id: string;
  company: string | null;
  url: string | null;
  reason: string | null;
  failed_at: string;
  resolved: boolean;
}

/**
 * Joined types for frontend usage
 */

export interface JobWithMatchScore extends Job {
  user_match?: MatchScore;
}

export interface RecruiterJobWithApplicationsCount extends Job {
  applications_count: number;
}

export interface CandidateProfile {
  user: User;
  candidate: Candidate;
}

export interface ApplicationWithDetails extends JobApplication {
  candidate: Candidate & { email: string; full_name: string };
  job: Job;
  match_score?: MatchScore | null;
}
