import Order from "../models/Order.js";
import Product from "../models/Product.js";
import mongoose from "mongoose";
import User from "../models/User.js";
import logActivity from "../utils/activityLogger.js";
import createAdminNotification from "../utils/notificationLogger.js";
import createCustomerNotification from "../utils/customerNotificationLogger.js";

// Create a new order using MongoDB transaction
export const createOrder = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    let createdOrder;

    await session.withTransaction(async () => {
      const {
        orderItems,
        shippingAddress,
        paymentMethod,
      } = req.body;

      const allowedPaymentMethods = [
        "Cash on Delivery",
        "Demo Online Payment",
      ];

      const selectedPaymentMethod =
        paymentMethod || "Cash on Delivery";

      if (!allowedPaymentMethods.includes(selectedPaymentMethod)) {
        const error = new Error("Invalid payment method");
        error.statusCode = 400;
        throw error;
      }

      if (!Array.isArray(orderItems) || orderItems.length === 0) {
        const error = new Error("No order items found");
        error.statusCode = 400;
        throw error;
      }

      const verifiedItems = [];
      let totalPrice = 0;

      for (const item of orderItems) {
        const product = await Product.findById(item.product).session(session);

        if (!product) {
          const error = new Error("Product not found");
          error.statusCode = 404;
          throw error;
        }

        const quantity = Number(item.quantity);

        if (!Number.isInteger(quantity) || quantity < 1) {
          const error = new Error("Invalid product quantity");
          error.statusCode = 400;
          throw error;
        }

        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: product._id,
            stock: { $gte: quantity },
          },
          {
            $inc: { stock: -quantity },
          },
          {
            returnDocument: "after",
            session,
          }
        );

        if (!updatedProduct) {
          const error = new Error(
            `Insufficient stock for ${product.name}`
          );
          error.statusCode = 400;
          throw error;
        }

        verifiedItems.push({
          product: product._id,
          name: product.name,
          image: product.image,
          price: product.price,
          quantity,
        });

        totalPrice += product.price * quantity;
      }

      const orders = await Order.create(
        [
          {
            user: req.user._id,
            orderItems: verifiedItems,
            shippingAddress,
            paymentMethod: selectedPaymentMethod,

            // Expected delivery: 5 days after order placement
            expectedDeliveryDate: new Date(
              Date.now() + 5 * 24 * 60 * 60 * 1000
            ),

            totalPrice,
          },
        ],
        { session }
      );

      createdOrder = orders[0];
    });

    // Record activity after successful order creation
    await logActivity({
      action: "ORDER_PLACED",
      message: `${req.user.name || "A customer"} placed a new order`,
      relatedUser: req.user._id,
      relatedOrder: createdOrder._id,
      metadata: {
        totalPrice: createdOrder.totalPrice,
        paymentMethod: createdOrder.paymentMethod,
      },
    });

    // Notify admins about the new order
    await createAdminNotification({
      title: "New Order Received",
      message: `${req.user.name || "A customer"} placed a new order worth ₹${createdOrder.totalPrice}.`,
      type: "ORDER_PLACED",
      relatedOrder: createdOrder._id,
    });
    return res.status(201).json(createdOrder);

  } catch (error) {
    console.error("Order creation failed:", error);

    return res.status(error.statusCode || 500).json({
      message: error.statusCode
        ? error.message
        : "Unable to create order. Please try again.",
    });

  } finally {
    await session.endSession();
  }
};



// Get logged-in user's orders
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      user: req.user._id,
    }).populate("orderItems.product", "name image");

    res.status(200).json({
      orders,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};


// @desc Cancel an order (Customer)
// @route PUT /api/orders/:id/cancel
// @access Customer

export const cancelMyOrder = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const reason = req.body.reason?.trim();

    if (!reason) {
      return res.status(400).json({
        message: "Please provide a cancellation reason.",
      });
    }

    if (reason.length > 500) {
      return res.status(400).json({
        message: "Cancellation reason cannot exceed 500 characters.",
      });
    }

    let cancelledOrder;

    await session.withTransaction(async () => {
      const order = await Order.findOne({
        _id: req.params.id,
        user: req.user._id,
      }).session(session);

      if (!order) {
        const error = new Error("Order not found.");
        error.statusCode = 404;
        throw error;
      }

      if (!["Pending", "Processing"].includes(order.orderStatus)) {
        const error = new Error(
          "Only pending or processing orders can be cancelled."
        );
        error.statusCode = 400;
        throw error;
      }

      // Restore stock only once
      if (!order.stockRestored) {
        for (const item of order.orderItems) {
          const product = await Product.findById(item.product).session(session);

          if (!product) {
            const error = new Error(
              `Product not found while restoring stock: ${item.name}`
            );
            error.statusCode = 404;
            throw error;
          }

          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } },
            { session }
          );
        }

        order.stockRestored = true;
      }

      order.orderStatus = "Cancelled";

      order.cancellationDetails = {
        cancelledBy: "Customer",
        reason,
        cancelledAt: new Date(),
      };

      await order.save({ session });

      cancelledOrder = order;
    });

    await logActivity({
      action: "ORDER_STATUS_UPDATED",
      message: "Customer cancelled an order",
      relatedUser: req.user._id,
      relatedOrder: cancelledOrder._id,
      metadata: {
        orderStatus: "Cancelled",
        cancellationReason: reason,
      },
    });

    await createAdminNotification({
      title: "Order Cancelled",
      message: `${req.user.name || "A customer"} cancelled an order.`,
      type: "ORDER_STATUS_UPDATED",
      relatedOrder: cancelledOrder._id,
    });

    return res.status(200).json({
      message: "Order cancelled successfully.",
      order: cancelledOrder,
    });

  } catch (error) {
    console.error("Customer order cancellation error:", error);

    return res.status(error.statusCode || 500).json({
      message: error.statusCode
        ? error.message
        : "Unable to cancel order. Please try again.",
    });

  } finally {
    await session.endSession();
  }
};

