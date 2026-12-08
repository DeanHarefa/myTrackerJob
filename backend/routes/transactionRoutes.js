const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const Asset = require("../models/Asset");
const authMiddleware = require("../middleware/authMiddleware");

const getBalanceImpact = (type, amount) =>
  type === "income" ? amount : -amount;

const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

// CREATE
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { type, amount, assetId } = req.body;

    const asset = await Asset.findOne({
      _id: assetId,
      userId: req.user.id,
    });

    if (!asset) return res.status(404).json({ msg: "Asset not found" });

    // update saldo
    asset.balance =
      type === "income"
        ? asset.balance + amount
        : asset.balance - amount;

    await asset.save();

    const trx = new Transaction({
      ...req.body,
      userId: req.user.id,
    });

    await trx.save();
    res.json(trx);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

// UPDATE
router.put("/:id", authMiddleware, async (req, res) => {
  const { type, assetId, description } = req.body;
  const amount = Number(req.body.amount);

  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ msg: "Invalid transaction id" });
  }
  if (!["income", "expense"].includes(type)) {
    return res.status(400).json({ msg: "Invalid transaction type" });
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ msg: "Amount must be greater than zero" });
  }
  if (!mongoose.Types.ObjectId.isValid(assetId)) {
    return res.status(400).json({ msg: "Invalid asset id" });
  }

  const session = await mongoose.startSession();

  try {
    let updatedTransaction;

    await session.withTransaction(async () => {
      const transaction = await Transaction.findOne({
        _id: req.params.id,
        userId: req.user.id,
      }).session(session);

      if (!transaction) throw httpError(404, "Transaction not found");

      const targetAsset = await Asset.findOne({
        _id: assetId,
        userId: req.user.id,
      }).session(session);

      if (!targetAsset) throw httpError(404, "Asset not found");

      const oldImpact = getBalanceImpact(transaction.type, transaction.amount);
      const newImpact = getBalanceImpact(type, amount);
      const oldAssetId = transaction.assetId.toString();
      const sameAsset = oldAssetId === targetAsset._id.toString();

      if (sameAsset) {
        targetAsset.balance += newImpact - oldImpact;
      } else {
        const oldAsset = await Asset.findOne({
          _id: transaction.assetId,
          userId: req.user.id,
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

    res.json(updatedTransaction);
  } catch (err) {
    res.status(err.status || 500).json({ msg: err.message });
  } finally {
    await session.endSession();
  }
});

// DELETE
router.delete("/:id", authMiddleware, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ msg: "Invalid transaction id" });
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const transaction = await Transaction.findOne({
        _id: req.params.id,
        userId: req.user.id,
      }).session(session);

      if (!transaction) throw httpError(404, "Transaction not found");

      const asset = await Asset.findOne({
        _id: transaction.assetId,
        userId: req.user.id,
      }).session(session);

      if (asset) {
        asset.balance -= getBalanceImpact(transaction.type, transaction.amount);
        await asset.save({ session });
      }

      await Transaction.deleteOne({
        _id: transaction._id,
        userId: req.user.id,
      }).session(session);
    });

    res.json({ msg: "Transaction deleted" });
  } catch (err) {
    res.status(err.status || 500).json({ msg: err.message });
  } finally {
    await session.endSession();
  }
});

// READ
router.get("/", authMiddleware, async (req, res) => {
  try {
    const data = await Transaction.find({ userId: req.user.id })
      .populate("assetId")
      .sort({ createdAt: -1 });

    res.json(data);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

module.exports = router;
