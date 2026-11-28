import Order from "../models/Order.js";
import Product from "../models/Product.js";
import mongoose from "mongoose";
// Create a new order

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
            totalPrice,
          },
        ],
        { session }
      );

      createdOrder = orders[0];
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

      order.orderStatus = orderStatus;

      await order.save({ session });

      updatedOrder = order;
    });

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