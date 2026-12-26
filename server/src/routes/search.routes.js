import { Router } from "express";
import {
  searchRestaurants,
  searchFoods,
  getPopularRestaurants,
  getPopularFoods,
} from "../controllers/search.controller.js";

export const searchRoutes = Router();

searchRoutes.get("/restaurants", searchRestaurants);
searchRoutes.get("/foods", searchFoods);
searchRoutes.get("/popular-restaurants", getPopularRestaurants);
searchRoutes.get("/popular-foods", getPopularFoods);