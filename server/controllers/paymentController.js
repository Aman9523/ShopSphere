
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import logActivity from "../utils/activityLogger.js";
import createAdminNotification from "../utils/notificationLogger.js";
import createCustomerNotification from "../utils/customerNotificationLogger.js";


export const processDemoPayment = async (req, res) => {
  let session;

  try {
    if (process.env.NODE_ENV === "production") {
      return res.status(403).json({
        message: "Demo payments are disabled in production",
      });
    }

    const { orderId, outcome } = req.body;

    if (
      !mongoose.Types.ObjectId.isValid(orderId) ||
      !["success", "failure"].includes(outcome)
    ) {
      return res.status(400).json({
        message: "Invalid demo payment request",
      });
    }

    session = await mongoose.startSession();

    let updatedOrder;

    await session.withTransaction(async () => {
      const order = await Order.findOne({
        _id: orderId,
        user: req.user._id,
      }).session(session);

      if (!order) {
        const error = new Error("Order not found");
        error.statusCode = 404;
        throw error;
      }

      if (order.paymentMethod !== "Demo Online Payment") {
        const error = new Error(
          "This order does not use demo online payment"
        );
        error.statusCode = 400;
        throw error;
      }

      if (
        order.paymentStatus !== "Pending" ||
        order.orderStatus !== "Pending"
      ) {
        const error = new Error(
          "Payment has already been processed or order is not pending"
        );
        error.statusCode = 400;
        throw error;
      }

      if (outcome === "success") {
        order.paymentStatus = "Paid";
      } else {
        if (order.stockRestored) {
          const error = new Error("Order stock has already been restored");
          error.statusCode = 400;
          throw error;
        }
        for (const item of order.orderItems) {
          const product = await Product.findById(item.product)
            .session(session);

          if (!product) {
            const error = new Error(
              "A product in this order could not be found"
            );
            error.statusCode = 404;
            throw error;
          }

          product.stock += item.quantity;
          await product.save({ session });
        }

        order.paymentStatus = "Failed";
        order.orderStatus = "Cancelled";
        order.stockRestored = true;
      }

      await order.save({ session });
      updatedOrder = order;
    });
    // Send customer payment notification
    try {
      await createCustomerNotification({
        recipient: updatedOrder.user,
        title: "Demo Payment Updated",
        message: `Your demo payment for order #${updatedOrder._id
          .toString()
          .slice(-8)
          .toUpperCase()} is ${updatedOrder.paymentStatus}.`,
        type: "PAYMENT_STATUS_UPDATED",
        relatedOrder: updatedOrder._id,
      });
    } catch (notificationError) {
      console.error("Customer payment notification failed:", notificationError);
    }

    // Record payment activity
    try {
      await logActivity({
        action: "PAYMENT_STATUS_UPDATED",
        message: `Demo payment ${updatedOrder.paymentStatus}`,
        relatedUser: updatedOrder.user,
        relatedOrder: updatedOrder._id,
        metadata: {
          paymentStatus: updatedOrder.paymentStatus,
          totalPrice: updatedOrder.totalPrice,
          paymentMethod: updatedOrder.paymentMethod,
        },
      });
    } catch (activityError) {
      console.error("Demo payment activity logging failed:", activityError);
    }
    // Notify admins about demo payment status
    try {
      await createAdminNotification({
        title: "Demo Payment Updated",
        message: `An order's demo payment status is now ${updatedOrder.paymentStatus}.`,
        type: "PAYMENT_STATUS_UPDATED",
        relatedOrder: updatedOrder._id,
      });
    } catch (notificationError) {
      console.error("Admin payment notification failed:", notificationError);
    }

    return res.status(200).json({
      message:
        outcome === "success"
          ? "Demo payment successful"
          : "Demo payment failed and stock restored",
      order: updatedOrder,
    });
  } catch (error) {
    console.error("Demo payment error:", error);

    return res.status(error.statusCode || 500).json({
      message: error.message || "Unable to process demo payment",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};
