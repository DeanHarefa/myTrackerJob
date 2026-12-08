import { authenticateRequest, errorResponse } from "@/server/auth";
import { getSupabaseAdmin } from "@/server/supabase";
import { mapTransaction } from "@/server/mappers";

const selectColumns =
  "id, type, description, amount, asset_id, user_id, date, created_at, updated_at, assets:asset_id (id, name, balance, user_id)";

function mapRpcError(error) {
  const msg = error?.message || "Unexpected error";
  if (msg.includes("Transaction not found") || msg.includes("Asset not found")) {
    return { status: 404, msg };
  }
  if (
    msg.includes("Invalid transaction type") ||
    msg.includes("Amount must be greater than zero") ||
    msg.includes("Invalid transaction id") ||
    msg.includes("Invalid asset id")
  ) {
    return { status: 400, msg };
  }
  return { status: 500, msg };
}

function pickRpcRow(data) {
  if (Array.isArray(data)) return data[0] ?? null;
  return data ?? null;
}

export async function PUT(request, { params }) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  const { id } = await params;
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ msg: "Invalid request body" }, { status: 400 });
  }

  const { type, assetId, description } = body;
  const amount = Number(body.amount);

  if (!id) {
    return Response.json({ msg: "Invalid transaction id" }, { status: 400 });
  }
  if (!["income", "expense"].includes(type)) {
    return Response.json({ msg: "Invalid transaction type" }, { status: 400 });
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return Response.json(
      { msg: "Amount must be greater than zero" },
      { status: 400 }
    );
  }
  if (!assetId) {
    return Response.json({ msg: "Invalid asset id" }, { status: 400 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.rpc("update_transaction_and_adjust_balance", {
      p_user_id: auth.user.id,
      p_transaction_id: id,
      p_asset_id: assetId,
      p_type: type,
      p_amount: amount,
      p_description: typeof description === "string" ? description : "",
    });

    if (error) {
      const mapped = mapRpcError(error);
      return Response.json({ msg: mapped.msg }, { status: mapped.status });
    }

    const row = pickRpcRow(data);
    const txId = row?.id || id;

    const { data: full, error: fetchError } = await supabase
      .from("transactions")
      .select(selectColumns)
      .eq("id", txId)
      .eq("user_id", auth.user.id)
      .single();

    if (fetchError) throw fetchError;
    return Response.json(mapTransaction(full));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request, { params }) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  const { id } = await params;
  if (!id) {
    return Response.json({ msg: "Invalid transaction id" }, { status: 400 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.rpc("delete_transaction_and_adjust_balance", {
      p_user_id: auth.user.id,
      p_transaction_id: id,
    });

    if (error) {
      const mapped = mapRpcError(error);
      return Response.json({ msg: mapped.msg }, { status: mapped.status });
    }

    return Response.json({ msg: "Transaction deleted" });
  } catch (error) {
    return errorResponse(error);
  }
}
