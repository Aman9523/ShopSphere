
import express from "express";
import User from "../models/User.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import {
    getCustomerAnalytics,
    getCustomerSegmentation,
    getCustomerRetention,
    getCustomerLifetimeValue,
} from "../controllers/customerAnalyticsController.js";
import {
    getAllCustomers,
    getCustomerDetails,
    updateCustomerStatus,
} from "../controllers/customerController.js";

const router = express.Router();

// Get logged-in user profile
router.get("/profile", protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Profile fetched successfully",
    user: req.user,
  });
});

// Get total customer count (Admin only)
router.get("/admin/count", protect, adminOnly, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: "user" });

    res.status(200).json({
      success: true,
      totalUsers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch user count",
    });
  }
});

// Get customer analytics (Admin only)
router.get(
  "/admin/customer-analytics",
  protect,
  adminOnly,
  getCustomerAnalytics
);

router.get(
    "/admin/customer-segmentation",
    protect,
    adminOnly,
    getCustomerSegmentation
);

// Get all customers (Admin only)
router.get(
  "/admin/customers",
  protect,
  adminOnly,
  getAllCustomers
);

// Get customer details and order history (Admin only)
router.get(
  "/admin/customers/:id",
  protect,
  adminOnly,
  getCustomerDetails
);

// Update customer account status (Admin only)
router.put(
    "/admin/customers/:id/status",
    protect,
    adminOnly,
    updateCustomerStatus
);

router.get(
    "/admin/customer-retention",
    protect,
    adminOnly,
    getCustomerRetention
);

router.get(
    "/admin/customer-lifetime-value",
    protect,
    adminOnly,
    getCustomerLifetimeValue
);

export default router;
