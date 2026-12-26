import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";
import { authorizedRole } from "../middlewares/authorizeRole.middleware.js";
import { createFood, deleteFood, getAllFoods, getCategoryFoods, getFoodById, getFoodBySlug, getRestaurantFoods, updateFood } from "../controllers/food.controller.js";

export const foodRoutes = Router();

// public routes
foodRoutes.get("/", getAllFoods);
foodRoutes.get("/restaurant/:restaurantId", getRestaurantFoods);
foodRoutes.get("/category/:categoryId", getCategoryFoods);
foodRoutes.get("/restaurant/:restaurantId/:slug", getFoodBySlug);
foodRoutes.get("/:id", getFoodById);

foodRoutes.use(isAuthenticated, authorizedRole("RESTAURANT_OWNER"));

// private routes
foodRoutes.post("/", upload.single("image"), createFood);
foodRoutes.put("/:id", upload.single("image"), updateFood);
foodRoutes.delete("/:id", deleteFood);
