import { authenticateRequest, errorResponse } from "@/server/auth";
import { getSupabaseAdmin } from "@/server/supabase";
import { mapApplication } from "@/server/mappers";

const selectColumns =
  "id, company, position, link, application_source, status, bookmarked, notes, start_date, status_updated_at, user_id, created_at, updated_at";

export async function PUT(request, { params }) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();

    const { data: application, error: findError } = await supabase
      .from("applications")
      .select("id, bookmarked")
      .eq("id", id)
      .eq("user_id", auth.user.id)
      .maybeSingle();

    if (findError) throw findError;
    if (!application) {
      return Response.json({ msg: "Application not found" }, { status: 404 });
    }

    const { data, error } = await supabase
      .from("applications")
      .update({ bookmarked: !application.bookmarked })
      .eq("id", id)
      .eq("user_id", auth.user.id)
      .select(selectColumns)
      .single();

    if (error) throw error;
    return Response.json(mapApplication(data));
  } catch (error) {
    return errorResponse(error);
  }
}
