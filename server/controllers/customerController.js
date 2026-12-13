
import User from "../models/User.js";
import Order from "../models/Order.js";

// Get all registered customers (Admin only)
export const getAllCustomers = async (req, res) => {
  try {
    const {
      keyword = "",
      page = 1,
      limit = 10,
    } = req.query;

    const pageNumber = Math.max(1, Number(page) || 1);
    const limitNumber = Math.min(
      50,
      Math.max(1, Number(limit) || 10)
    );

    const searchFilter = {
      role: "user",
    };

    const searchKeyword =
      typeof keyword === "string" ? keyword.trim() : "";

    if (searchKeyword) {
      const escapedKeyword = searchKeyword.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      searchFilter.$or = [
        { name: { $regex: escapedKeyword, $options: "i" } },
        { email: { $regex: escapedKeyword, $options: "i" } },
      ];
    }

    const totalCustomers = await User.countDocuments(searchFilter);

    const customers = await User.find(searchFilter)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip((pageNumber - 1) * limitNumber)
      .limit(limitNumber);

    res.status(200).json({
      success: true,
      customers,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalCustomers / limitNumber),
      totalCustomers,
    });
  } catch (error) {
    console.error("Get customers error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch customers",
    });
  }
};



// Get customer details, order history and purchase insights (Admin only)
export const getCustomerDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const customer = await User.findOne({
      _id: id,
      role: "user",
    }).select("-password");

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const orders = await Order.find({ user: customer._id })
      .populate("orderItems.product", "name image")
      .sort({ createdAt: -1 });

    const totalOrders = orders.length;

    // Only paid, non-cancelled orders count as customer spending.
    const completedPayments = orders.filter(
      (order) =>
        order.paymentStatus === "Paid" &&
        order.orderStatus !== "Cancelled"
    );

    const totalSpent = completedPayments.reduce(
      (total, order) => total + order.totalPrice,
      0
    );

    const averageOrderValue =
      completedPayments.length > 0
        ? totalSpent / completedPayments.length
        : 0;

    const lastOrderDate =
      orders.length > 0 ? orders[0].createdAt : null;

    // Calculate most frequently purchased products.
    const productPurchases = {};

    orders
      .filter((order) => order.orderStatus !== "Cancelled")
      .forEach((order) => {
        order.orderItems.forEach((item) => {
          const productId = item.product?._id?.toString() ||
            item.product?.toString() ||
            item.name;

          if (!productPurchases[productId]) {
            productPurchases[productId] = {
              productId,
              name: item.name,
              image: item.image || item.product?.image || "",
              quantity: 0,
              totalSpent: 0,
            };
          }

          productPurchases[productId].quantity += item.quantity;
          productPurchases[productId].totalSpent +=
            item.price * item.quantity;
        });
      });

    const mostPurchasedProducts = Object.values(productPurchases)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    res.status(200).json({
      success: true,
      customer,
      statistics: {
        totalOrders,
        totalSpent,
        averageOrderValue,
        lastOrderDate,
        pendingOrders: orders.filter(
          (order) => order.orderStatus === "Pending"
        ).length,
        deliveredOrders: orders.filter(
          (order) => order.orderStatus === "Delivered"
        ).length,
        mostPurchasedProducts,
      },
      orders,
    });
  } catch (error) {
    console.error("Get customer details error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch customer details",
    });
  }
};


// Activate or deactivate a customer account (Admin only)
export const updateCustomerStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid account status.",
      });
    }

    const customer = await User.findOne({
      _id: id,
      role: "user",
    }).select("-password");

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    customer.isActive = isActive;
    await customer.save();

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Customer account activated successfully."
        : "Customer account deactivated successfully.",
      customer,
    });
  } catch (error) {
    console.error("Update customer status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update customer account status.",
    });
  }
};
