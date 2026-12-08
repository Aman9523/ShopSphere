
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

// Get recent admin activities
router.get("/admin", protect, adminOnly, getAdminActivities);

// Get activities for a specific customer
router.get(
    "/customer/:id",
    protect,
    adminOnly,
    getCustomerActivities
);

export default router;
