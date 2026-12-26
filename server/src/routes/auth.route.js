import { Router } from "express";
import {
  registerUser,
  loginUser,
  logoutUser,
  getUserProfile,
} from "../controllers/auth.controller.js";
import { isAuthenticated } from "../middlewares/auth.middleware.js";

export const authRoutes = Router();

// public routes
authRoutes.post("/register", registerUser);
authRoutes.post("/login", loginUser);

authRoutes.use(isAuthenticated);

// private routes
authRoutes.post("/logout", logoutUser);
authRoutes.get("/me", getUserProfile);
