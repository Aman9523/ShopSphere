
import User from "../models/User.js";
import Order from "../models/Order.js";
// @desc Get customer analytics
// @route GET /api/users/admin/customer-analytics
// @access Admin

export const getCustomerAnalytics = async (req, res) => {
  try {
    const now = new Date();

    // Start of the current month
    const startOfMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );

    // Start of the month 11 months ago
    const startDate = new Date(
      now.getFullYear(),
      now.getMonth() - 11,
      1
    );

    // Total registered customers (excluding admins)
    const totalCustomers = await User.countDocuments({
      role: "user",
    });

    // Customers registered this month
    const newCustomersThisMonth = await User.countDocuments({
      role: "user",
      createdAt: {
        $gte: startOfMonth,
      },
    });

    // Monthly customer registrations for the last 12 months
    const monthlyResults = await User.aggregate([
      {
        $match: {
          role: "user",
          createdAt: {
            $gte: startDate,
          },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          customers: { $sum: 1 },
        },
      },
      {
        $sort: {
          "_id.year": 1,
          "_id.month": 1,
        },
      },
    ]);

    const monthlyAnalytics = [];

    for (let i = 0; i < 12; i++) {
      const date = new Date(
        startDate.getFullYear(),
        startDate.getMonth() + i,
        1
      );

      const year = date.getFullYear();
      const month = date.getMonth() + 1;

      const result = monthlyResults.find(
        (item) =>
          item._id.year === year &&
          item._id.month === month
      );

      monthlyAnalytics.push({
        year,
        month: date.toLocaleString("en-IN", {
          month: "short",
        }),
        customers: result?.customers || 0,
      });
    }

    return res.status(200).json({
      success: true,
      totalCustomers,
      newCustomersThisMonth,
      monthlyAnalytics,
    });
  } catch (error) {
    console.error("Customer analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch customer analytics.",
    });
  }
};


// @desc Get customer segmentation analytics
// @route GET /api/users/admin/customer-segmentation
// @access Admin

export const getCustomerSegmentation = async (req, res) => {
  try {
    const HIGH_VALUE_THRESHOLD = 10000;

    // Active and inactive customers
    const [
      activeCustomers,
      inactiveCustomers,
      totalCustomers,
      customersWithOrders,
      repeatCustomerResults,
      highValueCustomerResults,
    ] = await Promise.all([
      User.countDocuments({
        role: "user",
        isActive: { $ne: false },
      }),

      User.countDocuments({
        role: "user",
        isActive: false,
      }),

      User.countDocuments({
        role: "user",
      }),

      Order.distinct("user"),

      // Customers with at least 2 non-cancelled orders
      Order.aggregate([
        {
          $match: {
            orderStatus: { $ne: "Cancelled" },
          },
        },
        {
          $group: {
            _id: "$user",
            totalOrders: { $sum: 1 },
          },
        },
        {
          $match: {
            totalOrders: { $gte: 2 },
          },
        },
        {
          $count: "total",
        },
      ]),

      // Customers spending at least ₹10,000
      // on paid, non-cancelled orders
      Order.aggregate([
        {
          $match: {
            paymentStatus: "Paid",
            orderStatus: { $ne: "Cancelled" },
          },
        },
        {
          $group: {
            _id: "$user",
            totalSpent: { $sum: "$totalPrice" },
          },
        },
        {
          $match: {
            totalSpent: { $gte: HIGH_VALUE_THRESHOLD },
          },
        },
        {
          $count: "total",
        },
      ]),
    ]);

    // Customers who have never placed an order
    const customersWithOrdersSet = new Set(
      customersWithOrders.map((id) => id.toString())
    );

    const customersWithoutOrders = await User.countDocuments({
      role: "user",
      _id: {
        $nin: Array.from(customersWithOrdersSet),
      },
    });

    const repeatCustomers =
      repeatCustomerResults[0]?.total || 0;

    const highValueCustomers =
      highValueCustomerResults[0]?.total || 0;

    return res.status(200).json({
      success: true,
      totalCustomers,
      activeCustomers,
      inactiveCustomers,
      customersWithoutOrders,
      repeatCustomers,
      highValueCustomers,
      highValueThreshold: HIGH_VALUE_THRESHOLD,
    });
  } catch (error) {
    console.error("Customer segmentation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch customer segmentation.",
    });
  }
};


// @desc Get customer retention analytics
// @route GET /api/users/admin/customer-retention
// @access Admin

