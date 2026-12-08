import { authenticateRequest, errorResponse } from "@/server/auth";
import { getSupabaseAdmin } from "@/server/supabase";
import { mapAsset } from "@/server/mappers";

const selectColumns = "id, name, balance, user_id, created_at, updated_at";

export async function GET(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("assets")
      .select(selectColumns)
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return Response.json((data || []).map(mapAsset));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) {
      return Response.json({ msg: "Asset name is required" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("assets")
      .insert({ name, user_id: auth.user.id, balance: 0 })
      .select(selectColumns)
      .single();

    if (error) throw error;
    return Response.json(mapAsset(data));
  } catch (error) {
    return errorResponse(error);
  }
}
