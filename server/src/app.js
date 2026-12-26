import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import { limiter } from "./middlewares/rateLimiter";

// ALL ROUTES
import { authRoutes } from "./routes/auth.route";
import { restaurantsRoutes } from "./routes/restaurants.route";
import { categoryRoutes } from "./routes/category.route";
import { foodRoutes } from "./routes/food.route";
import { cartRoutes } from "./routes/cart.route";
import { addressRoutes } from "./routes/address.route";
import { orderRoutes } from "./routes/order.route";
import { reviewRoutes } from "./routes/review.route";
import { errorHandler } from "./middlewares/errorHandler";
import { notFound } from "./utils/notFound";
import { dashboardRoutes } from "./routes/dashboard.route";
import { searchRoutes } from "./routes/search.routes";
import { adminRoutes } from "./routes/admin.route";
import { wishlistRoutes } from "./routes/wishLists.route";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }),
);

app.use("/api", limiter);

app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

// Health Check
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
    environment: process.env.NODE_ENV || "development",
  });
});

// API Routes
app.use("/auth", authRoutes);
app.use("/restaurant", restaurantsRoutes);
app.use("/category", categoryRoutes);
app.use("/foods", foodRoutes);
app.use("/cart", cartRoutes);
app.use("/address", addressRoutes);
app.use("/order", orderRoutes);
app.use("/review", reviewRoutes);
app.use("/dashboard", dashboardRoutes);
app.use("/search", searchRoutes);
app.use("/admin", adminRoutes);
app.use("/wish-list", wishlistRoutes);




// 404 Handler
app.use(notFound);

// Global Error Handler
app.use(errorHandler);

export default app;
