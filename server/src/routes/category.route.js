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

// public routes
categoryRoutes.get("/", getAllCategories);
categoryRoutes.get("/restaurant/:restaurantId", getRestaurantCategories);

categoryRoutes.use(isAuthenticated, authorizedRole("RESTAURANT_OWNER"));

// private routes
categoryRoutes.post("/", upload.single("image"), createCategory);
categoryRoutes.put("/:id", upload.single("image"), updateCategory);
categoryRoutes.delete("/:id", deleteCategory);
