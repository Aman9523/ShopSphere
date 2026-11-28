
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";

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
