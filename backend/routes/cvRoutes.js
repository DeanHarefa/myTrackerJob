const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const router = express.Router();

// folder upload
const uploadDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// konfigurasi multer
const upload = multer({ dest: uploadDir });

// Upload CV
router.post("/upload-cv", upload.single("cv"), async (req, res) => {
  try {
    // Simpan nama file terakhir ke file teks
    const latestFilePath = path.join(uploadDir, "latestCV.txt");
    fs.writeFileSync(latestFilePath, req.file.filename);

    res.json({
      message: "CV uploaded successfully",
      filename: req.file.filename,
    });
  } catch (err) {
    console.error("Upload failed:", err);
    res.status(500).json({ message: "Upload failed" });
  }
});

// Download CV
router.get("/download-cv", (req, res) => {
  try {
    const latestFilePath = path.join(uploadDir, "latestCV.txt");
    if (!fs.existsSync(latestFilePath)) {
      return res.status(404).json({ message: "No CV found" });
    }

    const latestFileName = fs.readFileSync(latestFilePath, "utf8").trim();
    const filePath = path.join(uploadDir, latestFileName);

    if (fs.existsSync(filePath)) {
      // kirim file ke client
      res.download(filePath, "LatestCV.pdf");
    } else {
      res.status(404).json({ message: "No CV found" });
    }
  } catch (err) {
    console.error("Download failed:", err);
    res.status(500).json({ message: "Download error" });
  }
});

module.exports = router;