// Get all orders (Admin)
export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find({})
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      orders,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Update order status (Admin)
// Update order status (Admin)
export const updateOrderStatus = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { orderStatus } = req.body;

    const allowedStatuses = [
      "Pending",
      "Processing",
      "Shipped",
      "Delivered",
      "Cancelled",
    ];

    if (!allowedStatuses.includes(orderStatus)) {
      return res.status(400).json({
        message: "Invalid order status",
      });
    }

    let updatedOrder;
    let previousOrderStatus;
    await session.withTransaction(async () => {
      const order = await Order.findById(req.params.id).session(session);

      if (!order) {
        const error = new Error("Order not found");
        error.statusCode = 404;
        throw error;
      }

      // Prevent reactivating cancelled orders
      // Define allowed order status transitions
      const allowedTransitions = {
        Pending: ["Processing", "Cancelled"],
        Processing: ["Shipped", "Cancelled"],
        Shipped: ["Delivered"],
        Delivered: [],
        Cancelled: [],
      };

      // Validate status transition
      if (
        order.orderStatus !== orderStatus &&
        !allowedTransitions[order.orderStatus]?.includes(orderStatus)
      ) {
        const error = new Error(
          `Cannot change order status from ${order.orderStatus} to ${orderStatus}`
        );

        error.statusCode = 400;
        throw error;
      }

      // Prevent cancelling shipped or delivered orders
      if (
        orderStatus === "Cancelled" &&
        ["Shipped", "Delivered"].includes(order.orderStatus)
      ) {
        const error = new Error(
          "Shipped or delivered orders cannot be cancelled"
        );
        error.statusCode = 400;
        throw error;
      }

      // Restore stock only once when cancelling
      if (
        orderStatus === "Cancelled" &&
        order.orderStatus !== "Cancelled" &&
        !order.stockRestored
      ) {
        for (const item of order.orderItems) {
          const product = await Product.findById(item.product).session(session);

          if (!product) {
            const error = new Error(
              `Product not found while restoring stock: ${item.name}`
            );
            error.statusCode = 404;
            throw error;
          }

          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } },
            { session }
          );
        }

        order.stockRestored = true;
      }

      previousOrderStatus = order.orderStatus;
      order.orderStatus = orderStatus;

      // Record cancellation details
      if (
        orderStatus === "Cancelled" &&
        previousOrderStatus !== "Cancelled"
      ) {
        order.cancellationDetails = {
          cancelledBy: "Admin",
          reason: req.body.reason?.trim() || "Cancelled by admin",
          cancelledAt: new Date(),
        };
      }

      // Record fulfillment timestamps
      if (orderStatus === "Processing" && !order.processingAt) {
        order.processingAt = new Date();
      }

      if (orderStatus === "Shipped" && !order.shippedAt) {
        order.shippedAt = new Date();
      }

      if (orderStatus === "Delivered" && !order.deliveredAt) {
        order.deliveredAt = new Date();
      }

      await order.save({ session });
      updatedOrder = order;

    });
    if (previousOrderStatus !== updatedOrder.orderStatus) {
      await logActivity({
        action: "ORDER_STATUS_UPDATED",
        message: `Order status changed to ${updatedOrder.orderStatus}`,
        relatedUser: updatedOrder.user,
        relatedOrder: updatedOrder._id,
        metadata: {
          orderStatus: updatedOrder.orderStatus,
          totalPrice: updatedOrder.totalPrice,
        },
      });
    }

    // Notify admins about order status changes
    if (previousOrderStatus !== updatedOrder.orderStatus) {
      await createAdminNotification({
        title: "Order Status Updated",
        message: `An order status has changed to ${updatedOrder.orderStatus}.`,
        type: "ORDER_STATUS_UPDATED",
        relatedOrder: updatedOrder._id,
      });
    }

    return res.status(200).json({
      message: "Order status updated successfully",
      order: updatedOrder,
    });

  } catch (error) {
    console.error("Order status update failed:", error);

    return res.status(error.statusCode || 500).json({
      message: error.statusCode
        ? error.message
        : "Unable to update order status. Please try again.",
    });

  } finally {
    await session.endSession();
  }
};

