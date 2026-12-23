import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { errorHandler, notFound } from "./middleware/errorHandler";
import healthRoutes from "./modules/health/health.routes";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: [env.clientUrl],
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
if (env.nodeEnv !== "production") app.use(morgan("dev"));

app.get("/", (_req, res) => res.json({ success: true, message: "PixelMart API is running" }));
app.use("/api/health", healthRoutes);
// Phase 2+: app.use("/api/products", productRoutes) ... one router per module

app.use(notFound);
app.use(errorHandler);

export default app;
