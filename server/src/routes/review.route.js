import { Router } from "express";
import {
  addReview,
  getRestaurantReviews,
  updateReview,
  deleteReview,
} from "../controllers/review.controller.js";
import { isAuthenticated } from "../middlewares/auth.middleware.js";
import { authorizedRole } from "../middlewares/authorizeRole.middleware.js";

export const reviewRoutes = Router();

// public
reviewRoutes.get("/restaurant/:restaurantId", getRestaurantReviews);

reviewRoutes.use(isAuthenticated, authorizedRole("CUSTOMER"));

reviewRoutes.post("/", addReview);
reviewRoutes.put("/:id", updateReview);
reviewRoutes.delete("/:id", deleteReview);