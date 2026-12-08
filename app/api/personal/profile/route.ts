import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import pdf from "pdf-parse";
import { aiGenerateContent, checkFreeLLMHealth } from "@/lib/ai";
import {
  DATA_DIR,
  getAutopilotSettings,
  getPersonalProfile,
  saveAutopilotSettings,
  savePersonalProfile,
} from "@/lib/personal-store";

export const maxDuration = 60;

export async function GET() {
  const [profile, settings, freellm] = await Promise.all([
    Promise.resolve(getPersonalProfile()),
    Promise.resolve(getAutopilotSettings()),
    checkFreeLLMHealth(),
  ]);
  return NextResponse.json({ success: true, profile, settings, freellm });
}

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";

    // 1. Multipart PDF Resume Upload + AI Structured Extraction
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      if (!file) {
        return NextResponse.json({ error: "Missing PDF resume file" }, { status: 400 });
      }
      if (file.size > 8 * 1024 * 1024) {
        return NextResponse.json({ error: "File exceeds 8MB limit" }, { status: 413 });
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      if (buffer.length < 4 || buffer.toString("utf8", 0, 4) !== "%PDF") {
        return NextResponse.json({ error: "Invalid file: please upload a PDF" }, { status: 415 });
      }

      const parsedPdf = await pdf(buffer);
      const resumeText = (parsedPdf.text || "").trim();
      if (!resumeText) {
        return NextResponse.json({ error: "Could not extract text from PDF" }, { status: 422 });
      }

      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      const baseResumePath = path.join(DATA_DIR, "base_resume.pdf");
      fs.writeFileSync(baseResumePath, buffer);

      const parsePrompt = `Extract a structured candidate Master Profile JSON strictly from this resume text. Do NOT invent anything not present in the resume.

RESUME TEXT:
${resumeText.slice(0, 9000)}

Return ONLY valid JSON:
{
  "name": "<full name>",
  "email": "<email>",
  "phone": "<phone>",
  "location": "<city/state/country>",
  "linkedin_url": "<linkedin url if present else ''>",
  "github_url": "<github url if present else ''>",
  "portfolio_url": "<portfolio url if present else ''>",
  "headline": "<concise professional headline>",
  "summary": "<2-3 sentence summary based on resume>",
  "years_of_experience": <number>,
  "college": "<latest college/university>",
  "cgpa": "<cgpa or percentage if listed else ''>",
  "skills": ["<extracted skills>"],
  "experience": [
    {
      "role": "<job title>",
      "company": "<company name>",
      "location": "<city>",
      "start_date": "<start>",
      "end_date": "<end>",
      "bullets": ["<achievement bullet>"]
    }
  ],
  "projects": [
    {
      "name": "<project name>",
      "tech_stack": ["<tech>"],
      "bullets": ["<detail>"]
    }
  ],
  "education": [
    {
      "degree": "<degree>",
      "institution": "<school/university>",
      "year": "<year range>",
      "score": "<cgpa/percentage>"
    }
  ],
  "certifications": ["<cert>"]
}`;

      const aiRaw = await aiGenerateContent(parsePrompt, {
        systemPrompt: "You extract structured JSON strictly from resume text. Output valid JSON only.",
        jsonMode: true,
        maxTokens: 2800,
      });

      let extracted: Record<string, any> = {};
      if (aiRaw) {
        try {
          const cleaned = aiRaw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
          extracted = JSON.parse(cleaned);
        } catch {
          const m = aiRaw.match(/\{[\s\S]*\}/);
          if (m) {
            try {
              extracted = JSON.parse(m[0]);
            } catch {
              extracted = {};
            }
          }
        }
      }

      const extraCollege = (formData.get("college") as string) || "";
      const extraCgpa = (formData.get("cgpa") as string) || "";
      const extraSkills = (formData.get("skills") as string) || "";
      const extraCities = (formData.get("cities") as string) || "";
      const extraCategories = (formData.get("categories") as string) || "";

      const parsedSkills = Array.isArray(extracted.skills) ? extracted.skills : [];
      const manualSkills = extraSkills
        ? extraSkills.split(",").map((s) => s.trim()).filter(Boolean)
        : [];
      const mergedSkills = Array.from(new Set([...manualSkills, ...parsedSkills]));

      const updatedProfile = savePersonalProfile({
        name: extracted.name || getPersonalProfile().name,
        email: extracted.email || getPersonalProfile().email,
        phone: extracted.phone || getPersonalProfile().phone,
        location: extracted.location || getPersonalProfile().location || "Bhopal, Madhya Pradesh, India",
        linkedin_url: extracted.linkedin_url || getPersonalProfile().linkedin_url,
        github_url: extracted.github_url || getPersonalProfile().github_url,
        portfolio_url: extracted.portfolio_url || getPersonalProfile().portfolio_url,
        headline: extracted.headline || getPersonalProfile().headline,
        summary: extracted.summary || getPersonalProfile().summary,
        years_of_experience: Number(extracted.years_of_experience ?? getPersonalProfile().years_of_experience) || 0,
        college: extraCollege || extracted.college || getPersonalProfile().college,
        cgpa: extraCgpa || extracted.cgpa || getPersonalProfile().cgpa,
        skills: mergedSkills,
        experience: Array.isArray(extracted.experience) ? extracted.experience : getPersonalProfile().experience,
        projects: Array.isArray(extracted.projects) ? extracted.projects : getPersonalProfile().projects,
        education: Array.isArray(extracted.education) ? extracted.education : getPersonalProfile().education,
        certifications: Array.isArray(extracted.certifications) ? extracted.certifications : getPersonalProfile().certifications,
        preferred_cities: extraCities
          ? extraCities.split(",").map((c) => c.trim()).filter(Boolean)
          : getPersonalProfile().preferred_cities,
        preferred_categories: extraCategories
          ? extraCategories.split(",").map((c) => c.trim()).filter(Boolean)
          : getPersonalProfile().preferred_categories,
        resume_text: resumeText,
        resume_pdf_path: "base_resume.pdf",
      });

      return NextResponse.json({ success: true, profile: updatedProfile });
    }

    // 2. JSON update for profile & settings
    const body = await req.json();
    const profile = body.profile ? savePersonalProfile(body.profile) : getPersonalProfile();
    const settings = body.settings ? saveAutopilotSettings(body.settings) : getAutopilotSettings();
    return NextResponse.json({ success: true, profile, settings });
  } catch (err: any) {
    console.error("Personal profile error:", err);
    return NextResponse.json({ error: err?.message || "Failed to update profile" }, { status: 500 });
  }
}
