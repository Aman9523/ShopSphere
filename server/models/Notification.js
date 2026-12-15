
import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: {
      type: String,
      required: [true, "Notification title is required"],
      trim: true,
      minlength: [2, "Notification title must contain at least 2 characters"],
      maxlength: [100, "Notification title cannot exceed 100 characters"],
    },

    message: {
      type: String,
      required: [true, "Notification message is required"],
      trim: true,
      minlength: [2, "Notification message must contain at least 2 characters"],
      maxlength: [1000, "Notification message cannot exceed 1000 characters"],
    },

    type: {
      type: String,
      enum: [
        "USER_REGISTERED",
        "ORDER_PLACED",
        "ORDER_STATUS_UPDATED",
        "PAYMENT_STATUS_UPDATED",
        "RETURN_REQUESTED",
        "RETURN_APPROVED",
        "RETURN_REJECTED",
        "RETURN_REFUNDED",
      ],
      required: true,
    },

    relatedOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },

    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Efficient notification queries
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, isRead: 1 });

const Notification = mongoose.model(
  "Notification",
  notificationSchema
);

export default Notification;
