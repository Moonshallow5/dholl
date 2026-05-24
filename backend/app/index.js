import express from "express";
import cors from "cors";
import dotenv from "dotenv/config";

import apiRouter from "./api/router/index.js";

const app = express();
const port = process.env.PORT || 5000;

app.disable("x-powered-by");
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.use("/api", apiRouter);

app.get("/health", (req, res) => {
  res.status(200).json({ ok: true, service: "dholandvows-backend" });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || "Internal server error",
  });
});

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

app.listen(port, () => {
  console.log(`Backend listening on port ${port}`);
});
