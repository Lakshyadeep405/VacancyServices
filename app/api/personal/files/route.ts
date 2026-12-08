import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { DATA_DIR } from "@/lib/personal-store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rel = (searchParams.get("path") || "").replace(/^\/+/, "");
  if (!rel) {
    return NextResponse.json({ error: "path query parameter required" }, { status: 400 });
  }

  const rootResolved = path.resolve(DATA_DIR);
  const targetResolved = path.resolve(DATA_DIR, rel);

  if (!targetResolved.startsWith(rootResolved + path.sep)) {
    return NextResponse.json({ error: "Forbidden path" }, { status: 403 });
  }

  if (!fs.existsSync(targetResolved) || !fs.statSync(targetResolved).isFile()) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const ext = path.extname(targetResolved).toLowerCase();
  const contentType =
    ext === ".pdf"
      ? "application/pdf"
      : ext === ".png"
      ? "image/png"
      : ext === ".jpg" || ext === ".jpeg"
      ? "image/jpeg"
      : ext === ".json"
      ? "application/json"
      : "application/octet-stream";

  const fileBuffer = fs.readFileSync(targetResolved);
  const download = searchParams.get("download") === "1";

  return new NextResponse(fileBuffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${path.basename(targetResolved)}"`,
      "Cache-Control": "no-store",
    },
  });
}
