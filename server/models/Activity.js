
import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
  {
    action: {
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
    message: {
      type: String,
      required: true,
      trim: true,
    },

    relatedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    relatedOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

const Activity = mongoose.model("Activity", activitySchema);

export default Activity;
