import { Router } from "express";
import {
  getAdminOverview,
  getAllUsers,
  getAllRestaurants,
  getAllOrders,
  toggleRestaurantStatus,
  toggleUserStatus,
  deleteUser,
} from "../controllers/admin.controller.js";
import { isAuthenticated } from "../middlewares/auth.middleware.js";
import { authorizedRole } from "../middlewares/authorizeRole.middleware.js";

export const adminRoutes = Router();

adminRoutes.use(isAuthenticated, authorizedRole("ADMIN"));

adminRoutes.get("/overview", getAdminOverview);
adminRoutes.get("/users", getAllUsers);
adminRoutes.get("/restaurants", getAllRestaurants);
adminRoutes.get("/orders", getAllOrders);
adminRoutes.patch("/restaurants/:id/toggle-status", toggleRestaurantStatus);
adminRoutes.patch("/users/:id/toggle-status", toggleUserStatus);
adminRoutes.delete("/users/:id", deleteUser);