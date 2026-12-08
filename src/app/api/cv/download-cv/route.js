import { authenticateRequest } from "@/server/auth";
import { getSupabaseAdmin } from "@/server/supabase";

export const runtime = "nodejs";

const BUCKET = process.env.SUPABASE_CV_BUCKET || "cv";

export async function GET(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const supabase = getSupabaseAdmin();

    // read pointer
    const { data: pointerFile, error: pointerError } = await supabase.storage
      .from(BUCKET)
      .download(`${auth.user.id}/latest.txt`);

    let objectPath = null;
    if (!pointerError && pointerFile) {
      objectPath = (await pointerFile.text()).trim();
    }

    // fallback: find latest.* in folder
    if (!objectPath) {
      const { data: list } = await supabase.storage.from(BUCKET).list(auth.user.id);
      const latest = (list || []).find((item) => item.name.startsWith("latest.") && item.name !== "latest.txt");
      if (latest) objectPath = `${auth.user.id}/${latest.name}`;
    }

    if (!objectPath) {
      return Response.json({ message: "No CV found" }, { status: 404 });
    }

    const { data, error } = await supabase.storage.from(BUCKET).download(objectPath);
    if (error || !data) {
      return Response.json({ message: "No CV found" }, { status: 404 });
    }

    const ext = objectPath.includes(".") ? objectPath.split(".").pop() : "pdf";
    const contentType =
      ext === "pdf" ? "application/pdf" :
      ext === "doc" ? "application/msword" :
      ext === "docx" ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" :
      "application/octet-stream";

    const bytes = Buffer.from(await data.arrayBuffer());
    return new Response(bytes, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="LatestCV.${ext}"`,
      },
    });
  } catch (error) {
    console.error("CV download failed:", error);
    return Response.json({ message: "Download error" }, { status: 500 });
  }
}
