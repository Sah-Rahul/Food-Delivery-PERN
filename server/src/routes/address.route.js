import { Router } from "express";
import {
  createAddress,
  getMyAddresses,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} from "../controllers/address.controller.js";
import { isAuthenticated } from "../middlewares/auth.middleware.js";

export const addressRoutes = Router();

addressRoutes.use(isAuthenticated);

addressRoutes.post("/", createAddress);
addressRoutes.get("/", getMyAddresses);
addressRoutes.put("/:id", updateAddress);
addressRoutes.delete("/:id", deleteAddress);
addressRoutes.patch("/:id/default", setDefaultAddress);