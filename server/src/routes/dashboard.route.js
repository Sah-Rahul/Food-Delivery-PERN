import { Router } from "express";
import {
  getDashboardOverview,
  getTopFoods,
  getOrderStatusStats,
  getSalesLast7Days,
  getRecentOrders,
  getTopSellingFoods,
} from "../controllers/dashboard.controller.js";
import { isAuthenticated } from "../middlewares/auth.middleware.js";
import { authorizedRole } from "../middlewares/authorizeRole.middleware.js";

export const dashboardRoutes = Router();

dashboardRoutes.use(isAuthenticated, authorizedRole("RESTAURANT_OWNER"));

dashboardRoutes.get("/top-foods", getTopFoods);
dashboardRoutes.get("/sales", getSalesLast7Days);
dashboardRoutes.get("/overview", getDashboardOverview);
dashboardRoutes.get("/recent-orders", getRecentOrders);
dashboardRoutes.get("/order-stats", getOrderStatusStats);
dashboardRoutes.get("/top-selling-foods", getTopSellingFoods);