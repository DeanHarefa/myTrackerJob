import { readFile } from "node:fs/promises";
import path from "node:path";
import { authenticateRequest } from "@/server/auth";

export const runtime = "nodejs";

const uploadDirectory = path.join(process.cwd(), "storage", "cv");

export async function GET(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const filename = (await readFile(
      path.join(uploadDirectory, "latestCV.txt"),
      "utf8"
    )).trim();
    if (!filename || path.basename(filename) !== filename) {
      return Response.json({ message: "No CV found" }, { status: 404 });
    }

    const file = await readFile(path.join(uploadDirectory, filename));
    return new Response(file, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="LatestCV.pdf"',
      },
    });
  } catch (error) {
    if (error?.code === "ENOENT") {
      return Response.json({ message: "No CV found" }, { status: 404 });
    }
    console.error("CV download failed:", error);
    return Response.json({ message: "Download error" }, { status: 500 });
  }
}
