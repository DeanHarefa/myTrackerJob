import mongoose from "mongoose";
import Asset from "@/server/models/Asset";
import Transaction from "@/server/models/Transaction";
import { authenticateRequest, errorResponse } from "@/server/auth";
import { connectToDatabase } from "@/server/db";

const getBalanceImpact = (type, amount) =>
  type === "income" ? amount : -amount;

const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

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

  if (!mongoose.Types.ObjectId.isValid(id)) {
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
  if (!mongoose.Types.ObjectId.isValid(assetId)) {
    return Response.json({ msg: "Invalid asset id" }, { status: 400 });
  }

  let session;
  try {
    await connectToDatabase();
    session = await mongoose.startSession();
    let updatedTransaction;

    await session.withTransaction(async () => {
      const transaction = await Transaction.findOne({
        _id: id,
        userId: auth.user.id,
      }).session(session);
      if (!transaction) throw httpError(404, "Transaction not found");

      const targetAsset = await Asset.findOne({
        _id: assetId,
        userId: auth.user.id,
      }).session(session);
      if (!targetAsset) throw httpError(404, "Asset not found");

      const oldImpact = getBalanceImpact(transaction.type, transaction.amount);
      const newImpact = getBalanceImpact(type, amount);
      const sameAsset = transaction.assetId.toString() === targetAsset._id.toString();

      if (sameAsset) {
        targetAsset.balance += newImpact - oldImpact;
      } else {
        const oldAsset = await Asset.findOne({
          _id: transaction.assetId,
          userId: auth.user.id,
        }).session(session);

        if (oldAsset) {
          oldAsset.balance -= oldImpact;
          await oldAsset.save({ session });
        }
        targetAsset.balance += newImpact;
      }

      await targetAsset.save({ session });
      transaction.type = type;
      transaction.assetId = targetAsset._id;
      transaction.description =
        typeof description === "string" ? description : "";
      transaction.amount = amount;
      await transaction.save({ session });

      updatedTransaction = await Transaction.findById(transaction._id)
        .populate("assetId")
        .session(session);
    });

    return Response.json(updatedTransaction);
  } catch (error) {
    return errorResponse(error);
  } finally {
    if (session) await session.endSession();
  }
}

export async function DELETE(request, { params }) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return Response.json({ msg: "Invalid transaction id" }, { status: 400 });
  }

  let session;
  try {
    await connectToDatabase();
    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      const transaction = await Transaction.findOne({
        _id: id,
        userId: auth.user.id,
      }).session(session);
      if (!transaction) throw httpError(404, "Transaction not found");

      const asset = await Asset.findOne({
        _id: transaction.assetId,
        userId: auth.user.id,
      }).session(session);

      if (asset) {
        asset.balance -= getBalanceImpact(transaction.type, transaction.amount);
        await asset.save({ session });
      }

      await Transaction.deleteOne({
        _id: transaction._id,
        userId: auth.user.id,
      }).session(session);
    });

    return Response.json({ msg: "Transaction deleted" });
  } catch (error) {
    return errorResponse(error);
  } finally {
    if (session) await session.endSession();
  }
}
