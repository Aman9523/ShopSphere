
import express from "express";

import {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
   getLowStockProducts,
   getProductPerformance,
   getInventoryAnalytics
} from "../controllers/productController.js";

import {
    protect,
    adminOnly,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public routes
router.get("/", getProducts);
// Admin-only low-stock products route
router.get(
    "/admin/low-stock",
    protect,
    adminOnly,
    getLowStockProducts
);

// Admin-only product performance analytics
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

router.get("/:id", getProductById);

// Admin-only routes
router.post("/", protect, adminOnly, createProduct);
router.put("/:id", protect, adminOnly, updateProduct);
router.delete("/:id", protect, adminOnly, deleteProduct);

export default router;
