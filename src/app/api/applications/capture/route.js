import { authenticateRequest, errorResponse } from "@/server/auth";
import { getSupabaseAdmin } from "@/server/supabase";
import { mapApplication } from "@/server/mappers";

const selectColumns =
  "id, company, position, link, application_source, status, bookmarked, notes, start_date, status_updated_at, user_id, created_at, updated_at";

export async function POST(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const { company, position, link, applicationSource, startDate } =
      await request.json();

    if (!company || !position || !link) {
      return Response.json(
        { msg: "Company, position, and link are required" },
        { status: 400 }
      );
    }

    const appliedAt = startDate ? new Date(startDate) : new Date();
    if (Number.isNaN(appliedAt.getTime())) {
      return Response.json({ msg: "Invalid application date" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    const { data: existing, error: existingError } = await supabase
      .from("applications")
      .select(selectColumns)
      .eq("user_id", auth.user.id)
      .eq("link", link)
      .maybeSingle();

    if (existingError) throw existingError;
    if (existing) {
      return Response.json({ application: mapApplication(existing), duplicate: true });
    }

    const { data, error } = await supabase
      .from("applications")
      .insert({
        company,
        position,
        link,
        application_source: applicationSource ?? "Other",
        start_date: appliedAt.toISOString(),
        status: "Sedang diproses",
        status_updated_at: null,
        user_id: auth.user.id,
      })
      .select(selectColumns)
      .single();

    if (error) throw error;
    return Response.json({ application: mapApplication(data), duplicate: false }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
