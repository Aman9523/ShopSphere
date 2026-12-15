
import Activity from "../models/Activity.js";

const logActivity = async ({
  action,
  message,
  relatedUser = null,
  relatedOrder = null,
  metadata = {},
}) => {
  try {
    const safeMetadata =
      metadata &&
      typeof metadata === "object" &&
      !Array.isArray(metadata)
        ? metadata
        : {};

    await Activity.create({
      action,
      message,
      relatedUser,
      relatedOrder,
      metadata: safeMetadata,
    });
  } catch (error) {
    // Activity logging should not interrupt the main operation.
    console.error("Activity logging error:", error.message);
  }
};

export default logActivity;
