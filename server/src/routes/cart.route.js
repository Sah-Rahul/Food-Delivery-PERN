import { Router } from "express";
import {
  addToCart,
  getCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} from "../controllers/cart.controller.js";
import { isAuthenticated } from "../middlewares/auth.middleware.js";

export const cartRoutes = Router();

cartRoutes.use(isAuthenticated);

cartRoutes.post("/add", addToCart);
cartRoutes.get("/", getCart);
cartRoutes.put("/item/:itemId", updateCartItem);
cartRoutes.delete("/item/:itemId", removeFromCart);
cartRoutes.delete("/clear", clearCart);
