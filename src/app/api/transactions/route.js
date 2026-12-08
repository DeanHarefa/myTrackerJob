import Asset from "@/server/models/Asset";
import Transaction from "@/server/models/Transaction";
import { authenticateRequest, errorResponse } from "@/server/auth";
import { connectToDatabase } from "@/server/db";

export async function GET(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    await connectToDatabase();
    const transactions = await Transaction.find({ userId: auth.user.id })
      .populate("assetId")
      .sort({ createdAt: -1 });
    return Response.json(transactions);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    await connectToDatabase();
    const asset = await Asset.findOne({
      _id: body.assetId,
      userId: auth.user.id,
    });
    if (!asset) {
      return Response.json({ msg: "Asset not found" }, { status: 404 });
    }

    asset.balance =
      body.type === "income"
        ? asset.balance + body.amount
        : asset.balance - body.amount;
    await asset.save();

    const transaction = new Transaction({
      ...body,
      userId: auth.user.id,
    });
    await transaction.save();
    return Response.json(transaction);
  } catch (error) {
    return errorResponse(error);
  }
}
