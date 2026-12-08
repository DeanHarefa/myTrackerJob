import { authenticateRequest, errorResponse } from "@/server/auth";
import { getSupabaseAdmin } from "@/server/supabase";
import { mapTransaction } from "@/server/mappers";

const selectColumns =
  "id, type, description, amount, asset_id, user_id, date, created_at, updated_at, assets:asset_id (id, name, balance, user_id)";

function pickRpcRow(data) {
  if (Array.isArray(data)) return data[0] ?? null;
  return data ?? null;
}

export async function GET(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("transactions")
      .select(selectColumns)
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return Response.json((data || []).map(mapTransaction));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const type = body.type;
    const amount = Number(body.amount);
    const assetId = body.assetId;
    const description = typeof body.description === "string" ? body.description : "";

    if (!["income", "expense"].includes(type)) {
      return Response.json({ msg: "Invalid transaction type" }, { status: 400 });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return Response.json({ msg: "Amount must be greater than zero" }, { status: 400 });
    }
    if (!assetId) {
      return Response.json({ msg: "Asset is required" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: tx, error } = await supabase.rpc("create_transaction_and_adjust_balance", {
      p_user_id: auth.user.id,
      p_asset_id: assetId,
      p_type: type,
      p_amount: amount,
      p_description: description,
      p_date: body.date || new Date().toISOString(),
    });

    if (error) {
      const msg = error.message || "Failed to create transaction";
      const status =
        msg.includes("Asset not found") ? 404 :
        msg.includes("Amount must be greater than zero") || msg.includes("Invalid transaction type") ? 400 : 500;
      return Response.json({ msg }, { status });
    }

    const row = pickRpcRow(tx);
    if (!row?.id) {
      // Fallback: return minimal mapped row
      return Response.json(mapTransaction(row));
    }

    const { data: full, error: fetchError } = await supabase
      .from("transactions")
      .select(selectColumns)
      .eq("id", row.id)
      .eq("user_id", auth.user.id)
      .single();

    if (fetchError) throw fetchError;
    return Response.json(mapTransaction(full));
  } catch (error) {
    return errorResponse(error);
  }
}
