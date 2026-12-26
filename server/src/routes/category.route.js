import { Router } from "express";
import {
  createCategory,
  getAllCategories,
  getRestaurantCategories,
  updateCategory,
  deleteCategory,
} from "../controllers/category.controller.js";
import { isAuthenticated } from "../middlewares/auth.middleware.js";
import { authorizedRole } from "../middlewares/authorizeRole.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

export const categoryRoutes = Router();

// public
categoryRoutes.get("/", getAllCategories);
categoryRoutes.get("/restaurant/:restaurantId", getRestaurantCategories);

categoryRoutes.post(
  "/",
  isAuthenticated,
  authorizedRole("RESTAURANT_OWNER"),
  upload.single("image"),
  createCategory,
);

categoryRoutes.put(
  "/:id",
  isAuthenticated,
  authorizedRole("RESTAURANT_OWNER"),
  upload.single("image"),
  updateCategory,
);

categoryRoutes.delete(
  "/:id",
  isAuthenticated,
  authorizedRole("RESTAURANT_OWNER"),
  deleteCategory,
);
