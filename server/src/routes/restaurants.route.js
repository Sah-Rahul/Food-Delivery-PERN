import { Router } from "express";
import { createRestaurant, deleteRestaurant, getAllRestaurants, getRestaurantBySlug, updateRestaurant } from "../controllers/restaurant.controller";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { authorizedRole } from "../middlewares/authorizeRole.middleware";

export const restaurantsRoutes = Router();

// public routes
restaurantsRoutes.get("/", getAllRestaurants);
restaurantsRoutes.get("/:slug", getRestaurantBySlug);

restaurantsRoutes.use(isAuthenticated, authorizedRole("RESTAURANT_OWNER"));

// private routes
restaurantsRoutes.post("/", createRestaurant);
restaurantsRoutes.put("/:id", updateRestaurant);
restaurantsRoutes.delete("/:id", deleteRestaurant);