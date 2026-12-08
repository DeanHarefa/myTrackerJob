const express = require("express");
const router = express.Router();
const Asset = require("../models/Asset");
const authMiddleware = require("../middleware/authMiddleware");

// CREATE
router.post("/", authMiddleware, async (req, res) => {
  try {
    const asset = new Asset({
      name: req.body.name,
      userId: req.user.id,
    });
    await asset.save();
    res.json(asset);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

// READ
router.get("/", authMiddleware, async (req, res) => {
  try {
    const assets = await Asset.find({ userId: req.user.id }).sort({
      createdAt: 1,
    });
    res.json(assets);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

// UPDATE
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const updated = await Asset.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { name: req.body.name },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

// DELETE
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const deletedAsset = await Asset.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!deletedAsset) {
      return res.status(404).json({ msg: "Asset not found" });
    }

    res.json({ msg: "Asset deleted" });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

module.exports = router;
