import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import { NextResponse } from "next/server";

const execFileAsync = promisify(execFile);

export const maxDuration = 120;

export async function POST(req: Request) {
  try {
    const { jobId } = await req.json();
    if (!jobId || typeof jobId !== "string") {
      return NextResponse.json({ error: "jobId is required" }, { status: 400 });
    }

    const scriptPath = path.join(process.cwd(), "crawler", "autopilot", "tailor_one.py");
    const { stdout, stderr } = await execFileAsync(
      "python3",
      ["-B", "-u", scriptPath, "--job-id", jobId],
      {
        cwd: process.cwd(),
        timeout: 90000,
        maxBuffer: 4 * 1024 * 1024,
      }
    );

    const trimmed = (stdout || "").trim();
    const lastLine = trimmed.split(/\r?\n/).pop() || "";
    const parsed = JSON.parse(lastLine);
    if (parsed.error) {
      return NextResponse.json({ error: parsed.error }, { status: 404 });
    }

    return NextResponse.json(parsed);
  } catch (err: any) {
    console.error("tailor-pdf error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to generate tailored resume PDF" },
      { status: 500 }
    );
  }
}
