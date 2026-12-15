
import express from "express";

import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getLowStockProducts,
  getProductPerformance,
  getInventoryAnalytics,
} from "../controllers/productController.js";

import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public routes
router.get("/", getProducts);

// Admin-only analytics routes
router.get(
  "/admin/low-stock",
  protect,
  adminOnly,
  getLowStockProducts
);

router.get(
  "/admin/performance",
  protect,
  adminOnly,
  getProductPerformance
);

router.get(
  "/admin/inventory-analytics",
  protect,
  adminOnly,
  getInventoryAnalytics
);

// Admin-only product management routes
router.post("/", protect, adminOnly, createProduct);
router.put("/:id", protect, adminOnly, updateProduct);
router.delete("/:id", protect, adminOnly, deleteProduct);

// Public product details route
router.get("/:id", getProductById);

export default router;
