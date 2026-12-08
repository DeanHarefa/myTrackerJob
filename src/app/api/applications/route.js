import { authenticateRequest, errorResponse } from "@/server/auth";
import { getSupabaseAdmin } from "@/server/supabase";
import { mapApplication } from "@/server/mappers";

const selectColumns =
  "id, company, position, link, application_source, status, bookmarked, notes, start_date, status_updated_at, user_id, created_at, updated_at";

export async function GET(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("applications")
      .select(selectColumns)
      .eq("user_id", auth.user.id)
      .order("updated_at", { ascending: false });

    if (error) throw error;
    return Response.json((data || []).map(mapApplication));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const supabase = getSupabaseAdmin();

    const payload = {
      company: body.company,
      position: body.position,
      link: body.link ?? "",
      application_source: body.applicationSource ?? "Other",
      status: body.status ?? "Sedang diproses",
      bookmarked: Boolean(body.bookmarked),
      notes: body.notes ?? "",
      start_date: body.startDate || null,
      status_updated_at: body.statusUpdatedAt || null,
      user_id: auth.user.id,
    };

    const { data, error } = await supabase
      .from("applications")
      .insert(payload)
      .select(selectColumns)
      .single();

    if (error) throw error;
    return Response.json(mapApplication(data));
  } catch (error) {
    return errorResponse(error);
  }
}
