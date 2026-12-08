import { authenticateRequest, errorResponse } from "@/server/auth";
import { getSupabaseAdmin } from "@/server/supabase";
import { mapAsset } from "@/server/mappers";

const selectColumns = "id, name, balance, user_id, created_at, updated_at";

export async function PUT(request, { params }) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const { name } = await request.json();
    const trimmed = typeof name === "string" ? name.trim() : "";
    if (!trimmed) {
      return Response.json({ msg: "Asset name is required" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("assets")
      .update({ name: trimmed })
      .eq("id", id)
      .eq("user_id", auth.user.id)
      .select(selectColumns)
      .maybeSingle();

    if (error) throw error;
    if (!data) return Response.json({ msg: "Asset not found" }, { status: 404 });
    return Response.json(mapAsset(data));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request, { params }) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("assets")
      .delete()
      .eq("id", id)
      .eq("user_id", auth.user.id)
      .select("id")
      .maybeSingle();

    if (error) {
      // FK restrict when transactions reference this asset
      if (error.code === "23503") {
        return Response.json(
          { msg: "Asset tidak bisa dihapus karena masih memiliki transaksi." },
          { status: 409 }
        );
      }
      throw error;
    }
    if (!data) {
      return Response.json({ msg: "Asset not found" }, { status: 404 });
    }
    return Response.json({ msg: "Asset deleted" });
  } catch (error) {
    return errorResponse(error);
  }
}
