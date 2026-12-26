import { Router } from "express";
import {
  addToWishlist,
  getMyWishlist,
  removeFromWishlist,
  clearWishlist,
  toggleWishlist,
} from "../controllers/wishlist.controller.js";
import { isAuthenticated } from "../middlewares/auth.middleware.js";

export const wishlistRoutes = Router();

wishlistRoutes.use(isAuthenticated);

wishlistRoutes.post("/add", addToWishlist);
wishlistRoutes.post("/toggle", toggleWishlist);
wishlistRoutes.get("/", getMyWishlist);
wishlistRoutes.delete("/clear", clearWishlist);
wishlistRoutes.delete("/:id", removeFromWishlist);