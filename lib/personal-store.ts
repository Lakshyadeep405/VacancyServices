import fs from "fs";
import path from "path";
import crypto from "crypto";

export const DATA_DIR = path.join(process.cwd(), "data");
export const RESUMES_DIR = path.join(DATA_DIR, "resumes");
export const SCREENSHOTS_DIR = path.join(DATA_DIR, "screenshots");

const PROFILE_FILE = path.join(DATA_DIR, "profile.json");
const SETTINGS_FILE = path.join(DATA_DIR, "settings.json");
const JOBS_FILE = path.join(DATA_DIR, "jobs.json");
const APPLICATIONS_FILE = path.join(DATA_DIR, "applications.json");
const SAVED_JOBS_FILE = path.join(DATA_DIR, "saved_jobs.json");
const STATE_FILE = path.join(DATA_DIR, "autopilot_state.json");
const LOG_FILE = path.join(DATA_DIR, "autopilot.log");
const SEED_BHOPAL_FILE = path.join(process.cwd(), "crawler", "bhopal_jobs.json");

export interface ExperienceItem {
  role: string;
  company: string;
  location?: string;
  start_date?: string;
  end_date?: string;
  bullets: string[];
}

export interface ProjectItem {
  name: string;
  tech_stack: string[];
  link?: string;
  bullets: string[];
}

export interface EducationItem {
  degree: string;
  institution: string;
  year?: string;
  score?: string;
}

export interface PersonalProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin_url: string;
  github_url: string;
  portfolio_url: string;
  headline: string;
  summary: string;
  years_of_experience: number;
  college: string;
  cgpa: string;
  skills: string[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  education: EducationItem[];
  certifications: string[];
  languages: string[];
  preferred_cities: string[];
  preferred_categories: string[];
  resume_text: string;
  resume_pdf_path: string;
  answers_bank: {
    current_ctc: string;
    expected_ctc: string;
    notice_period: string;
    willing_to_relocate: string;
    work_authorization: string;
    gender: string;
    availability: string;
    custom_qa: Record<string, string>;
  };
  updated_at?: string;
}

export interface AutopilotSettings {
  target_location: string;
  include_remote: boolean;
  target_roles: string[];
  exclude_bpo_calling_chat: boolean;
  min_match_score: number;
  max_applications_per_run: number;
  auto_submit: boolean;
  headless_browser: boolean;
  crawl_fresh_before_apply: boolean;
  sources: string[];
  generate_cover_letter: boolean;
}

export const DEFAULT_PROFILE: PersonalProfile = {
  id: "personal-user",
  name: "",
  email: "",
  phone: "",
  location: "Bhopal, Madhya Pradesh, India",
  linkedin_url: "",
  github_url: "",
  portfolio_url: "",
  headline: "",
  summary: "",
  years_of_experience: 0,
  college: "",
  cgpa: "",
  skills: [],
  experience: [],
  projects: [],
  education: [],
  certifications: [],
  languages: ["English", "Hindi"],
  preferred_cities: ["Bhopal", "Remote"],
  preferred_categories: [],
  resume_text: "",
  resume_pdf_path: "",
  answers_bank: {
    current_ctc: "0",
    expected_ctc: "Negotiable",
    notice_period: "Immediate",
    willing_to_relocate: "Yes",
    work_authorization: "Authorized to work in India without sponsorship",
    gender: "Prefer not to say",
    availability: "Immediately available",
    custom_qa: {},
  },
};

export const DEFAULT_SETTINGS: AutopilotSettings = {
  target_location: "Bhopal",
  include_remote: true,
  target_roles: [],
  exclude_bpo_calling_chat: true,
  min_match_score: 55,
  max_applications_per_run: 5,
  auto_submit: false,
  headless_browser: false,
  crawl_fresh_before_apply: false,
  sources: ["internshala", "linkedin"],
  generate_cover_letter: true,
};

export const DEFAULT_STATE = {
  running: false,
  pid: null as number | null,
  phase: "idle",
  started_at: null as string | null,
  finished_at: null as string | null,
  current_job: "",
  progress: {
    total_jobs: 0,
    jd_fetched: 0,
    scored: 0,
    qualified: 0,
    resumes_built: 0,
    applied: 0,
    ready_to_submit: 0,
    blocked: 0,
    failed: 0,
  },
  last_error: "",
};

function ensureDirs() {
  for (const dir of [DATA_DIR, RESUMES_DIR, SCREENSHOTS_DIR]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

function readJson<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
  } catch {
    return fallback;
  }
}

