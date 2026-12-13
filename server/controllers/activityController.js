import mongoose from "mongoose";
import Activity from "../models/Activity.js";
import User from "../models/User.js";
// @desc Get recent admin activities
// @route GET /api/activities/admin
// @access Admin
export const getAdminActivities = async (req, res) => {
  try {
    const activities = await Activity.find()
      .populate("relatedUser", "name email")
      .populate("relatedOrder", "totalPrice orderStatus paymentStatus")
      .sort({ createdAt: -1 })
      .limit(20);

    return res.status(200).json({
      success: true,
      count: activities.length,
      activities,
    });
  } catch (error) {
    console.error("Get admin activities error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch admin activities.",
    });
  }
};


// @desc Get activities for a specific customer
// @route GET /api/activities/customer/:id
// @access Admin
export const getCustomerActivities = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID.",
      });
    }

    const customer = await User.findOne({
      _id: id,
      role: "user",
    }).select("_id");

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    const activities = await Activity.find({
      relatedUser: customer._id,
    })
      .populate("relatedUser", "name email")
      .populate("relatedOrder", "totalPrice orderStatus paymentStatus")
      .sort({ createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      count: activities.length,
      activities,
    });
  } catch (error) {
    console.error("Get customer activities error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch customer activities.",
    });
  }
};
// ```

// This endpoint will retrieve up to 50 activities for the selected customer, newest first.

// **Do these two changes and reply `done`.** Next, we'll connect the endpoint to your activity routes.
