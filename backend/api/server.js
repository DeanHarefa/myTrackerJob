// const express = require("express");
// const mongoose = require("mongoose");
// const cors = require("cors");
// const dotenv = require("dotenv");

// dotenv.config();

// const app = express();

// app.use(cors({
//   origin: "*",          // Boleh dibuat spesifik ke domain Vercel nanti
//   methods: "GET,POST,PUT,DELETE,OPTIONS",
//   allowedHeaders: "Content-Type,Authorization"
// }));

// app.use(express.json());

// // ROUTES
// const applicationRoutes = require("../routes/applicationRoutes");
// const authRoutes = require("../routes/authRoutes");
// const cvRoutes = require("../routes/cvRoutes");

// app.use("/api/applications", applicationRoutes);
// app.use("/api/auth", authRoutes);
// app.use("/api", cvRoutes);
// app.use("/api/cv", cvRoutes);


// app.use("/api/assets", require("../routes/assetRoutes"));
// app.use("/api/transactions", require("../routes/transactionRoutes"));



// // ROOT TEST
// app.get("/api", (req, res) => {
//   res.json({ message: "Backend OK 🚀" });
// });

// // DATABASE
// mongoose
//   .connect(process.env.MONGO_URI)
//   .then(() => console.log("MongoDB Connected"))
//   .catch((err) => console.error(err));

// // 🚀 PENTING: Railway memerlukan app.listen()
// const PORT = process.env.PORT || 5000;
// app.listen(PORT, () => console.log(`Server running on ${PORT}`));


const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const app = express();

/* =======================
   CORS CONFIG
======================= */
app.use(cors({
  origin: [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000"
  ],
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

/* =======================
   PREFLIGHT FIX (Node 22 SAFE)
======================= */
app.use((req, res, next) => {
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

/* =======================
   MIDDLEWARE
======================= */
app.use(express.json());

/* =======================
   ROUTES
======================= */
app.use("/api/applications", require("../routes/applicationRoutes"));
app.use("/api/auth", require("../routes/authRoutes"));
app.use("/api/cv", require("../routes/cvRoutes"));
app.use("/api/assets", require("../routes/assetRoutes"));
app.use("/api/transactions", require("../routes/transactionRoutes"));

/* =======================
   ROOT TEST
======================= */
app.get("/api", (req, res) => {
  res.status(200).json({ message: "Backend OK 🚀" });
});

/* =======================
   SERVER START
======================= */
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (!process.env.MONGO_URI) {
    console.error("❌ MONGO_URI is not configured");
    process.exitCode = 1;
    return;
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ MongoDB Connected");
  } catch (err) {
    const safeMessage = err.message.replace(
      /(mongodb(?:\+srv)?:\/\/)[^@]+@/gi,
      "$1[redacted]@"
    );
    console.error("❌ MongoDB connection failed:", safeMessage);
    process.exitCode = 1;
    return;
  }

  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
};

startServer();