function writeJson(filePath: string, data: unknown) {
  ensureDirs();
  const tmp = `${filePath}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf-8");
  fs.renameSync(tmp, filePath);
}

export function makeJobId(applyUrl: string, title = "", company = ""): string {
  const key = (applyUrl || `${title}::${company}`).trim().toLowerCase();
  return "job-" + crypto.createHash("sha1").update(key).digest("hex").slice(0, 12);
}

export function isPersonalMode(): boolean {
  return process.env.PERSONAL_MODE !== "false";
}

export function getPersonalProfile(): PersonalProfile {
  ensureDirs();
  const stored = readJson<Partial<PersonalProfile>>(PROFILE_FILE, {});
  return {
    ...DEFAULT_PROFILE,
    ...stored,
    answers_bank: {
      ...DEFAULT_PROFILE.answers_bank,
      ...(stored.answers_bank || {}),
    },
  };
}

export function savePersonalProfile(update: Partial<PersonalProfile>): PersonalProfile {
  const current = getPersonalProfile();
  const merged: PersonalProfile = {
    ...current,
    ...update,
    id: "personal-user",
    answers_bank: {
      ...current.answers_bank,
      ...(update.answers_bank || {}),
    },
    updated_at: new Date().toISOString(),
  };
  writeJson(PROFILE_FILE, merged);
  return merged;
}

export function getAutopilotSettings(): AutopilotSettings {
  ensureDirs();
  const stored = readJson<Partial<AutopilotSettings>>(SETTINGS_FILE, {});
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    exclude_bpo_calling_chat: true,
  };
}

export function saveAutopilotSettings(update: Partial<AutopilotSettings>): AutopilotSettings {
  const merged: AutopilotSettings = {
    ...getAutopilotSettings(),
    ...update,
    exclude_bpo_calling_chat: true,
  };
  writeJson(SETTINGS_FILE, merged);
  return merged;
}

export function getLocalJobs(): any[] {
  ensureDirs();
  if (fs.existsSync(JOBS_FILE)) {
    const list = readJson<any[]>(JOBS_FILE, []);
    if (Array.isArray(list)) return list;
  }
  if (fs.existsSync(SEED_BHOPAL_FILE)) {
    const raw = readJson<any[]>(SEED_BHOPAL_FILE, []);
    const seen = new Set<string>();
    const seeded: any[] = [];
    raw.forEach((item, idx) => {
      const id = item.id || makeJobId(item.apply_url || "", item.title || "", item.company || "");
      if (seen.has(id)) return;
      seen.add(id);
      seeded.push({
        id,
        legacy_id: `bhopal-${idx}`,
        title: item.title || "",
        company: item.company || "",
        city: item.city || "Bhopal",
        description: item.description || "",
        skills_required: item.skills_required || [],
        experience_required: item.experience_required || "",
        salary_range: item.salary_range || "",
        apply_url: item.apply_url || "",
        source: item.source || "crawled",
        source_type: item.source_type || "crawled",
        job_type: item.job_type || "job",
        employment_type: item.employment_type || "Full-time",
        category: item.category || "Other",
        is_active: item.is_active !== false,
        created_at: item.created_at || new Date().toISOString(),
      });
    });
    writeJson(JOBS_FILE, seeded);
    return seeded;
  }
  return [];
}

export function saveLocalJobs(jobs: any[]): void {
  writeJson(JOBS_FILE, jobs);
}

export function findLocalJobById(id: string): any | null {
  const jobs = getLocalJobs();
  return jobs.find((j) => j.id === id || j.legacy_id === id) || null;
}

export function updateLocalJob(id: string, patch: Record<string, any>): any | null {
  const jobs = getLocalJobs();
  const idx = jobs.findIndex((j) => j.id === id || j.legacy_id === id);
  if (idx === -1) return null;
  jobs[idx] = { ...jobs[idx], ...patch };
  saveLocalJobs(jobs);
  return jobs[idx];
}

export function getLocalApplications(): any[] {
  ensureDirs();
  return readJson<any[]>(APPLICATIONS_FILE, []);
}

export function upsertLocalApplication(record: Record<string, any>): any {
  const apps = getLocalApplications();
  const now = new Date().toISOString();
  const idx = apps.findIndex(
    (a) =>
      (record.id && a.id === record.id) ||
      (record.job_id && a.job_id === record.job_id) ||
      (record.apply_url && a.apply_url === record.apply_url)
  );
  let saved: any;
  if (idx !== -1) {
    saved = { ...apps[idx], ...record, updated_at: now };
    apps[idx] = saved;
  } else {
    const id =
      record.id ||
      "app-" +
        crypto
          .createHash("sha1")
          .update(record.job_id || record.apply_url || now)
          .digest("hex")
          .slice(0, 10);
    saved = {
      id,
      applied_at: record.applied_at || now,
      updated_at: now,
      ...record,
    };
    apps.unshift(saved);
  }
  writeJson(APPLICATIONS_FILE, apps);
  return saved;
}

export function getSavedJobIdsLocal(): string[] {
  return readJson<string[]>(SAVED_JOBS_FILE, []);
}

export function toggleSavedJobLocal(jobId: string, action: "save" | "unsave"): string[] {
  const current = new Set(getSavedJobIdsLocal());
  if (action === "save") current.add(jobId);
  else current.delete(jobId);
  const next = Array.from(current);
  writeJson(SAVED_JOBS_FILE, next);
  return next;
}

export function getAutopilotState() {
  ensureDirs();
  const stored = readJson<any>(STATE_FILE, {});
  const merged = {
    ...DEFAULT_STATE,
    ...stored,
    progress: { ...DEFAULT_STATE.progress, ...(stored.progress || {}) },
  };
  // Check if tracked PID is actually alive
  if (merged.running && merged.pid) {
    try {
      process.kill(merged.pid, 0);
    } catch {
      merged.running = false;
      if (merged.phase !== "done" && merged.phase !== "error" && merged.phase !== "stopped") {
        merged.phase = "stopped";
      }
      writeJson(STATE_FILE, merged);
    }
  }
  return merged;
}

export function saveAutopilotState(patch: Record<string, any>) {
  const next = { ...getAutopilotState(), ...patch };
  writeJson(STATE_FILE, next);
  return next;
}

export function readAutopilotLogs(limitLines = 150): string[] {
  try {
    if (!fs.existsSync(LOG_FILE)) return [];
    const lines = fs.readFileSync(LOG_FILE, "utf-8").split(/\r?\n/).filter(Boolean);
    return lines.slice(-limitLines);
  } catch {
    return [];
  }
}
