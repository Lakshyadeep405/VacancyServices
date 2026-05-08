import { NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import pdf from "pdf-parse";

// Increase max payload size limit to accommodate large PDFs (Next.js 14 route handlers)
export const maxDuration = 60; // 60 seconds

// Simple in-memory rate limiter (userId -> last upload timestamp)
const uploadRateLimit = new Map<string, number>();
const RATE_LIMIT_MS = 60 * 1000; // 1 minute per user

export async function POST(request: Request) {
  try {
    const cookieStore = cookies();
    
    // We use the regular SSR client ONLY to verify the user's session safely
    const supabaseSessionClient = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    const { data: { user } } = await supabaseSessionClient.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const college = formData.get("college") as string;
    const cgpa = formData.get("cgpa") as string;
    const skills = formData.get("skills") as string;
    const cities = formData.get("cities") as string;
    const categories = formData.get("categories") as string;

    if (!file) {
      return NextResponse.json({ error: "Missing resume file" }, { status: 400 });
    }

    // Rate Limiting check
    const lastUpload = uploadRateLimit.get(user.id);
    if (lastUpload && Date.now() - lastUpload < RATE_LIMIT_MS) {
      return NextResponse.json({ error: "Please wait 60 seconds before uploading again." }, { status: 429 });
    }
    uploadRateLimit.set(user.id, Date.now());

    // File size limit (5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "File too large. Maximum 5MB allowed." }, { status: 413 });
    }

    // Convert PDF File to Node Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Verify PDF Magic Bytes (%PDF-)
    if (buffer.length < 4 || buffer.toString('utf8', 0, 4) !== '%PDF') {
      return NextResponse.json({ error: "Invalid file format. Please upload a real PDF file." }, { status: 415 });
    }

    // Extract text from the PDF buffer using pdf-parse
    let resumeText = "";
    try {
      const pdfData = await pdf(buffer);
      resumeText = pdfData.text;
    } catch (parseError) {
      console.error("PDF Parsing error:", parseError);
      return NextResponse.json({ error: "Failed to read the PDF. Please try a different format." }, { status: 422 });
    }

    // We must use the SERVICE_ROLE_KEY to bypass RLS during the onboarding insert
    // and storage upload (in case the storage policies are restricted)
    const supabaseAdminUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    
    if (!supabaseServiceRoleKey) {
       console.error("Missing SUPABASE_SERVICE_ROLE_KEY");
       return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
    }

    const supabaseAdmin = createClient(supabaseAdminUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Generate unique storage path
    const timestamp = Date.now();
    const fileName = `${user.id}/${timestamp}.pdf`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from("resumes")
      .upload(fileName, buffer, {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadError) {
      console.error("Storage upload error:", uploadError);
      throw new Error("Failed to upload the resume document. Check that the 'resumes' bucket exists.");
    }

    // Retrieve the public URL for the newly uploaded resume
    const { data: publicUrlData } = supabaseAdmin.storage
      .from("resumes")
      .getPublicUrl(fileName);

    // Format array fields
    const skillsArray = skills ? skills.split(",").map(s => s.trim()).filter(Boolean) : [];
    const citiesArray = cities ? cities.split(",").map(s => s.trim()).filter(Boolean) : [];
    const categoriesArray = categories ? categories.split(",").map(s => s.trim()).filter(Boolean) : [];

    // Ensure the user record exists in public.users (FK constraint for candidates)
    await supabaseAdmin.from("users").upsert({
      id: user.id,
      email: user.email,
      role: user.user_metadata?.role || "candidate",
    }, { onConflict: "id" });

    // Check if candidate already exists to avoid duplicates
    const { data: existingCand } = await supabaseAdmin
      .from("candidates")
      .select("id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    let insertData, dbError;
    
    if (existingCand) {
      // Update existing
      // Delete old match scores because the resume has changed
      await supabaseAdmin
        .from("match_scores")
        .delete()
        .eq("candidate_id", existingCand.id);

      const result = await supabaseAdmin
        .from("candidates")
        .update({
          resume_url: publicUrlData.publicUrl,
          resume_text: resumeText,
          college: college || null,
          cgpa: cgpa ? parseFloat(cgpa) : null,
          resume_skills: skillsArray,
          preferred_cities: citiesArray,
          preferred_categories: categoriesArray,
        })
        .eq("id", existingCand.id)
        .select("id")
        .single();
      insertData = result.data;
      dbError = result.error;
    } else {
      // Insert new
      const result = await supabaseAdmin
        .from("candidates")
        .insert({
          user_id: user.id,
          resume_url: publicUrlData.publicUrl,
          resume_text: resumeText,
          college: college || null,
          cgpa: cgpa ? parseFloat(cgpa) : null,
          resume_skills: skillsArray,
          preferred_cities: citiesArray,
          preferred_categories: categoriesArray,
        })
        .select("id")
        .single();
      insertData = result.data;
      dbError = result.error;
    }

    if (dbError) {
      console.error("DB Save Error (Candidates):", dbError);
      throw new Error("Failed to save candidate profile data.");
    }

    // FIXED: Add null check for insertData
    if (!insertData?.id) {
      console.error("Failed to get candidate ID after save");
      return NextResponse.json({ error: "Failed to save candidate profile" }, { status: 500 });
    }

    // Automatically trigger skill extraction (wait for it since Groq is fast and prevents races)
    try {
      const cookieHeader = request.headers.get("cookie") || "";
      const baseUrl = request.headers.get("origin") || request.headers.get("referer") || "http://localhost:3000";
      const actualUrl = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
      await fetch(`${actualUrl}/api/extract-resume-skills`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Cookie": cookieHeader
        },
        body: JSON.stringify({ candidateId: insertData.id }),
      });
    } catch (extractErr) {
      console.error("Preemptive skill extraction failed:", extractErr);
      // We don't fail the upload just because extraction failed
    }

    return NextResponse.json({ success: true, candidateId: insertData.id });

  } catch (err: any) {
    console.error("Extraction Route Error:", err);
    return NextResponse.json({ error: err.message || "An unexpected error occurred" }, { status: 500 });
  }
}
