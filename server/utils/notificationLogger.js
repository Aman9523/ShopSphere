
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { getIO } from "./socket.js";

const createAdminNotification = async ({
  title,
  message,
  type,
  relatedOrder = null,
}) => {
  try {
    const admins = await User.find({
      role: "admin",
      isActive: { $ne: false },
    }).select("_id");
    if (admins.length === 0) return;

    // Create a notification for each admin
    const notifications = admins.map((admin) => ({
      recipient: admin._id,
      title,
      message,
      type,
      relatedOrder,
    }));

    const createdNotifications = await Notification.insertMany(
      notifications
    );

    // Send real-time notifications to connected clients
    try {
      const io = getIO();

      createdNotifications.forEach((notification) => {
        io.to(`admin_${notification.recipient}`).emit(
          "newNotification",
          notification
        );
      });
    } catch (socketError) {
      console.error(
        "Socket notification error:",
        socketError.message
      );
    }
  } catch (error) {
    // Notification failures should not interrupt the main operation
    console.error("Notification logging error:", error.message);
  }
};

export default createAdminNotification;
