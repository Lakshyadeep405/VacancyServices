import path from "path";
import { spawn } from "child_process";
import { NextResponse } from "next/server";
import { checkFreeLLMHealth } from "@/lib/ai";
import {
  getAutopilotSettings,
  getAutopilotState,
  getLocalApplications,
  getLocalJobs,
  getPersonalProfile,
  readAutopilotLogs,
  saveAutopilotSettings,
  saveAutopilotState,
  upsertLocalApplication,
} from "@/lib/personal-store";

export async function GET() {
  const state = getAutopilotState();
  const logs = readAutopilotLogs(160);
  const applications = getLocalApplications();
  const jobs = getLocalJobs();
  const settings = getAutopilotSettings();
  const profile = getPersonalProfile();
  const freellm = await checkFreeLLMHealth();

  const stats = {
    totalJobs: jobs.length,
    withJd: jobs.filter((j) => (j.description || "").length >= 160).length,
    totalTracked: applications.length,
    resumesBuilt: applications.filter((a) => Boolean(a.tailored_resume_pdf)).length,
    applied: applications.filter((a) => a.status === "applied").length,
    readyToSubmit: applications.filter((a) => a.status === "ready_to_submit").length,
    needsAction: applications.filter((a) => a.status === "blocked" || a.stage === "needs_user_action").length,
  };

  return NextResponse.json({
    success: true,
    state,
    logs,
    applications,
    stats,
    settings,
    profileReady: Boolean(profile.name || profile.resume_text),
    freellm,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = body.action as string;

    if (action === "start") {
      if (body.settings) {
        saveAutopilotSettings(body.settings);
      }

      const currentState = getAutopilotState();
      if (currentState.running && currentState.pid) {
        return NextResponse.json(
          { error: "Autopilot is already running.", state: currentState },
          { status: 409 }
        );
      }

      const profile = getPersonalProfile();
      if (!profile.name && !profile.resume_text) {
        return NextResponse.json(
          { error: "Upload your resume or fill your Master Profile before starting Autopilot." },
          { status: 400 }
        );
      }

      const runnerPath = path.join(process.cwd(), "crawler", "autopilot", "runner.py");
      const args = ["-B", "-u", runnerPath];
      if (body.jobId) args.push("--job-id", String(body.jobId));
      if (body.dryRun) args.push("--dry-run");

      const child = spawn("python3", args, {
        cwd: process.cwd(),
        detached: true,
        stdio: "ignore",
      });
      child.unref();

      const nextState = saveAutopilotState({
        running: true,
        pid: child.pid || null,
        phase: "starting",
        started_at: new Date().toISOString(),
        finished_at: null,
        last_error: "",
      });

      return NextResponse.json({ success: true, started: true, state: nextState });
    }

    if (action === "stop") {
      const state = getAutopilotState();
      if (state.pid) {
        try {
          process.kill(state.pid, "SIGTERM");
        } catch {
          // Process may have already exited
        }
      }
      const nextState = saveAutopilotState({
        running: false,
        pid: null,
        phase: "stopped",
        finished_at: new Date().toISOString(),
      });
      return NextResponse.json({ success: true, stopped: true, state: nextState });
    }

    if (action === "open_browser_login") {
      const scriptPath = path.join(process.cwd(), "crawler", "autopilot", "open_login_browser.py");
      const child = spawn("python3", ["-B", "-u", scriptPath], {
        cwd: process.cwd(),
        detached: true,
        stdio: "ignore",
      });
      child.unref();
      return NextResponse.json({
        success: true,
        message: "Opened Chromium browser to Internshala & LinkedIn login pages. Sign in once and close the browser when done.",
      });
    }

    if (action === "update_app") {
      const { id, stage, status, notes } = body;
      if (!id) {
        return NextResponse.json({ error: "Application id required" }, { status: 400 });
      }
      const updated = upsertLocalApplication({
        id,
        ...(stage ? { stage } : {}),
        ...(status ? { status } : {}),
        ...(notes !== undefined ? { notes } : {}),
      });
      return NextResponse.json({ success: true, application: updated });
    }

    return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  } catch (err: any) {
    console.error("Autopilot POST error:", err);
    return NextResponse.json({ error: err?.message || "Autopilot action failed" }, { status: 500 });
  }
}
