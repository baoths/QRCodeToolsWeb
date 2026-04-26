import cors from "cors";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { serverConfig } from "./config";
import { healthRouter } from "./routes/health";
import { createRegionRouter } from "./routes/region";

const app = express();

const allowedOrigins = serverConfig.corsOrigin
  ? serverConfig.corsOrigin.split(",").map((entry) => entry.trim())
  : true;

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "1mb" }));

app.use("/api/health", healthRouter);
app.use("/api/region", createRegionRouter(serverConfig));

app.get("/api", (_req, res) => {
  res.status(200).json({
    service: "qrcode-tools-api",
    status: "ok"
  });
});

const distPath = path.resolve(process.cwd(), "dist");

if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));

  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      next();
      return;
    }

    res.sendFile(path.join(distPath, "index.html"));
  });
} else {
  app.get("/", (_req, res) => {
    res.status(200).send("QRCodeTools API is running. Frontend build not found.");
  });
}

app.listen(serverConfig.port, () => {
  // eslint-disable-next-line no-console
  console.log(
    `[qrcode-tools] server started on port ${serverConfig.port} in ${serverConfig.nodeEnv} mode`
  );
});
