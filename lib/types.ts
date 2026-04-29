/**
 * core database types and interfaces for Jobtrue.ai
 */

export type UserRole = 'candidate' | 'recruiter';
export type ApplicationStatus = 'applied' | 'shortlisted' | 'rejected' | 'hired';
export type JobSourceType = 'crawled' | 'manual' | 'recruiter';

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
  // Recruiter fields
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
