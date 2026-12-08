import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { authenticateRequest, errorResponse } from "@/server/auth";

export const runtime = "nodejs";

const uploadDirectory = path.join(process.cwd(), "storage", "cv");

export async function POST(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const formData = await request.formData();
    const file = formData.get("cv");
    if (!file || typeof file.arrayBuffer !== "function") {
      return Response.json({ message: "CV file is required" }, { status: 400 });
    }

    await mkdir(uploadDirectory, { recursive: true });
    const filename = randomUUID();
    const bytes = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(uploadDirectory, filename), bytes, { flag: "wx" });
    await writeFile(path.join(uploadDirectory, "latestCV.txt"), filename, "utf8");

    return Response.json({
      message: "CV uploaded successfully",
      filename,
    });
  } catch (error) {
    return errorResponse(error, "message");
  }
}
