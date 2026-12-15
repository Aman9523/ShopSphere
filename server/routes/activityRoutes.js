
import express from "express";

import {
  getAdminActivities,
  getCustomerActivities,
} from "../controllers/activityController.js";

import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Get recent activities (admin only)
router.get("/admin", protect, adminOnly, getAdminActivities);

// Get activities for a specific customer (admin only)
router.get(
  "/customer/:id",
  protect,
  adminOnly,
  getCustomerActivities
);

export default router;