// Delete order (Admin)
// Delete order (Admin) with stock restoration
export const deleteOrder = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(req.params.id).session(session);

      if (!order) {
        const error = new Error("Order not found");
        error.statusCode = 404;
        throw error;
      }

      // Restore stock if it has not already been restored.
      // Delivered and shipped orders are not returned to inventory.
      const shouldRestoreStock =
        !order.stockRestored &&
        !["Shipped", "Delivered"].includes(order.orderStatus);

      if (shouldRestoreStock) {
        for (const item of order.orderItems) {
          const product = await Product.findById(item.product).session(session);

          if (!product) {
            const error = new Error(
              `Product not found while restoring stock: ${item.name}`
            );
            error.statusCode = 404;
            throw error;
          }

          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } },
            { session }
          );
        }
      }

      await order.deleteOne({ session });
    });

    return res.status(200).json({
      message: "Order deleted successfully",
    });

  } catch (error) {
    console.error("Order deletion failed:", error);

    return res.status(error.statusCode || 500).json({
      message: error.statusCode
        ? error.message
        : "Unable to delete order. Please try again.",
    });

  } finally {
    await session.endSession();
  }
};


// Get Admin Dashboard Statistics
export const getDashboardStats = async (req, res) => {
  try {
    const [
      totalProducts,
      totalUsers,
      totalOrders,
      revenueResult,
      recentOrders,
    ] = await Promise.all([
      Product.countDocuments(),
      User.countDocuments({ role: "user" }),
      Order.countDocuments(),

      Order.aggregate([
        {
          $match: {
            paymentStatus: "Paid",
            orderStatus: { $ne: "Cancelled" },
          },
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$totalPrice" },
          },
        },
      ]),

      Order.find()
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalProducts,
        totalUsers,
        totalOrders,
        totalRevenue: revenueResult[0]?.totalRevenue || 0,
      },
      recentOrders,
    });
  } catch (error) {
    console.error("Dashboard statistics error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard statistics",
    });
  }
};



// @desc Get sales analytics for a selected period
// @route GET /api/orders/admin/sales-analytics
// @access Admin

export const getSalesAnalytics = async (req, res) => {
  try {
    const currentDate = new Date();

    // Supported periods
    const allowedPeriods = ["7d", "30d", "90d", "12m"];

    const period = allowedPeriods.includes(req.query.period)
      ? req.query.period
      : "12m";

    let startDate;
    let groupUnit;

    // Determine date range and grouping
    switch (period) {
      case "7d":
        startDate = new Date(currentDate);
        startDate.setDate(startDate.getDate() - 6);
        groupUnit = "day";
        break;

      case "30d":
        startDate = new Date(currentDate);
        startDate.setDate(startDate.getDate() - 29);
        groupUnit = "day";
        break;

      case "90d":
        startDate = new Date(currentDate);
        startDate.setDate(startDate.getDate() - 89);
        groupUnit = "week";
        break;

      case "12m":
      default:
        startDate = new Date(
          currentDate.getFullYear(),
          currentDate.getMonth() - 11,
          1
        );
        groupUnit = "month";
        break;
    }

    // Aggregate sales data
    const salesResults = await Order.aggregate([
      {
        $match: {
          paymentStatus: "Paid",
          orderStatus: { $ne: "Cancelled" },
          createdAt: { $gte: startDate, $lte: currentDate },
        },
      },
      {
        $group: {
          _id: {
            $dateTrunc: {
              date: "$createdAt",
              unit: groupUnit,
              ...(groupUnit === "week"
                ? { startOfWeek: "monday" }
                : {}),
            },
          },
          revenue: { $sum: "$totalPrice" },
          orders: { $sum: 1 },
        },
      },
      {
        $sort: {
          _id: 1,
        },
      },
    ]);

    // Prepare chart data
    const analytics = [];

    if (period === "12m") {
      for (let i = 0; i < 12; i++) {
        const date = new Date(
          currentDate.getFullYear(),
          currentDate.getMonth() - 11 + i,
          1
        );

        const monthData = salesResults.find((item) => {
          const resultDate = new Date(item._id);

          return (
            resultDate.getFullYear() === date.getFullYear() &&
            resultDate.getMonth() === date.getMonth()
          );
        });

        analytics.push({
          month: date.toLocaleString("en-IN", {
            month: "short",
          }),
          year: date.getFullYear(),
          label: date.toLocaleString("en-IN", {
            month: "short",
            year: "2-digit",
          }),
          revenue: monthData?.revenue || 0,
          orders: monthData?.orders || 0,
        });
      }
    } else if (period === "90d") {
      const firstDay = new Date(startDate);

      // Move back to Monday to match MongoDB week grouping
      const day = firstDay.getDay();
      firstDay.setDate(
        firstDay.getDate() - (day === 0 ? 6 : day - 1)
      );
      firstDay.setHours(0, 0, 0, 0);

      for (
        let date = new Date(firstDay);
        date <= currentDate;
        date.setDate(date.getDate() + 7)
      ) {
        const bucketDate = new Date(date);

        const weekData = salesResults.find(
          (item) =>
            new Date(item._id).getTime() ===
            bucketDate.getTime()
        );

        analytics.push({
          month: bucketDate.toLocaleString("en-IN", {
            month: "short",
          }),
          year: bucketDate.getFullYear(),
          label: bucketDate.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
          }),
          revenue: weekData?.revenue || 0,
          orders: weekData?.orders || 0,
        });
      }
    } else {
      const totalDays = period === "7d" ? 7 : 30;

      for (let i = 0; i < totalDays; i++) {
        const date = new Date(startDate);
        date.setDate(date.getDate() + i);

        const dayData = salesResults.find((item) => {
          const resultDate = new Date(item._id);

          return (
            resultDate.getFullYear() === date.getFullYear() &&
            resultDate.getMonth() === date.getMonth() &&
            resultDate.getDate() === date.getDate()
          );
        });

        analytics.push({
          month: date.toLocaleString("en-IN", {
            month: "short",
          }),
          year: date.getFullYear(),
          label: date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
          }),
          revenue: dayData?.revenue || 0,
          orders: dayData?.orders || 0,
        });
      }
    }

    return res.status(200).json({
      success: true,
      period,
      analytics,
      monthlyAnalytics: analytics,
    });

  } catch (error) {
    console.error("Sales analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch sales analytics.",
    });
  }
};


