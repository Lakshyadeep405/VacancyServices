import { NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import pdf from "pdf-parse";

// Increase max payload size limit to accommodate large PDFs (Next.js 14 route handlers)
export const maxDuration = 60; // 60 seconds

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

    // Convert PDF File to Node Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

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

    // Insert directly into public.candidates using Admin permissions
    const { data: insertData, error: dbError } = await supabaseAdmin
      .from("candidates")
      .insert({
        user_id: user.id,
        resume_url: publicUrlData.publicUrl,
        resume_text: resumeText,
        college: college || null,
        cgpa: cgpa ? parseFloat(cgpa) : null,
        skills: skillsArray,
        preferred_cities: citiesArray,
        preferred_categories: categoriesArray,
      })
      .select("id")
      .single();

    if (dbError) {
      console.error("DB Insert Error (Candidates):", dbError);
      throw new Error("Failed to save candidate profile data.");
    }

    return NextResponse.json({ success: true, candidateId: insertData.id });

  } catch (err: any) {
    console.error("Extraction Route Error:", err);
    return NextResponse.json({ error: err.message || "An unexpected error occurred" }, { status: 500 });
  }
}
