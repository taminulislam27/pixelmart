import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { errorHandler, notFound } from "./middleware/errorHandler";
import healthRoutes from "./modules/health/health.routes";
import categoryRoutes from "./modules/categories/categories.routes";
import productRoutes from "./modules/products/products.routes";
import sellerRoutes from "./modules/sellers/sellers.routes";
import reviewRoutes from "./modules/reviews/reviews.routes";
import meRoutes from "./modules/me/me.routes";
import sellerApplicationRoutes from "./modules/sellerApplications/sellerApplications.routes";
import sellerDashboardRoutes from "./modules/seller/seller.routes";
import orderRoutes from "./modules/orders/orders.routes";
import paymentRoutes from "./modules/payments/payments.routes";
import downloadRoutes from "./modules/downloads/downloads.routes";
import adminRoutes from "./modules/admin/admin.routes";
import aiRoutes from "./modules/ai/ai.routes";
import contactRoutes from "./modules/contact/contact.routes";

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
app.use(express.urlencoded({ extended: true })); // SSLCommerz callbacks post form data
app.use(cookieParser());
if (env.nodeEnv !== "production") app.use(morgan("dev"));

app.get("/", (_req, res) => res.json({ success: true, message: "PixelMart API is running" }));
app.use("/api/health", healthRoutes);
app.use("/api/me", meRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/sellers", sellerRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/seller-applications", sellerApplicationRoutes);
app.use("/api/seller", sellerDashboardRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/downloads", downloadRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/contact", contactRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
