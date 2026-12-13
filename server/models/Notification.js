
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
      minlength: 2,
      maxlength: 100,
    },

    message: {
      type: String,
      required: [true, "Notification message is required"],
      trim: true,
      minlength: 2,
      maxlength: 1000,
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

notificationSchema.index({ recipient: 1, createdAt: -1 });

notificationSchema.index({ recipient: 1, isRead: 1 });

const Notification = mongoose.model(
  "Notification",
  notificationSchema
);

export default Notification;