export const getCustomerRetention = async (req, res) => {
  try {
    const now = new Date();

    const CHURN_DAYS = 90;

    const churnDate = new Date(
      now.getTime() - CHURN_DAYS * 24 * 60 * 60 * 1000
    );

    // Get order counts for each customer
    const customerOrderResults = await Order.aggregate([
      {
        $match: {
          orderStatus: { $ne: "Cancelled" },
        },
      },
      {
        $group: {
          _id: "$user",
          totalOrders: { $sum: 1 },
          lastOrderDate: { $max: "$createdAt" },
        },
      },
    ]);

    const totalCustomersWithOrders = customerOrderResults.length;

    const oneTimeCustomers = customerOrderResults.filter(
      (customer) => customer.totalOrders === 1
    ).length;

    const returningCustomers = customerOrderResults.filter(
      (customer) => customer.totalOrders >= 2
    ).length;

    const retentionRate =
      totalCustomersWithOrders > 0
        ? Number(
            (
              (returningCustomers / totalCustomersWithOrders) *
              100
            ).toFixed(2)
          )
        : 0;

    // Customers whose last order was more than 90 days ago
    const churnedCustomers = customerOrderResults.filter(
      (customer) => customer.lastOrderDate < churnDate
    ).length;

    // Monthly repeat purchase trends for the last 12 months
    const startDate = new Date(
      now.getFullYear(),
      now.getMonth() - 11,
      1
    );

    const monthlyRepeatResults = await Order.aggregate([
      {
        $match: {
          orderStatus: { $ne: "Cancelled" },
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            user: "$user",
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          orders: { $sum: 1 },
        },
      },
      {
        $match: {
          orders: { $gte: 2 },
        },
      },
      {
        $group: {
          _id: {
            year: "$_id.year",
            month: "$_id.month",
          },
          repeatCustomers: { $sum: 1 },
        },
      },
      {
        $sort: {
          "_id.year": 1,
          "_id.month": 1,
        },
      },
    ]);

    const monthlyRepeatPurchases = [];

    for (let i = 0; i < 12; i++) {
      const date = new Date(
        startDate.getFullYear(),
        startDate.getMonth() + i,
        1
      );

      const year = date.getFullYear();
      const month = date.getMonth() + 1;

      const result = monthlyRepeatResults.find(
        (item) =>
          item._id.year === year &&
          item._id.month === month
      );

      monthlyRepeatPurchases.push({
        year,
        month: date.toLocaleString("en-IN", {
          month: "short",
        }),
        repeatCustomers: result?.repeatCustomers || 0,
      });
    }

    return res.status(200).json({
      success: true,
      totalCustomersWithOrders,
      oneTimeCustomers,
      returningCustomers,
      retentionRate,
      churnedCustomers,
      churnDays: CHURN_DAYS,
      monthlyRepeatPurchases,
    });
  } catch (error) {
    console.error("Customer retention analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch customer retention analytics.",
    });
  }
};


// @desc Get customer lifetime value analytics
// @route GET /api/users/admin/customer-lifetime-value
// @access Admin

export const getCustomerLifetimeValue = async (req, res) => {
  try {
    // Calculate lifetime spending for each customer
    // Only paid and non-cancelled orders are included
    const customerLifetimeResults = await Order.aggregate([
      {
        $match: {
          paymentStatus: "Paid",
          orderStatus: { $ne: "Cancelled" },
        },
      },
      {
        $group: {
          _id: "$user",
          totalSpent: { $sum: "$totalPrice" },
          totalOrders: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: User.collection.name,
          localField: "_id",
          foreignField: "_id",
          as: "customer",
        },
      },
      {
        $unwind: {
          path: "$customer",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 1,
          customerName: "$customer.name",
          email: "$customer.email",
          totalSpent: 1,
          totalOrders: 1,
        },
      },
      {
        $sort: {
          totalSpent: -1,
        },
      },
    ]);

    // Total revenue from all paid customer orders
    const totalCustomerRevenue = customerLifetimeResults.reduce(
      (total, customer) => total + customer.totalSpent,
      0
    );

    // Number of customers with at least one paid order
    const customersWithPaidOrders = customerLifetimeResults.length;

    // Average Customer Lifetime Value
    const averageLifetimeValue =
      customersWithPaidOrders > 0
        ? Number(
            (
              totalCustomerRevenue / customersWithPaidOrders
            ).toFixed(2)
          )
        : 0;

    // Top 5 highest-value customers
    const topCustomers = customerLifetimeResults
      .slice(0, 5)
      .map((customer) => ({
        customerId: customer._id,
        name: customer.customerName || "Unknown Customer",
        email: customer.email || "N/A",
        totalSpent: Number(customer.totalSpent.toFixed(2)),
        totalOrders: customer.totalOrders,
      }));

    // Customer spending categories
    const spendingCategories = [
      {
        category: "Bronze",
        range: "Below ₹5,000",
        customers: 0,
      },
      {
        category: "Silver",
        range: "₹5,000 – ₹9,999",
        customers: 0,
      },
      {
        category: "Gold",
        range: "₹10,000 – ₹24,999",
        customers: 0,
      },
      {
        category: "Platinum",
        range: "₹25,000 and above",
        customers: 0,
      },
    ];

    customerLifetimeResults.forEach((customer) => {
      if (customer.totalSpent < 5000) {
        spendingCategories[0].customers++;
      } else if (customer.totalSpent < 10000) {
        spendingCategories[1].customers++;
      } else if (customer.totalSpent < 25000) {
        spendingCategories[2].customers++;
      } else {
        spendingCategories[3].customers++;
      }
    });

    return res.status(200).json({
      success: true,
      totalCustomerRevenue: Number(
        totalCustomerRevenue.toFixed(2)
      ),
      customersWithPaidOrders,
      averageLifetimeValue,
      topCustomers,
      spendingCategories,
    });
  } catch (error) {
    console.error("Customer lifetime value error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch customer lifetime value analytics.",
    });
  }
};
