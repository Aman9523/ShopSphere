
import Notification from "../models/Notification.js";
import { getIO } from "./socket.js";

const createCustomerNotification = async ({
  recipient,
  title,
  message,
  type,
  relatedOrder = null,
}) => {
  try {
    if (!recipient) return;

    // Save the notification for the customer
    const notification = await Notification.create({
      recipient,
      title,
      message,
      type,
      relatedOrder,
    });

    // Send real-time notification to the customer's private room
    try {
      const io = getIO();

      io.to(`user_${recipient}`).emit(
        "newNotification",
        notification
      );
    } catch (socketError) {
      console.error(
        "Customer socket notification error:",
        socketError.message
      );
    }
  } catch (error) {
    // Notification failures should not interrupt the main operation
    console.error(
      "Customer notification logging error:",
      error.message
    );
  }
};

export default createCustomerNotification;