// @desc Get top 5 best-selling products
// @route GET /api/orders/admin/top-products
// @access Admin

export const getTopSellingProducts = async (req, res) => {
  try {
    const topProducts = await Order.aggregate([
      {
        $match: {
          paymentStatus: "Paid",
          orderStatus: { $ne: "Cancelled" },
        },
      },
      {
        $unwind: "$orderItems",
      },
      {
        $group: {
          _id: "$orderItems.product",
          productName: { $first: "$orderItems.name" },
          image: { $first: "$orderItems.image" },
          totalQuantitySold: {
            $sum: "$orderItems.quantity",
          },
          totalRevenue: {
            $sum: {
              $multiply: [
                "$orderItems.price",
                "$orderItems.quantity",
              ],
            },
          },
        },
      },
      {
        $sort: {
          totalQuantitySold: -1,
        },
      },
      {
        $limit: 5,
      },
    ]);

    return res.status(200).json({
      success: true,
      count: topProducts.length,
      products: topProducts,
    });
  } catch (error) {
    console.error("Top-selling products error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch best-selling products.",
    });
  }
};


// @desc Update payment status (Admin)
// @route PUT /api/orders/:id/payment
// @access Admin

export const updatePaymentStatus = async (req, res) => {
  try {
    const { paymentStatus } = req.body;

    const allowedStatuses = ["Pending", "Paid", "Failed"];

    if (!allowedStatuses.includes(paymentStatus)) {
      return res.status(400).json({
        message: "Invalid payment status",
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    if (order.orderStatus === "Cancelled" && paymentStatus === "Paid") {
      return res.status(400).json({
        message: "Cancelled orders cannot be marked as paid",
      });
    }
    const previousPaymentStatus = order.paymentStatus;
    order.paymentStatus = paymentStatus;
    await order.save();
    // Record payment status activity only when status changes
    if (previousPaymentStatus !== order.paymentStatus) {
      await logActivity({
        action: "PAYMENT_STATUS_UPDATED",
        message: `Payment status changed to ${order.paymentStatus}`,
        relatedUser: order.user,
        relatedOrder: order._id,
        metadata: {
          paymentStatus: order.paymentStatus,
          totalPrice: order.totalPrice,
        },
      });
    }

    // Notify admins about payment status changes
    if (previousPaymentStatus !== order.paymentStatus) {
      await createAdminNotification({
        title: "Payment Status Updated",
        message: `An order payment status has changed to ${order.paymentStatus}.`,
        type: "PAYMENT_STATUS_UPDATED",
        relatedOrder: order._id,
      });
    }

    return res.status(200).json({
      message: "Payment status updated successfully",
      order,
    });
  } catch (error) {
    console.error("Payment status update error:", error);

    return res.status(500).json({
      message: "Failed to update payment status",
    });
  }
};


// @desc Get order status analytics
// @route GET /api/orders/admin/status-analytics
// @access Admin

export const getOrderStatusAnalytics = async (req, res) => {
  try {
    const statuses = [
      "Pending",
      "Processing",
      "Shipped",
      "Delivered",
      "Cancelled",
    ];

    const results = await Order.aggregate([
      {
        $group: {
          _id: "$orderStatus",
          count: { $sum: 1 },
        },
      },
    ]);

    const analytics = statuses.map((status) => {
      const result = results.find(
        (item) => item._id === status
      );

      return {
        status,
        count: result?.count || 0,
      };
    });

    return res.status(200).json({
      success: true,
      analytics,
    });
  } catch (error) {
    console.error("Order status analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch order status analytics.",
    });
  }
};


// @desc Get payment analytics for Admin Dashboard
// @route GET /api/orders/admin/payment-analytics
// @access Admin

export const getPaymentAnalytics = async (req, res) => {
  try {
    // Exclude cancelled orders from payment analytics
    const matchStage = {
      orderStatus: { $ne: "Cancelled" },
    };

    const [statusResults, methodResults] = await Promise.all([
      // Group payments by payment status
      Order.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: "$paymentStatus",
            count: { $sum: 1 },
            amount: { $sum: "$totalPrice" },
          },
        },
      ]),

      // Group payments by payment method
      Order.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: "$paymentMethod",
            totalOrders: { $sum: 1 },
            paidOrders: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "Paid"] }, 1, 0],
              },
            },
            paidAmount: {
              $sum: {
                $cond: [
                  { $eq: ["$paymentStatus", "Paid"] },
                  "$totalPrice",
                  0,
                ],
              },
            },
          },
        },
      ]),
    ]);

    const getStatusData = (status) =>
      statusResults.find((item) => item._id === status);

    const paidData = getStatusData("Paid");
    const pendingData = getStatusData("Pending");
    const failedData = getStatusData("Failed");

    const paymentMethods = [
      "Cash on Delivery",
      "Demo Online Payment",
    ];

    const methodAnalytics = paymentMethods.map((method) => {
      const result = methodResults.find(
        (item) => item._id === method
      );

      return {
        paymentMethod: method,
        totalOrders: result?.totalOrders || 0,
        paidOrders: result?.paidOrders || 0,
        paidAmount: result?.paidAmount || 0,
      };
    });

    return res.status(200).json({
      success: true,
      summary: {
        totalSuccessfulPayments: paidData?.count || 0,
        successfulPaymentAmount: paidData?.amount || 0,

        pendingPayments: pendingData?.count || 0,
        pendingPaymentAmount: pendingData?.amount || 0,

        failedPayments: failedData?.count || 0,
      },
      paymentMethods: methodAnalytics,
    });
  } catch (error) {
    console.error("Payment analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch payment analytics.",
    });
  }
};


