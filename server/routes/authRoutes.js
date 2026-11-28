
import express from "express";
import {
  registerUser,
  loginUser,
} from "../controllers/authController.js";
import authLimiter from "../middleware/rateLimiter.js";

const router = express.Router();

// Apply rate limiting to authentication routes
router.post("/register", authLimiter, registerUser);
router.post("/login", authLimiter, loginUser);

export default router;
