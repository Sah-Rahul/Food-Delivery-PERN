import { Router } from "express";
import {
  registerUser,
  loginUser,
  logoutUser,
  getUserProfile,
} from "../controllers/auth.controller.js";
import { isAuthenticated } from "../middlewares/auth.middleware.js";

export const authRoutes = Router();

authRoutes.post("/register", registerUser);
authRoutes.post("/login", isAuthenticated, loginUser);
authRoutes.post("/logout", isAuthenticated, logoutUser);
authRoutes.get("/me", isAuthenticated, getUserProfile);