// index.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { authenticateToken } = require("./middleware/auth");
const authRouter = require("./routes/auth");
const mediaRouter = require("./routes/videos");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get("/status", (_req, res) => res.json({ status: "The Server is running perfectly!" }));

// Public
app.use("/auth", authRouter);

// Protected
app.use("/media", authenticateToken, mediaRouter);

app.use((req, res) => res.status(404).json({ error: "Not found" }));
app.use((err, _req, res, _next) => {
  console.error("Server error happened:", err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => console.log(`ElieVid-Converter (A2) on ${PORT}`));
