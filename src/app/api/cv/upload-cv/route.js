import { randomUUID } from "node:crypto";
import { authenticateRequest, errorResponse } from "@/server/auth";
import { getSupabaseAdmin } from "@/server/supabase";

export const runtime = "nodejs";

const BUCKET = process.env.SUPABASE_CV_BUCKET || "cv";

export async function POST(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const formData = await request.formData();
    const file = formData.get("cv");
    if (!file || typeof file.arrayBuffer !== "function") {
      return Response.json({ message: "CV file is required" }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const ext = typeof file.name === "string" && file.name.includes(".")
      ? file.name.split(".").pop().toLowerCase().slice(0, 10)
      : "pdf";
    const objectPath = `${auth.user.id}/latest.${ext}`;

    const supabase = getSupabaseAdmin();
    // remove previous latest.* files for this user (best-effort)
    const { data: existing } = await supabase.storage.from(BUCKET).list(auth.user.id);
    const toRemove = (existing || [])
      .filter((item) => item.name.startsWith("latest."))
      .map((item) => `${auth.user.id}/${item.name}`);
    if (toRemove.length) {
      await supabase.storage.from(BUCKET).remove(toRemove);
    }

    const { error } = await supabase.storage.from(BUCKET).upload(objectPath, bytes, {
      upsert: true,
      contentType: file.type || "application/octet-stream",
      cacheControl: "3600",
    });

    if (error) throw error;

    // store pointer for download (in case extension differs)
    await supabase.storage.from(BUCKET).upload(
      `${auth.user.id}/latest.txt`,
      Buffer.from(objectPath, "utf8"),
      { upsert: true, contentType: "text/plain" }
    );

    return Response.json({
      message: "CV uploaded successfully",
      filename: objectPath,
    });
  } catch (error) {
    return errorResponse(error, "message");
  }
}
