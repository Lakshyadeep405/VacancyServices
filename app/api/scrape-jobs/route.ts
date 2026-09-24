/**
 * POST /api/scrape-jobs
 * Live job scraper using LinkedIn's public job-guest API.
 * Real-time extraction with updated modern LinkedIn HTML selectors.
 */
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { LiveJob } from "@/lib/types";

const LINKEDIN_SEARCH_URL =
  "https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search";

interface ScrapeJobsRequest {
  query: string;
  location: string;
  jobage?: number; // days: 1, 7, 14, 30
  remote?: "remote" | "hybrid" | "onsite" | "";
  limit?: number;
}

const WORK_MODE_MAP: Record<string, string> = {
  remote: "2",
  hybrid: "3",
  onsite: "1",
};

const AGE_MAP: Record<number, string> = {
  1: "r86400",
  7: "r604800",
  14: "r1209600",
  30: "r2592000",
};

function stripHtml(str: string): string {
  return str.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

// Rotate user agents to reduce LinkedIn detection
const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
];

function getRandomUA(): string {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

interface ScrapeResult {
  jobs: LiveJob[];
  blocked: boolean;
  message?: string;
}

async function scrapeLinkedIn(params: ScrapeJobsRequest): Promise<ScrapeResult> {
  const { query, location, jobage, remote, limit = 20 } = params;

  const searchParams = new URLSearchParams({
    keywords: query,
    location: location,
    start: "0",
  });

  if (jobage && AGE_MAP[jobage]) {
    searchParams.set("f_TPR", AGE_MAP[jobage]);
  }
  if (remote && WORK_MODE_MAP[remote]) {
    searchParams.set("f_WT", WORK_MODE_MAP[remote]);
  }

  const headers = {
    "User-Agent": getRandomUA(),
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    Referer: "https://www.linkedin.com/jobs/search/",
  };

  let html: string;
  try {
    // 10-second timeout — LinkedIn sometimes hangs on blocked IPs
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10_000);

    const res = await fetch(
      `${LINKEDIN_SEARCH_URL}?${searchParams.toString()}`,
      { headers, cache: "no-store", signal: controller.signal }
    );
    clearTimeout(timeoutId);

    if (!res.ok) {
      console.warn(`[scrape-jobs] LinkedIn returned ${res.status}`);
      return {
        jobs: [],
        blocked: true,
        message: `LinkedIn search unavailable (HTTP ${res.status}). Showing curated jobs instead.`,
      };
    }
    html = await res.text();

    // LinkedIn often returns a CAPTCHA/login page (no job cards) when blocking
    if (html.length < 500 || html.includes("authwall") || html.includes("login-form")) {
      console.warn("[scrape-jobs] LinkedIn returned auth-wall or CAPTCHA page");
      return {
        jobs: [],
        blocked: true,
        message: "LinkedIn is requiring login. Showing curated jobs instead.",
      };
    }
  } catch (err: any) {
    const isTimeout = err.name === "AbortError";
    console.error("[scrape-jobs] LinkedIn fetch error:", isTimeout ? "timeout" : err.message);
    return {
      jobs: [],
      blocked: true,
      message: isTimeout
        ? "LinkedIn search timed out. Showing curated jobs instead."
        : "Live job search temporarily unavailable. Showing curated jobs instead.",
    };
  }

  // Split HTML into <li> card blocks or base-card blocks
  const rawCards = html.split(/<li[^>]*>/i).filter((c) => c.includes("jobPosting") || c.includes("base-card"));

  const jobs: LiveJob[] = [];
  for (const card of rawCards.slice(0, limit)) {
    // Extract Job ID
    const idMatch = card.match(/data-entity-urn="urn:li:jobPosting:(\d+)"/i) || card.match(/\/jobs\/view\/.*?(\d{8,})/i);
    const id = idMatch ? idMatch[1] : null;
    if (!id) continue;

    // Extract Title
    const titleMatch = card.match(/<h3[^>]*class="[^"]*base-search-card__title[^"]*"[^>]*>([\s\S]*?)<\/h3>/i) ||
                       card.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
    const title = titleMatch ? stripHtml(titleMatch[1]) : "";

    // Extract Company Name
    const compMatch = card.match(/<h4[^>]*class="[^"]*base-search-card__subtitle[^"]*"[^>]*>([\s\S]*?)<\/h4>/i) ||
                      card.match(/<h4[^>]*>([\s\S]*?)<\/h4>/i);
    const company = compMatch ? stripHtml(compMatch[1]) : "";

    // Extract Location
    const locMatch = card.match(/<span[^>]*class="[^"]*job-search-card__location[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
    const loc = locMatch ? stripHtml(locMatch[1]) : location;

    // Extract Posted Date Text
    const dateMatch = card.match(/<time[^>]*class="[^"]*job-search-card__listdate[^"]*"[^>]*>([\s\S]*?)<\/time>/i) ||
                      card.match(/<time[^>]*>([\s\S]*?)<\/time>/i);
    const postedAgo = dateMatch ? stripHtml(dateMatch[1]) : undefined;

    if (!title) continue;

    jobs.push({
      external_id: id,
      title,
      company: company || "Direct Employer",
      location: loc,
      description: "",
      apply_url: `https://www.linkedin.com/jobs/view/${id}`,
      posted_at: postedAgo,
      source: "linkedin",
    });
  }

  return { jobs, blocked: false };
}


export async function POST(req: Request) {
  // Auth check
  const cookieStore = cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          cookieStore.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          cookieStore.set({ name, value: "", ...options });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as ScrapeJobsRequest;
    if (!body.query || !body.location) {
      return Response.json(
        { error: "query and location are required" },
        { status: 400 }
      );
    }

    const result = await scrapeLinkedIn(body);
    return Response.json({
      success: true,
      jobs: result.jobs,
      count: result.jobs.length,
      blocked: result.blocked,
      message: result.message,
    });
  } catch (err: any) {
    return Response.json(
      { error: err.message || "Scrape failed" },
      { status: 500 }
    );
  }
}
