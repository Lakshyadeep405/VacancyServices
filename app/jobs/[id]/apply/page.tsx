import { cookies } from "next/headers";
import { createServerComponentClient } from "@/lib/supabase";
import { redirect, notFound } from "next/navigation";
import ApplyClient from "./ApplyClient";

export const dynamic = "force-dynamic";

export default async function ApplyPage({
  params,
}: {
  params: { id: string };
}) {
  const cookieStore = cookies();
  const supabase = createServerComponentClient(cookieStore);

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: candidate }, { data: job }] = await Promise.all([
    supabase.from("candidates").select("*").eq("user_id", user.id).single(),
    supabase.from("jobs").select("*").eq("id", params.id).single(),
  ]);

  if (!candidate) redirect("/onboarding");
  if (!job) notFound();

  // Fetch existing fit score
  const { data: existingScore } = await supabase
    .from("match_scores")
    .select("score, one_line_reason, matched_skills, missing_skills")
    .eq("candidate_id", candidate.id)
    .eq("job_id", params.id)
    .maybeSingle();

  return (
    <ApplyClient
      job={job}
      candidate={candidate}
      existingScore={existingScore}
    />
  );
}
