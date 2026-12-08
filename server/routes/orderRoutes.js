import express from "express";
import{
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
  deleteOrder,
  getDashboardStats,
  getSalesAnalytics,
  updatePaymentStatus,
  getTopSellingProducts,
  getOrderStatusAnalytics,
  getPaymentAnalytics,
  getOrderFulfillmentAnalytics,
  cancelMyOrder,
  getOrderCancellationAnalytics,
  getReturnRefundAnalytics,
  requestReturn,
  getAdminReturnRequests,
  updateReturnRequest,
  processReturnRefund,
} from "../controllers/orderController.js";

import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { processDemoPayment } from "../controllers/paymentController.js";
const router = express.Router();

// Customer routes
router.post("/", protect, createOrder);
router.get("/myorders", protect, getMyOrders);
router.post("/demo-payment", protect, processDemoPayment);
router.put("/:id/cancel", protect, cancelMyOrder);
router.post(
    "/:id/return",
    protect,
    requestReturn
);

// Admin routes
router.get("/", protect, adminOnly, getAllOrders);
router.put("/:id", protect, adminOnly, updateOrderStatus);
router.delete("/:id", protect, adminOnly, deleteOrder);
router.get(
  "/admin/dashboard-stats",
  protect,
  adminOnly,
  getDashboardStats
);

// Admin sales analytics
router.get(
    "/admin/sales-analytics",
    protect,
    adminOnly,
    getSalesAnalytics
);

// Admin top-selling products
router.get(
  "/admin/top-products",
  protect,
  adminOnly,
  getTopSellingProducts
);

router.get(
    "/admin/fulfillment-analytics",
    protect,
    adminOnly,
    getOrderFulfillmentAnalytics
);

router.get(
    "/admin/return-refund-analytics",
    protect,
    adminOnly,
    getReturnRefundAnalytics
);

// Admin order cancellation analytics
router.get(
  "/admin/cancellation-analytics",
  protect,
  adminOnly,
  getOrderCancellationAnalytics
);

router.get(
    "/admin/returns",
    protect,
    adminOnly,
    getAdminReturnRequests
);

router.put(
    "/admin/returns/:id",
    protect,
    adminOnly,
    updateReturnRequest
);

router.put(
    "/admin/returns/:id/refund",
    protect,
    adminOnly,
    processReturnRefund
);

// Admin payment status update
router.put(
  "/:id/payment",
  protect,
  adminOnly,
  updatePaymentStatus
);

// Admin order status analytics
router.get(
  "/admin/status-analytics",
  protect,
  adminOnly,
  getOrderStatusAnalytics
);

router.get(
  "/admin/payment-analytics",
  protect,
  adminOnly,
  getPaymentAnalytics
);
export default router;