// @desc Get order fulfillment analytics
// @route GET /api/orders/admin/fulfillment-analytics
// @access Admin

export const getOrderFulfillmentAnalytics = async (req, res) => {
  try {
    const [
      processingResults,
      deliveryResults,
      awaitingShipment,
      inTransit,
      deliveryPerformance,
      monthlyTrends,
    ] = await Promise.all([
      // Average time from order placement to shipment
      Order.aggregate([
        {
          $match: {
            shippedAt: { $ne: null, $exists: true },
            orderStatus: { $ne: "Cancelled" },
          },
        },
        {
          $project: {
            duration: {
              $divide: [
                { $subtract: ["$shippedAt", "$createdAt"] },
                1000 * 60 * 60 * 24,
              ],
            },
          },
        },
        {
          $group: {
            _id: null,
            averageDays: { $avg: "$duration" },
            totalOrders: { $sum: 1 },
          },
        },
      ]),

      // Average time from shipment to delivery
      Order.aggregate([
        {
          $match: {
            shippedAt: { $ne: null, $exists: true },
            deliveredAt: { $ne: null, $exists: true },
          },
        },
        {
          $project: {
            duration: {
              $divide: [
                { $subtract: ["$deliveredAt", "$shippedAt"] },
                1000 * 60 * 60 * 24,
              ],
            },
          },
        },
        {
          $group: {
            _id: null,
            averageDays: { $avg: "$duration" },
            totalOrders: { $sum: 1 },
          },
        },
      ]),

      // Orders awaiting shipment
      Order.countDocuments({
        orderStatus: "Processing",
      }),

      // Orders currently in transit
      Order.countDocuments({
        orderStatus: "Shipped",
      }),

      // On-time delivery performance
      Order.aggregate([
        {
          $match: {
            orderStatus: "Delivered",
            deliveredAt: { $ne: null, $exists: true },
            expectedDeliveryDate: { $ne: null, $exists: true },
          },
        },
        {
          $group: {
            _id: null,
            totalDelivered: { $sum: 1 },
            onTimeDeliveries: {
              $sum: {
                $cond: [
                  {
                    $lte: [
                      "$deliveredAt",
                      "$expectedDeliveryDate",
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),

      // Monthly order fulfillment trends
      Order.aggregate([
        {
          $match: {
            deliveredAt: { $ne: null, $exists: true },
          },
        },
        {
          $group: {
            _id: {
              $dateTrunc: {
                date: "$deliveredAt",
                unit: "month",
              },
            },
            deliveredOrders: { $sum: 1 },
            onTimeOrders: {
              $sum: {
                $cond: [
                  {
                    $lte: [
                      "$deliveredAt",
                      "$expectedDeliveryDate",
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
        {
          $sort: { _id: 1 },
        },
      ]),
    ]);

    const performance = deliveryPerformance[0] || {
      totalDelivered: 0,
      onTimeDeliveries: 0,
    };

    const totalDelivered = performance.totalDelivered;
    const onTimeDeliveries = performance.onTimeDeliveries;

    const onTimeDeliveryRate =
      totalDelivered > 0
        ? Number(
          ((onTimeDeliveries / totalDelivered) * 100).toFixed(2)
        )
        : 0;

    return res.status(200).json({
      success: true,

      summary: {
        averageProcessingDays:
          Number(
            (processingResults[0]?.averageDays || 0).toFixed(2)
          ),

        processingOrdersMeasured:
          processingResults[0]?.totalOrders || 0,

        averageDeliveryDays:
          Number(
            (deliveryResults[0]?.averageDays || 0).toFixed(2)
          ),

        deliveredOrdersMeasured:
          deliveryResults[0]?.totalOrders || 0,

        awaitingShipment,
        inTransit,

        totalDelivered,
        onTimeDeliveries,

        lateDeliveries: totalDelivered - onTimeDeliveries,

        onTimeDeliveryRate,
      },

      monthlyTrends: monthlyTrends.map((item) => ({
        month: item._id,
        deliveredOrders: item.deliveredOrders,
        onTimeOrders: item.onTimeOrders,
      })),
    });
  } catch (error) {
    console.error("Order fulfillment analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch order fulfillment analytics.",
    });
  }
};


// @desc Get order cancellation analytics
// @route GET /api/orders/admin/cancellation-analytics
// @access Admin

export const getOrderCancellationAnalytics = async (req, res) => {
  try {
    const [
      totalOrders,
      totalCancelledOrders,
      cancellationSources,
      cancellationReasons,
      monthlyTrends,
    ] = await Promise.all([
      Order.countDocuments(),

      Order.countDocuments({
        orderStatus: "Cancelled",
      }),

      // Customer vs Admin cancellations
      Order.aggregate([
        {
          $match: {
            orderStatus: "Cancelled",
          },
        },
        {
          $group: {
            _id: {
              $ifNull: [
                "$cancellationDetails.cancelledBy",
                "Unknown",
              ],
            },
            count: { $sum: 1 },
          },
        },
      ]),

      // Cancellation reasons
      Order.aggregate([
        {
          $match: {
            orderStatus: "Cancelled",
          },
        },
        {
          $group: {
            _id: {
              $ifNull: [
                "$cancellationDetails.reason",
                "Not specified",
              ],
            },
            count: { $sum: 1 },
          },
        },
        {
          $sort: { count: -1 },
        },
      ]),

      // Monthly cancellation trends
      Order.aggregate([
        {
          $match: {
            orderStatus: "Cancelled",
            "cancellationDetails.cancelledAt": {
              $ne: null,
              $exists: true,
            },
          },
        },
        {
          $group: {
            _id: {
              $dateTrunc: {
                date: "$cancellationDetails.cancelledAt",
                unit: "month",
              },
            },
            cancelledOrders: { $sum: 1 },
          },
        },
        {
          $sort: { _id: 1 },
        },
      ]),
    ]);

    const cancellationRate =
      totalOrders > 0
        ? Number(
          ((totalCancelledOrders / totalOrders) * 100).toFixed(2)
        )
        : 0;

    const getSourceCount = (source) =>
      cancellationSources.find((item) => item._id === source)?.count || 0;

    return res.status(200).json({
      success: true,

      summary: {
        totalOrders,
        totalCancelledOrders,
        cancellationRate,
        customerCancelled:
          getSourceCount("Customer"),
        adminCancelled:
          getSourceCount("Admin"),
        unknownSource:
          getSourceCount("Unknown"),
      },

      cancellationReasons: cancellationReasons.map((item) => ({
        reason: item._id || "Not specified",
        count: item.count,
      })),

      monthlyTrends: monthlyTrends.map((item) => ({
        month: item._id,
        cancelledOrders: item.cancelledOrders,
      })),
    });
  } catch (error) {
    console.error("Order cancellation analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch order cancellation analytics.",
    });
  }
};


// @desc Get return and refund analytics
// @route GET /api/orders/admin/return-refund-analytics
// @access Admin

export const getReturnRefundAnalytics = async (req, res) => {
  try {
    const [
      totalOrders,
      returnRequests,
      refundSummary,
      returnReasons,
      monthlyTrends,
    ] = await Promise.all([
      Order.countDocuments(),

      Order.aggregate([
        {
          $match: {
            "returnDetails.status": {
              $in: [
                "Requested",
                "Approved",
                "Rejected",
                "Refunded",
              ],
            },
          },
        },
        {
          $group: {
            _id: "$returnDetails.status",
            count: { $sum: 1 },
          },
        },
      ]),

      Order.aggregate([
        {
          $match: {
            "returnDetails.status": "Refunded",
          },
        },
        {
          $group: {
            _id: null,
            totalRefundedAmount: {
              $sum: "$returnDetails.refundAmount",
            },
            totalRefundedOrders: { $sum: 1 },
          },
        },
      ]),

      Order.aggregate([
        {
          $match: {
            "returnDetails.status": {
              $in: [
                "Requested",
                "Approved",
                "Rejected",
                "Refunded",
              ],
            },
          },
        },
        {
          $group: {
            _id: {
              $ifNull: [
                "$returnDetails.reason",
                "Not specified",
              ],
            },
            count: { $sum: 1 },
          },
        },
        {
          $sort: { count: -1 },
        },
      ]),

      Order.aggregate([
        {
          $match: {
            "returnDetails.requestedAt": {
              $exists: true,
              $ne: null,
            },
          },
        },
        {
          $group: {
            _id: {
              $dateTrunc: {
                date: "$returnDetails.requestedAt",
                unit: "month",
              },
            },
            returnRequests: { $sum: 1 },
          },
        },
        {
          $sort: { _id: 1 },
        },
      ]),
    ]);

    const getStatusCount = (status) =>
      returnRequests.find((item) => item._id === status)?.count || 0;

    const refundedData = refundSummary[0] || {
      totalRefundedAmount: 0,
      totalRefundedOrders: 0,
    };

    const totalReturnRequests = returnRequests.reduce(
      (total, item) => total + item.count,
      0
    );

    const returnRate =
      totalOrders > 0
        ? Number(
          ((totalReturnRequests / totalOrders) * 100).toFixed(2)
        )
        : 0;

    return res.status(200).json({
      success: true,

      summary: {
        totalOrders,
        totalReturnRequests,
        returnRate,
        pendingReturns: getStatusCount("Requested"),
        approvedReturns: getStatusCount("Approved"),
        rejectedReturns: getStatusCount("Rejected"),
        refundedOrders: refundedData.totalRefundedOrders,
        totalRefundedAmount: refundedData.totalRefundedAmount,
      },

      returnReasons: returnReasons.map((item) => ({
        reason: item._id || "Not specified",
        count: item.count,
      })),

      monthlyTrends: monthlyTrends.map((item) => ({
        month: item._id,
        returnRequests: item.returnRequests,
      })),
    });
  } catch (error) {
    console.error("Return and refund analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch return and refund analytics.",
    });
  }
};


// @desc Submit a customer return request
// @route POST /api/orders/:id/return
// @access Customer

export const requestReturn = async (req, res) => {
  try {
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a return reason.",
      });
    }

    if (reason.trim().length > 500) {
      return res.status(400).json({
        success: false,
        message: "Return reason cannot exceed 500 characters.",
      });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (order.orderStatus !== "Delivered" || !order.deliveredAt) {
      return res.status(400).json({
        success: false,
        message: "Only delivered orders are eligible for returns.",
      });
    }

    const returnDeadline =
      new Date(order.deliveredAt).getTime() +
      7 * 24 * 60 * 60 * 1000;

    if (Date.now() > returnDeadline) {
      return res.status(400).json({
        success: false,
        message: "The 7-day return window has expired.",
      });
    }

    if (
      order.returnDetails?.status &&
      order.returnDetails.status !== "Not Requested"
    ) {
      return res.status(400).json({
        success: false,
        message: "A return request has already been submitted for this order.",
      });
    }

    order.returnDetails = {
      status: "Requested",
      reason: reason.trim(),
      requestedAt: new Date(),
      processedAt: null,
      refundedAt: null,
      refundAmount: 0,
    };

    await order.save();


    // Log return request activity
    await logActivity({
      action: "RETURN_REQUESTED",
      message: `Customer requested a return for order #${order._id.toString().slice(-8).toUpperCase()}`,
      relatedUser: order.user,
      relatedOrder: order._id,
      metadata: {
        reason: order.returnDetails.reason,
        returnStatus: "Requested",
      },
    });

    // Notify all admins
    await createAdminNotification({
      title: "New Return Request",
      message: `A customer has requested a return for order #${order._id.toString().slice(-8).toUpperCase()}.`,
      type: "RETURN_REQUESTED",
      relatedOrder: order._id,
    });

    return res.status(201).json({
      success: true,
      message: "Return request submitted successfully.",
      order,
    });
  } catch (error) {
    console.error("Return request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit return request.",
    });
  }
};

// @desc Get all customer return requests
// @route GET /api/orders/admin/returns
// @access Admin

export const getAdminReturnRequests = async (req, res) => {
  try {
    const returnRequests = await Order.find({
      "returnDetails.status": {
        $in: ["Requested", "Approved", "Rejected", "Refunded"],
      },
    })
      .populate("user", "name email")
      .sort({ "returnDetails.requestedAt": -1 });

    return res.status(200).json({
      success: true,
      count: returnRequests.length,
      returnRequests,
    });
  } catch (error) {
    console.error("Get admin return requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch return requests.",
    });
  }
};

// @desc Approve or reject a customer return request
// @route PUT /api/orders/admin/returns/:id
// @access Admin

export const updateReturnRequest = async (req, res) => {
  try {
    const { status, adminNote } = req.body;

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid return request status.",
      });
    }

    if (
      adminNote !== undefined &&
      (typeof adminNote !== "string" || adminNote.trim().length > 500)
    ) {
      return res.status(400).json({
        success: false,
        message: "Admin note must be a string of at most 500 characters.",
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (order.returnDetails?.status !== "Requested") {
      return res.status(400).json({
        success: false,
        message: "Only pending return requests can be processed.",
      });
    }

    order.returnDetails.status = status;
    order.returnDetails.adminNote = adminNote?.trim() || "";
    order.returnDetails.processedAt = new Date();

    await order.save();

    // Log return decision activity
    await logActivity({
      action:
        status === "Approved"
          ? "RETURN_APPROVED"
          : "RETURN_REJECTED",
      message: `Return request ${status.toLowerCase()} for order #${order._id.toString().slice(-8).toUpperCase()}`,
      relatedUser: order.user,
      relatedOrder: order._id,
      metadata: {
        returnStatus: status,
        adminNote: order.returnDetails.adminNote,
      },
    });

        // Notify customer about the return decision
    await createCustomerNotification({
      recipient: order.user,
      title:
        status === "Approved"
          ? "Return Request Approved"
          : "Return Request Rejected",
      message:
        status === "Approved"
          ? `Your return request for order #${order._id
              .toString()
              .slice(-8)
              .toUpperCase()} has been approved.`
          : `Your return request for order #${order._id
              .toString()
              .slice(-8)
              .toUpperCase()} has been rejected.${
              order.returnDetails.adminNote
                ? ` Admin note: ${order.returnDetails.adminNote}`
                : ""
            }`,
      type:
        status === "Approved"
          ? "RETURN_APPROVED"
          : "RETURN_REJECTED",
      relatedOrder: order._id,
    });
    
    return res.status(200).json({
      success: true,
      message: `Return request ${status.toLowerCase()} successfully.`,
      order,
    });
  } catch (error) {
    console.error("Update return request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update return request.",
    });
  }
};

// @desc Mark an approved return request as refunded
// @route PUT /api/orders/admin/returns/:id/refund
// @access Admin

export const processReturnRefund = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (order.returnDetails?.status !== "Approved") {
      return res.status(400).json({
        success: false,
        message: "Only approved return requests can be refunded.",
      });
    }

    if (order.paymentStatus !== "Paid") {
      return res.status(400).json({
        success: false,
        message: "Only paid orders can receive a demo refund.",
      });
    }

    const refundAmount = Number(order.totalPrice);

    if (!Number.isFinite(refundAmount) || refundAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid refund amount.",
      });
    }

    order.returnDetails.status = "Refunded";
    order.returnDetails.refundAmount = refundAmount;
    order.returnDetails.refundedAt = new Date();
    order.returnDetails.processedAt = new Date();

    await order.save();

    await logActivity({
      action: "RETURN_REFUNDED",
      message: `Demo refund of ₹${refundAmount} recorded for order #${order._id
        .toString()
        .slice(-8)
        .toUpperCase()}`,
      relatedUser: order.user,
      relatedOrder: order._id,
      metadata: {
        returnStatus: "Refunded",
        refundAmount,
      },
    });

    // Notify customer that the demo refund has been processed
await createCustomerNotification({
  recipient: order.user,
  title: "Refund Processed",
  message: `Your demo refund of ₹${refundAmount} for order #${order._id
    .toString()
    .slice(-8)
    .toUpperCase()} has been successfully recorded.`,
  type: "RETURN_REFUNDED",
  relatedOrder: order._id,
});

    return res.status(200).json({
      success: true,
      message: "Demo refund recorded successfully.",
      refundAmount,
      order,
    });
  } catch (error) {
    console.error("Process return refund error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to process demo refund.",
    });
  }
};