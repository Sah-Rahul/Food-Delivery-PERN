import { Router } from "express";
import {
  placeOrder,
  getMyOrders,
  getSingleOrder,
  getRestaurantOrders,
  updateOrderStatus,
  cancelOrder,
} from "../controllers/order.controller.js";
import { isAuthenticated } from "../middlewares/auth.middleware.js";
import { authorizedRole } from "../middlewares/authorizeRole.middleware.js";

export const orderRoutes = Router();

orderRoutes.use(isAuthenticated);

// customer routes
orderRoutes.post("/", authorizedRole("CUSTOMER"), placeOrder);
orderRoutes.get("/my", authorizedRole("CUSTOMER"), getMyOrders);
orderRoutes.get("/:id", getSingleOrder);
orderRoutes.patch("/:id/cancel", authorizedRole("CUSTOMER"), cancelOrder);

// restaurant owner routes
orderRoutes.get(
  "/restaurant/:restaurantId",
  authorizedRole("RESTAURANT_OWNER"),
  getRestaurantOrders,
);
orderRoutes.patch(
  "/:id/status",
  authorizedRole("RESTAURANT_OWNER"),
  updateOrderStatus,
);
