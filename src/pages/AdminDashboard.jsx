
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  PlusCircle,
  ShoppingBag,
  LayoutDashboard,
  Users,
  IndianRupee,
  TrendingUp,
  RefreshCw,
  AlertTriangle,
  BarChart3,
  Trophy,
  ListChecks,
  UserPlus,
  CreditCard,
  Activity,
  Clock,
  UserCheck,
  UserX,
  ShoppingCart,
  Repeat,
  Crown,
} from "lucide-react";
import API from "../services/api";
import "./AdminDashboard.css";

function AdminDashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalUsers: 0,
    totalRevenue: 0,
    recentOrders: [],
  });

  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [salesAnalytics, setSalesAnalytics] = useState([]);
  const [selectedPeriod, setSelectedPeriod] = useState("12m");
  const [topProducts, setTopProducts] = useState([]);
  const [orderStatusAnalytics, setOrderStatusAnalytics] = useState([]);
  const [paymentAnalytics, setPaymentAnalytics] = useState(null);

  // Admin Activity Feed
  const [activities, setActivities] = useState([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState("");
  const [customerAnalytics, setCustomerAnalytics] = useState({
    totalCustomers: 0,
    newCustomersThisMonth: 0,
    monthlyAnalytics: [],
  });

  const [customerSegmentation, setCustomerSegmentation] = useState(null);
  const [segmentationLoading, setSegmentationLoading] = useState(true);

  const [customerLifetimeValue, setCustomerLifetimeValue] = useState(null);
  const [clvLoading, setClvLoading] = useState(true);

  const [productPerformance, setProductPerformance] = useState(null);
  const [productPerformanceLoading, setProductPerformanceLoading] = useState(true);

  const [inventoryAnalytics, setInventoryAnalytics] = useState(null);
  const [inventoryLoading, setInventoryLoading] = useState(true);

  const [customerRetention, setCustomerRetention] = useState(null);
  const [retentionLoading, setRetentionLoading] = useState(true);

  const [fulfillmentAnalytics, setFulfillmentAnalytics] = useState(null);
  const [fulfillmentLoading, setFulfillmentLoading] = useState(true);

  const [cancellationAnalytics, setCancellationAnalytics] = useState(null);
  const [cancellationLoading, setCancellationLoading] = useState(true);

  const [returnRefundAnalytics, setReturnRefundAnalytics] = useState(null);
  const [returnRefundLoading, setReturnRefundLoading] = useState(true);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lowStockError, setLowStockError] = useState("");
  const [salesError, setSalesError] = useState("");
  const [topProductsError, setTopProductsError] = useState("");
  const [orderStatusError, setOrderStatusError] = useState("");
  const [customerAnalyticsError, setCustomerAnalyticsError] = useState("");

  // Fetch sales analytics for the selected period
  const fetchSalesAnalytics = async (period = selectedPeriod) => {
    try {
      setSalesError("");

      const response = await API.get("/orders/admin/sales-analytics", {
        params: { period },
      });

      setSalesAnalytics(
        response.data.analytics ||
        response.data.monthlyAnalytics ||
        []
      );
    } catch (err) {
      setSalesError(
        err.response?.data?.message ||
        "Failed to load sales analytics."
      );
    }
  };

  // Fetch Payment Analytics
  const fetchPaymentAnalytics = async () => {
    try {
      const response = await API.get(
        "/orders/admin/payment-analytics"
      );

      setPaymentAnalytics(response.data);
    } catch (error) {
      console.error("Payment analytics error:", error);
    }
  };

  // Fetch Admin Activities
  const fetchActivities = async () => {
    try {
      setActivityLoading(true);
      setActivityError("");

      const response = await API.get("/activities/admin");

      setActivities(response.data.activities || []);
    } catch (error) {
      setActivityError(
        error.response?.data?.message ||
        "Failed to load admin activities."
      );
    } finally {
      setActivityLoading(false);
    }
  };

  // Fetch dashboard data
  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      setError("");
      setLowStockError("");
      setTopProductsError("");
      setOrderStatusError("");
      setCustomerAnalyticsError("");

      const [
        statsResult,
        lowStockResult,
        topProductsResult,
        orderStatusResult,
        customerResult,
        segmentationResult,
        retentionResult,
        clvResult,
        productPerformanceResult,
        inventoryResult,
        fulfillmentResult,
        cancellationResult,
        returnRefundResult,
      ] = await Promise.allSettled([
        API.get("/orders/admin/dashboard-stats"),
        API.get("/products/admin/low-stock"),
        API.get("/orders/admin/top-products"),
        API.get("/orders/admin/status-analytics"),
        API.get("/users/admin/customer-analytics"),
        API.get("/users/admin/customer-segmentation"),
        API.get("/users/admin/customer-retention"),
        API.get("/users/admin/customer-lifetime-value"),
        API.get("/products/admin/performance"),
        API.get("/products/admin/inventory-analytics"),
        API.get("/orders/admin/fulfillment-analytics"),
        API.get("/orders/admin/cancellation-analytics"),
        API.get("/orders/admin/return-refund-analytics"),
      ]);
      // Dashboard overview
      if (statsResult.status === "fulfilled") {
        setStats({
          ...statsResult.value.data.stats,
          recentOrders: statsResult.value.data.recentOrders || [],
        });
      } else {
        throw statsResult.reason;
      }

      // Low stock products
      if (lowStockResult.status === "fulfilled") {
        setLowStockProducts(
          lowStockResult.value.data.products || []
        );
      } else {
        setLowStockError(
          lowStockResult.reason.response?.data?.message ||
          "Failed to load low stock products."
        );
      }

      // Best-selling products
      if (topProductsResult.status === "fulfilled") {
        setTopProducts(
          (topProductsResult.value.data.products || []).map(
            (product) => ({
              ...product,
              name: product.productName,
              quantitySold: product.totalQuantitySold,
              revenue: product.totalRevenue,
            })
          )
        );
      } else {
        setTopProductsError(
          topProductsResult.reason.response?.data?.message ||
          "Failed to load best-selling products."
        );
      }

      // Order status analytics
      if (orderStatusResult.status === "fulfilled") {
        setOrderStatusAnalytics(
          orderStatusResult.value.data.analytics || []
        );
      } else {
        setOrderStatusError(
          orderStatusResult.reason.response?.data?.message ||
          "Failed to load order status analytics."
        );
      }

      // Customer analytics
      if (customerResult.status === "fulfilled") {
        setCustomerAnalytics({
          totalCustomers:
            customerResult.value.data.totalCustomers || 0,
          newCustomersThisMonth:
            customerResult.value.data.newCustomersThisMonth || 0,
          monthlyAnalytics:
            customerResult.value.data.monthlyAnalytics || [],
        });
      } else {
        setCustomerAnalyticsError(
          customerResult.reason.response?.data?.message ||
          "Failed to load customer analytics."
        );
      }
      // Customer Segmentation
      if (segmentationResult.status === "fulfilled") {
        setCustomerSegmentation(segmentationResult.value.data);
      } else {
        console.error(
          "Customer segmentation error:",
          segmentationResult.reason
        );
      }
      // Customer Retention
      if (retentionResult.status === "fulfilled") {
        setCustomerRetention(retentionResult.value.data);
      } else {
        console.error(
          "Customer retention error:",
          retentionResult.reason
        );
      }
      // Customer Lifetime Value
      if (clvResult.status === "fulfilled") {
        setCustomerLifetimeValue(clvResult.value.data);
      } else {
        console.error(
          "Customer lifetime value error:",
          clvResult.reason
        );
      }
      // Product Performance Analytics
      if (productPerformanceResult.status === "fulfilled") {
        setProductPerformance(productPerformanceResult.value.data);
      } else {
        console.error(
          "Product performance error:",
          productPerformanceResult.reason
        );
      }
      // Inventory Analytics
      if (inventoryResult.status === "fulfilled") {
        setInventoryAnalytics(inventoryResult.value.data);
      } else {
        console.error(
          "Inventory analytics error:",
          inventoryResult.reason
        );
      }
      // Order Fulfillment Analytics
      if (fulfillmentResult.status === "fulfilled") {
        setFulfillmentAnalytics(fulfillmentResult.value.data);
      } else {
        console.error(
          "Order fulfillment analytics error:",
          fulfillmentResult.reason
        );
      }
      // Order Cancellation Analytics
      if (cancellationResult.status === "fulfilled") {
        setCancellationAnalytics(cancellationResult.value.data);
      } else {
        console.error(
          "Order cancellation analytics error:",
          cancellationResult.reason
        );
      }
      // Return & Refund Analytics
      if (returnRefundResult.status === "fulfilled") {
        setReturnRefundAnalytics(returnRefundResult.value.data);
      } else {
        console.error(
          "Return and refund analytics error:",
          returnRefundResult.reason
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to load dashboard data."
      );
    } finally {
      setLoading(false);
      setSegmentationLoading(false);
      setRetentionLoading(false);
      setClvLoading(false);
      setProductPerformanceLoading(false);
      setInventoryLoading(false);
      setFulfillmentLoading(false);
      setCancellationLoading(false);
      setReturnRefundLoading(false);
    }
  };


  // Initial dashboard loading
  useEffect(() => {
    fetchDashboardStats();
    fetchPaymentAnalytics();
    fetchActivities();
  }, []);

  // Fetch sales analytics whenever the period changes
  useEffect(() => {
    fetchSalesAnalytics(selectedPeriod);
  }, [selectedPeriod]);

  // Chart calculations
  const maxRevenue = Math.max(
    ...salesAnalytics.map((item) => item.revenue || 0),
    0
  );

  const maxMonthlyCustomers = Math.max(
    ...customerAnalytics.monthlyAnalytics.map(
      (item) => item.customers || 0
    ),
    0
  );

  const maxMonthlyRepeatCustomers = Math.max(
    ...(customerRetention?.monthlyRepeatPurchases || []).map(
      (item) => item.repeatCustomers || 0
    ),
    0
  );
  // Product Performance Chart Calculations

  const maxMonthlyProductRevenue = Math.max(
    ...(productPerformance?.monthlySalesTrends || []).map(
      (item) => item.revenue || 0
    ),
    0
  );

  const maxCategoryRevenue = Math.max(
    ...(productPerformance?.categoryPerformance || []).map(
      (item) => item.totalRevenue || 0
    ),
    0
  );
  const maxOrderCount = Math.max(
    ...orderStatusAnalytics.map((item) => item.count || 0),
    0
  );

  // Loading screen
  if (loading) {
    return (
      <div className="admin-dashboard">
        <p className="dashboard-message">
          Loading dashboard...
        </p>
      </div>
    );
  }

  // Dashboard error screen
  if (error) {
    return (
      <div className="admin-dashboard">
        <p className="dashboard-error">{error}</p>

        <button
          className="refresh-btn"
          onClick={() => {
            fetchDashboardStats();
            fetchSalesAnalytics(selectedPeriod);
            fetchPaymentAnalytics();
          }}
        >
          <RefreshCw size={16} />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      {/* Dashboard Header */}
      <div className="admin-header">
        <div>
          <h1>
            <LayoutDashboard size={28} />
            Admin Dashboard
          </h1>
          <p>Manage your store and monitor performance</p>
        </div>

        <button
          className="refresh-btn"
          onClick={() => {
            fetchDashboardStats();
            fetchSalesAnalytics(selectedPeriod);
            fetchPaymentAnalytics();
          }}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Store Overview */}
      <section className="dashboard-section">
        <h2>Store Overview</h2>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon products-icon">
              <Package size={25} />
            </div>
            <div>
              <p>Total Products</p>
              <h3>{stats.totalProducts}</h3>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon orders-icon">
              <ShoppingBag size={25} />
            </div>
            <div>
              <p>Total Orders</p>
              <h3>{stats.totalOrders}</h3>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon users-icon">
              <Users size={25} />
            </div>
            <div>
              <p>Total Customers</p>
              <h3>{stats.totalUsers}</h3>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon revenue-icon">
              <IndianRupee size={25} />
            </div>
            <div>
              <p>Total Revenue</p>
              <h3>
                ₹{(stats.totalRevenue || 0).toLocaleString("en-IN")}
              </h3>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="dashboard-section">
        <h2>Quick Actions</h2>

        <div className="quick-actions">
          <Link to="/admin/products" className="action-card">
            <Package size={22} />
            <span>Manage Products</span>
          </Link>

          <Link to="/admin/products/add" className="action-card">
            <PlusCircle size={22} />
            <span>Add Product</span>
          </Link>

          <Link to="/admin/orders" className="action-card">
            <ShoppingBag size={22} />
            <span>Manage Orders</span>
          </Link>
        </div>
      </section>

      {/* Recent Orders */}
      <section className="dashboard-section">
        <div className="section-heading">
          <h2>Recent Orders</h2>
          <Link to="/admin/orders">View All</Link>
        </div>

        {stats.recentOrders?.length > 0 ? (
          <div className="recent-orders-table">
            <table>
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {stats.recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td>#{order._id.slice(-6)}</td>
                    <td>
                      {order.user?.name || "Unknown Customer"}
                    </td>
                    <td>
                      ₹{(order.totalPrice || 0).toLocaleString("en-IN")}
                    </td>
                    <td>
                      <span
                        className={`status-badge ${order.orderStatus?.toLowerCase()}`}
                      >
                        {order.orderStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="dashboard-message">
            No recent orders found.
          </p>
        )}
      </section>

      {/* Sales Analytics */}
      <section className="sales-analytics-section">
        <div className="sales-analytics-header">
          <div>
            <h2>
              <BarChart3 size={21} />
              Sales Analytics
            </h2>
            <p>Revenue performance for the selected period</p>
          </div>

          <select
            className="analytics-period-select"
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="12m">Last 12 Months</option>
          </select>
        </div>

        {salesError ? (
          <p className="dashboard-error">{salesError}</p>
        ) : salesAnalytics.length === 0 ? (
          <div className="sales-chart-empty">
            No sales analytics available.
          </div>
        ) : maxRevenue === 0 ? (
          <div className="sales-chart-empty">
            No successful payments recorded for this period.
          </div>
        ) : (
          <>
            <div className="sales-chart">
              {salesAnalytics.map((item, index) => {
                const barHeight =
                  (item.revenue / maxRevenue) * 100;

                const chartLabel =
                  item.label || item.month || item.date;

                return (
                  <div
                    className="sales-chart-column"
                    key={`${item.year || ""}-${chartLabel || index}-${index}`}
                    title={`${chartLabel || ""} ${item.year || ""}: ₹${(
                      item.revenue || 0
                    ).toLocaleString("en-IN")}`}
                  >
                    <div className="sales-chart-bar-area">
                      <div
                        className="sales-chart-bar"
                        style={{
                          height: `${barHeight}%`,
                        }}
                      />
                    </div>

                    <span>{chartLabel}</span>
                  </div>
                );
              })}
            </div>

            <p className="sales-chart-legend">
              Revenue for the selected period — Hover over a bar for details
            </p>
          </>
        )}
      </section>


      {/* Payment Analytics */}
      <section className="payment-analytics-section">
        <div className="payment-analytics-header">
          <div>
            <h2>
              <IndianRupee size={21} />
              Payment Analytics
            </h2>
            <p>Monitor payment performance and payment methods</p>
          </div>
        </div>

        {!paymentAnalytics ? (
          <p className="dashboard-message">
            Loading payment analytics...
          </p>
        ) : (
          <>
            <div className="payment-summary-grid">
              <div className="payment-summary-card successful-payment">
                <span>Successful Payments</span>
                <strong>
                  {paymentAnalytics.summary.totalSuccessfulPayments}
                </strong>
                <p>
                  ₹
                  {(paymentAnalytics.summary.successfulPaymentAmount || 0)
                    .toLocaleString("en-IN")}
                </p>
              </div>

              <div className="payment-summary-card pending-payment">
                <span>Pending Payments</span>

                <strong>
                  {paymentAnalytics.summary.pendingPayments}
                </strong>

                <p>
                  ₹
                  {(paymentAnalytics.summary.pendingPaymentAmount || 0)
                    .toLocaleString("en-IN")}
                  {" "}awaiting payment
                </p>
              </div>
              <div className="payment-summary-card failed-payment">
                <span>Failed Payments</span>
                <strong>
                  {paymentAnalytics.summary.failedPayments}
                </strong>
                <p>Unsuccessful payment attempts</p>
              </div>
              <div className="payment-summary-card success-rate-payment">
                <span>Payment Success Rate</span>
                <strong>
                  {(() => {
                    const summary = paymentAnalytics.summary;
                    const total =
                      summary.totalSuccessfulPayments +
                      summary.pendingPayments +
                      summary.failedPayments;

                    return total > 0
                      ? `${(
                        (summary.totalSuccessfulPayments / total) *
                        100
                      ).toFixed(1)}%`
                      : "0%";
                  })()}
                </strong>
                <p>Successful payments out of total payments</p>
              </div>
            </div>

            <div className="payment-method-heading">
              <h3>Payment Method Breakdown</h3>
              <p>Payment performance by payment method</p>
            </div>

            <div className="payment-method-grid">
              {paymentAnalytics.paymentMethods.map((method) => (
                <div
                  className="payment-method-card"
                  key={method.paymentMethod}
                >
                  <h4>{method.paymentMethod}</h4>

                  <div className="payment-method-details">
                    <div>
                      <span>Total Orders</span>
                      <strong>{method.totalOrders}</strong>
                    </div>

                    <div>
                      <span>Successful Payments</span>
                      <strong>{method.paidOrders}</strong>
                    </div>

                    <div>
                      <span>Revenue</span>
                      <strong>
                        ₹{(method.paidAmount || 0).toLocaleString("en-IN")}
                      </strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Order Status Analytics */}
      <section className="order-status-section">
        <div className="order-status-header">
          <div>
            <h2>
              <ListChecks size={21} />
              Order Status Analytics
            </h2>
            <p>Overview of your order statuses</p>
          </div>
        </div>

        {orderStatusError ? (
          <p className="dashboard-error">{orderStatusError}</p>
        ) : (
          <div className="order-status-grid">
            {orderStatusAnalytics.map((item) => {
              const percentage =
                maxOrderCount > 0
                  ? (item.count / maxOrderCount) * 100
                  : 0;

              return (
                <div
                  className="order-status-card"
                  key={item.status}
                >
                  <div className="order-status-card-top">
                    <span
                      className={`order-status-dot ${item.status?.toLowerCase()}`}
                    />
                    <span>{item.status}</span>
                    <strong>{item.count}</strong>
                  </div>

                  <div className="order-status-progress">
                    <div
                      className={`order-status-progress-fill ${item.status?.toLowerCase()}`}
                      style={{
                        width: `${percentage}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Customer Analytics */}
      <section className="customer-analytics-section">
        <div className="customer-analytics-header">
          <div>
            <h2>
              <Users size={21} />
              Customer Analytics
            </h2>
            <p>Track customer registrations and growth</p>
          </div>

          <span className="customer-analytics-label">
            Last 12 Months
          </span>
        </div>

        {customerAnalyticsError ? (
          <p className="dashboard-error">
            {customerAnalyticsError}
          </p>
        ) : (
          <>
            <div className="customer-summary-grid">
              <div className="customer-summary-card">
                <div className="customer-summary-icon">
                  <Users size={22} />
                </div>

                <div>
                  <span>Total Registered Customers</span>
                  <strong>
                    {customerAnalytics.totalCustomers}
                  </strong>
                </div>
              </div>

              <div className="customer-summary-card">
                <div className="customer-summary-icon new-customer-icon">
                  <TrendingUp size={22} />
                </div>

                <div>
                  <span>New Customers This Month</span>
                  <strong>
                    {customerAnalytics.newCustomersThisMonth}
                  </strong>
                </div>
              </div>
            </div>

            <div className="customer-chart-heading">
              <h3>Monthly Customer Registrations</h3>
              <p>New customers registered each month</p>
            </div>

            {maxMonthlyCustomers === 0 ? (
              <div className="customer-chart-empty">
                No customer registrations recorded in the last 12 months.
              </div>
            ) : (
              <>
                <div className="customer-chart">
                  {customerAnalytics.monthlyAnalytics.map(
                    (item, index) => {
                      const barHeight =
                        (item.customers / maxMonthlyCustomers) * 100;

                      return (
                        <div
                          className="customer-chart-column"
                          key={`${item.year}-${item.month}-${index}`}
                          title={`${item.month} ${item.year}: ${item.customers} customers`}
                        >
                          <div className="customer-chart-bar-area">
                            <div
                              className="customer-chart-bar"
                              style={{
                                height: `${barHeight}%`,
                              }}
                            />
                          </div>

                          <span>{item.month}</span>
                        </div>
                      );
                    }
                  )}
                </div>

                <p className="customer-chart-legend">
                  Monthly new customer registrations — Hover over a bar for details
                </p>
              </>
            )}
          </>
        )}
      </section>


      {/* Customer Segmentation */}
      <section className="customer-segmentation-section">
        <div className="customer-segmentation-header">
          <div>
            <h2>
              <Users size={21} />
              Customer Segmentation
            </h2>
            <p>Understand customer activity, loyalty and spending behavior</p>
          </div>
        </div>

        {segmentationLoading ? (
          <p className="dashboard-message">
            Loading customer segmentation...
          </p>
        ) : customerSegmentation ? (
          <div className="segmentation-grid">
            <div className="segmentation-card active-segment">
              <div className="segmentation-icon">
                <UserCheck size={23} />
              </div>
              <div>
                <span>Active Customers</span>
                <strong>{customerSegmentation.activeCustomers}</strong>
                <p>Currently active accounts</p>
              </div>
            </div>

            <div className="segmentation-card inactive-segment">
              <div className="segmentation-icon">
                <UserX size={23} />
              </div>
              <div>
                <span>Inactive Customers</span>
                <strong>{customerSegmentation.inactiveCustomers}</strong>
                <p>Deactivated accounts</p>
              </div>
            </div>

            <div className="segmentation-card never-ordered-segment">
              <div className="segmentation-icon">
                <ShoppingCart size={23} />
              </div>
              <div>
                <span>Never Ordered</span>
                <strong>{customerSegmentation.customersWithoutOrders}</strong>
                <p>Customers without any orders</p>
              </div>
            </div>

            <div className="segmentation-card repeat-segment">
              <div className="segmentation-icon">
                <Repeat size={23} />
              </div>
              <div>
                <span>Repeat Customers</span>
                <strong>{customerSegmentation.repeatCustomers}</strong>
                <p>At least 2 non-cancelled orders</p>
              </div>
            </div>

            <div className="segmentation-card high-value-segment">
              <div className="segmentation-icon">
                <Crown size={23} />
              </div>
              <div>
                <span>High-Value Customers</span>
                <strong>{customerSegmentation.highValueCustomers}</strong>
                <p>
                  Paid purchases of ₹
                  {(customerSegmentation.highValueThreshold || 10000).toLocaleString("en-IN")}
                  {" "}or more
                </p>
              </div>
            </div>
          </div>
        ) : (
          <p className="dashboard-message">
            Customer segmentation data is currently unavailable.
          </p>
        )}
      </section>


      {/* Customer Retention Analytics */}
      <section className="customer-retention-section">
        <div className="customer-retention-header">
          <div>
            <h2>
              <Repeat size={21} />
              Customer Retention Analytics
            </h2>
            <p>Understand customer loyalty, repeat purchases and churn</p>
          </div>

          <span className="retention-period-label">
            Last 12 Months
          </span>
        </div>

        {retentionLoading ? (
          <p className="dashboard-message">
            Loading customer retention analytics...
          </p>
        ) : customerRetention ? (
          <>
            <div className="retention-summary-grid">
              <div className="retention-summary-card retention-rate-card">
                <div className="retention-summary-icon">
                  <TrendingUp size={23} />
                </div>
                <div>
                  <span>Customer Retention Rate</span>
                  <strong>{customerRetention.retentionRate}%</strong>
                  <p>Customers who placed 2 or more orders</p>
                </div>
              </div>

              <div className="retention-summary-card one-time-customer-card">
                <div className="retention-summary-icon">
                  <UserX size={23} />
                </div>
                <div>
                  <span>One-Time Customers</span>
                  <strong>{customerRetention.oneTimeCustomers}</strong>
                  <p>Exactly one non-cancelled order</p>
                </div>
              </div>

              <div className="retention-summary-card returning-customer-card">
                <div className="retention-summary-icon">
                  <UserCheck size={23} />
                </div>
                <div>
                  <span>Returning Customers</span>
                  <strong>{customerRetention.returningCustomers}</strong>
                  <p>At least 2 non-cancelled orders</p>
                </div>
              </div>

              <div className="retention-summary-card churned-customer-card">
                <div className="retention-summary-icon">
                  <Clock size={23} />
                </div>
                <div>
                  <span>Churned Customers</span>
                  <strong>{customerRetention.churnedCustomers}</strong>
                  <p>
                    No orders in the last {customerRetention.churnDays} days
                  </p>
                </div>
              </div>
            </div>

            <div className="retention-chart-heading">
              <h3>Monthly Repeat Purchase Trends</h3>
              <p>
                Customers who placed at least 2 non-cancelled orders in a month
              </p>
            </div>

            {maxMonthlyRepeatCustomers === 0 ? (
              <div className="retention-chart-empty">
                No repeat purchases recorded in the last 12 months.
              </div>
            ) : (
              <>
                <div className="retention-chart">
                  {customerRetention.monthlyRepeatPurchases.map(
                    (item, index) => {
                      const barHeight =
                        (item.repeatCustomers / maxMonthlyRepeatCustomers) * 100;

                      return (
                        <div
                          className="retention-chart-column"
                          key={`${item.year}-${item.month}-${index}`}
                          title={`${item.month} ${item.year}: ${item.repeatCustomers} repeat customers`}
                        >
                          <div className="retention-chart-bar-area">
                            <div
                              className="retention-chart-bar"
                              style={{
                                height: `${barHeight}%`,
                              }}
                            />
                          </div>

                          <span>{item.month}</span>
                        </div>
                      );
                    }
                  )}
                </div>

                <p className="retention-chart-legend">
                  Monthly repeat customers — Hover over a bar for details
                </p>
              </>
            )}
          </>
        ) : (
          <p className="dashboard-message">
            Customer retention data is currently unavailable.
          </p>
        )}
      </section>


      {/* Customer Lifetime Value Analytics */}

      <section className="customer-lifetime-section">
        <div className="customer-lifetime-header">
          <div>
            <h2>Customer Lifetime Value (CLV)</h2>
            <p>
              Understand customer spending and identify your
              most valuable customers
            </p>
          </div>

          <span className="clv-period-label">
            Lifetime Analysis
          </span>
        </div>

        {clvLoading ? (
          <p className="clv-loading">Loading customer lifetime data...</p>
        ) : customerLifetimeValue ? (
          <>
            <div className="clv-summary-grid">
              <div className="clv-summary-card">
                <span>Total Customer Revenue</span>
                <strong>
                  ₹{Number(
                    customerLifetimeValue.totalCustomerRevenue || 0
                  ).toLocaleString("en-IN")}
                </strong>
                <p>Total paid revenue from customers</p>
              </div>

              <div className="clv-summary-card">
                <span>Average Customer Lifetime Value</span>
                <strong>
                  ₹{Number(
                    customerLifetimeValue.averageLifetimeValue || 0
                  ).toLocaleString("en-IN")}
                </strong>
                <p>Average paid spending per customer</p>
              </div>

              <div className="clv-summary-card">
                <span>Customers With Paid Orders</span>
                <strong>
                  {customerLifetimeValue.customersWithPaidOrders || 0}
                </strong>
                <p>Customers who completed paid orders</p>
              </div>
            </div>

            <div className="clv-content-grid">
              {/* Top Customers */}

              <div className="clv-panel">
                <h3>Top 5 Highest-Value Customers</h3>

                {customerLifetimeValue.topCustomers?.length > 0 ? (
                  <div className="clv-customer-list">
                    {customerLifetimeValue.topCustomers.map(
                      (customer, index) => (
                        <div
                          className="clv-customer-item"
                          key={customer.customerId}
                        >
                          <div className="clv-customer-rank">
                            #{index + 1}
                          </div>

                          <div className="clv-customer-info">
                            <strong>{customer.name}</strong>
                            <span>{customer.email}</span>
                            <small>
                              {customer.totalOrders} paid orders
                            </small>
                          </div>

                          <strong className="clv-customer-spending">
                            ₹{Number(
                              customer.totalSpent
                            ).toLocaleString("en-IN")}
                          </strong>
                        </div>
                      )
                    )}
                  </div>
                ) : (
                  <div className="clv-empty">
                    No paid customer orders found.
                  </div>
                )}
              </div>

              {/* Spending Categories */}

              <div className="clv-panel">
                <h3>Customer Spending Categories</h3>

                <div className="clv-category-list">
                  {customerLifetimeValue.spendingCategories?.map(
                    (category) => (
                      <div
                        className="clv-category-item"
                        key={category.category}
                      >
                        <div className="clv-category-info">
                          <strong>{category.category}</strong>
                          <span>{category.range}</span>
                        </div>

                        <strong className="clv-category-count">
                          {category.customers} customers
                        </strong>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="clv-empty">
            Customer lifetime data is currently unavailable.
          </div>
        )}
      </section>


      {/* Product Performance Analytics */}
      <section className="product-performance-section">
        <div className="section-header">
          <div>
            <h2>
              <BarChart3 size={22} />
              Product Performance Analytics
            </h2>
            <p>Analyze product sales, revenue and category performance</p>
          </div>
        </div>

        {productPerformanceLoading ? (
          <p className="analytics-loading">Loading product performance...</p>
        ) : productPerformance ? (
          <>
            <div className="product-performance-stats">
              <div className="performance-stat-card">
                <IndianRupee size={24} />
                <h3>Total Product Revenue</h3>
                <p>
                  ₹{(productPerformance.totalProductRevenue || 0).toLocaleString("en-IN")}
                </p>
              </div>

              <div className="performance-stat-card">
                <ShoppingBag size={24} />
                <h3>Total Units Sold</h3>
                <p>{productPerformance.totalUnitsSold || 0}</p>
              </div>

              <div className="performance-stat-card">
                <Package size={24} />
                <h3>Products With Sales</h3>
                <p>{productPerformance.totalProductsSold || 0}</p>
              </div>
            </div>

            <div className="product-performance-grid">
              <div className="performance-panel">
                <h3><Trophy size={19} /> Best Performing Products</h3>

                {productPerformance.bestPerformingProducts?.length > 0 ? (
                  productPerformance.bestPerformingProducts.map((product, index) => (
                    <div className="performance-product-row" key={product._id || index}>
                      <span className="performance-rank">{index + 1}</span>
                      <div className="performance-product-info">
                        <strong>{product.productName}</strong>
                        <small>{product.totalUnitsSold} units sold</small>
                      </div>
                      <strong>₹{product.totalRevenue.toLocaleString("en-IN")}</strong>
                    </div>
                  ))
                ) : (
                  <p>No product sales available yet.</p>
                )}
              </div>

              <div className="performance-panel">
                <h3><TrendingUp size={19} /> Least Performing Products</h3>

                {productPerformance.leastPerformingProducts?.length > 0 ? (
                  productPerformance.leastPerformingProducts.map((product, index) => (
                    <div className="performance-product-row" key={product._id || index}>
                      <span className="performance-rank">{index + 1}</span>
                      <div className="performance-product-info">
                        <strong>{product.productName}</strong>
                        <small>{product.totalUnitsSold} units sold</small>
                      </div>
                      <strong>₹{product.totalRevenue.toLocaleString("en-IN")}</strong>
                    </div>
                  ))
                ) : (
                  <p>No product sales available yet.</p>
                )}
              </div>
            </div>

            <div className="product-performance-grid">
              <div className="performance-panel">
                <h3><BarChart3 size={19} /> Category Revenue Comparison</h3>

                {productPerformance.categoryPerformance?.length > 0 ? (
                  productPerformance.categoryPerformance.map((category, index) => (
                    <div className="category-performance-item" key={category._id || index}>
                      <div className="category-performance-label">
                        <strong>{category._id}</strong>
                        <span>₹{category.totalRevenue.toLocaleString("en-IN")}</span>
                      </div>

                      <div className="category-performance-track">
                        <div
                          className="category-performance-fill"
                          style={{
                            width: `${maxCategoryRevenue > 0
                              ? (category.totalRevenue / maxCategoryRevenue) * 100
                              : 0}%`,
                          }}
                        />
                      </div>

                      <small>{category.totalUnitsSold} units sold</small>
                    </div>
                  ))
                ) : (
                  <p>No category sales available yet.</p>
                )}
              </div>

              <div className="performance-panel">
                <h3><TrendingUp size={19} /> Monthly Product Revenue Trend</h3>

                {productPerformance.monthlySalesTrends?.length > 0 ? (
                  <div className="product-monthly-chart">
                    {productPerformance.monthlySalesTrends.map((item, index) => (
                      <div className="product-month-column" key={`${item.year}-${item.month}-${index}`}>
                        <div className="product-month-bar-wrapper">
                          <div
                            className="product-month-bar"
                            style={{
                              height: `${maxMonthlyProductRevenue > 0
                                ? Math.max((item.revenue / maxMonthlyProductRevenue) * 100, item.revenue > 0 ? 3 : 0)
                                : 0}%`,
                            }}
                            title={`${item.month} ${item.year}: ₹${item.revenue.toLocaleString("en-IN")}`}
                          />
                        </div>
                        <small>{item.month}</small>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>No monthly sales data available.</p>
                )}
              </div>
            </div>
          </>
        ) : (
          <p>Unable to load product performance analytics.</p>
        )}
      </section>


      {/* Inventory Analytics */}
      <section className="inventory-analytics-section">
        <div className="section-header">
          <div>
            <h2>
              <Package size={22} />
              Inventory Analytics
            </h2>
            <p>Monitor stock levels, inventory value and product availability</p>
          </div>
        </div>

        {inventoryLoading ? (
          <p className="analytics-loading">Loading inventory analytics...</p>
        ) : inventoryAnalytics?.success ? (
          <>
            <div className="inventory-stats-grid">
              <div className="inventory-stat-card">
                <Package size={24} />
                <h3>Total Products</h3>
                <p>{inventoryAnalytics.summary.totalProducts}</p>
              </div>

              <div className="inventory-stat-card">
                <ShoppingBag size={24} />
                <h3>Total Stock Units</h3>
                <p>{inventoryAnalytics.summary.totalStockUnits.toLocaleString("en-IN")}</p>
              </div>

              <div className="inventory-stat-card">
                <IndianRupee size={24} />
                <h3>Total Inventory Value</h3>
                <p>₹{inventoryAnalytics.summary.totalInventoryValue.toLocaleString("en-IN")}</p>
              </div>

              <div className="inventory-stat-card">
                <AlertTriangle size={24} />
                <h3>Low Stock Products</h3>
                <p>{inventoryAnalytics.summary.lowStockProducts}</p>
              </div>

              <div className="inventory-stat-card">
                <Package size={24} />
                <h3>Out of Stock</h3>
                <p>{inventoryAnalytics.summary.outOfStockProducts}</p>
              </div>
            </div>

            <div className="inventory-panel">
              <h3><BarChart3 size={19} /> Inventory Value by Category</h3>

              {inventoryAnalytics.categoryInventory?.length > 0 ? (
                inventoryAnalytics.categoryInventory.map((category, index) => (
                  <div className="inventory-category-row" key={category._id || index}>
                    <div className="inventory-category-info">
                      <strong>{category._id || "Uncategorized"}</strong>
                      <span>
                        ₹{category.inventoryValue.toLocaleString("en-IN")}
                      </span>
                    </div>

                    <div className="inventory-progress-track">
                      <div
                        className="inventory-progress-fill"
                        style={{
                          width: `${inventoryAnalytics.summary.totalInventoryValue > 0
                            ? (category.inventoryValue / inventoryAnalytics.summary.totalInventoryValue) * 100
                            : 0}%`,
                        }}
                      />
                    </div>

                    <small>
                      {category.totalProducts} products · {category.totalStockUnits} units
                    </small>
                  </div>
                ))
              ) : (
                <p>No category inventory available.</p>
              )}
            </div>

            <div className="inventory-lists-grid">
              <div className="inventory-panel">
                <h3><AlertTriangle size={19} /> Low Stock Products</h3>

                {inventoryAnalytics.lowStockProductList?.length > 0 ? (
                  inventoryAnalytics.lowStockProductList.map((product) => (
                    <div className="inventory-product-row" key={product._id}>
                      <div>
                        <strong>{product.name}</strong>
                        <small>{product.category}</small>
                      </div>
                      <span className="inventory-low-badge">
                        {product.stock} left
                      </span>
                    </div>
                  ))
                ) : (
                  <p>No low-stock products.</p>
                )}
              </div>

              <div className="inventory-panel">
                <h3><Package size={19} /> Out of Stock Products</h3>

                {inventoryAnalytics.outOfStockProducts?.length > 0 ? (
                  inventoryAnalytics.outOfStockProducts.map((product) => (
                    <div className="inventory-product-row" key={product._id}>
                      <div>
                        <strong>{product.name}</strong>
                        <small>{product.category}</small>
                      </div>
                      <span className="inventory-out-badge">
                        Out of stock
                      </span>
                    </div>
                  ))
                ) : (
                  <p>No out-of-stock products.</p>
                )}
              </div>
            </div>
          </>
        ) : (
          <p>Unable to load inventory analytics.</p>
        )}
      </section>

      {/* Order Fulfillment Analytics */}
      <section className="fulfillment-analytics-section">
        <div className="section-header">
          <div>
            <h2>
              <Package size={22} />
              Order Fulfillment Analytics
            </h2>
            <p>
              Monitor order processing, delivery performance and fulfillment trends
            </p>
          </div>
        </div>

        {fulfillmentLoading ? (
          <p className="analytics-loading">
            Loading order fulfillment analytics...
          </p>
        ) : fulfillmentAnalytics?.success ? (
          <>
            <div className="fulfillment-stats-grid">
              <div className="fulfillment-stat-card">
                <Clock size={24} />
                <h3>Average Order-to-Shipment Time</h3>
                <p>
                  {fulfillmentAnalytics.summary.averageProcessingDays} days
                </p>
                <small>
                  Based on {fulfillmentAnalytics.summary.processingOrdersMeasured} orders
                </small>
              </div>

              <div className="fulfillment-stat-card">
                <TrendingUp size={24} />
                <h3>Average Delivery Time</h3>
                <p>
                  {fulfillmentAnalytics.summary.averageDeliveryDays} days
                </p>
                <small>
                  Based on {fulfillmentAnalytics.summary.deliveredOrdersMeasured} orders
                </small>
              </div>

              <div className="fulfillment-stat-card">
                <ShoppingBag size={24} />
                <h3>Awaiting Shipment</h3>
                <p>{fulfillmentAnalytics.summary.awaitingShipment}</p>
                <small>Orders currently processing</small>
              </div>

              <div className="fulfillment-stat-card">
                <Package size={24} />
                <h3>Orders in Transit</h3>
                <p>{fulfillmentAnalytics.summary.inTransit}</p>
                <small>Orders currently shipped</small>
              </div>

              <div className="fulfillment-stat-card">
                <TrendingUp size={24} />
                <h3>On-Time Delivery Rate</h3>
                <p>
                  {fulfillmentAnalytics.summary.onTimeDeliveryRate}%
                </p>
                <small>
                  {fulfillmentAnalytics.summary.onTimeDeliveries} on-time deliveries
                </small>
              </div>

              <div className="fulfillment-stat-card">
                <ShoppingBag size={24} />
                <h3>Total Delivered Orders</h3>
                <p>{fulfillmentAnalytics.summary.totalDelivered}</p>
                <small>
                  {fulfillmentAnalytics.summary.lateDeliveries} late deliveries
                </small>
              </div>
            </div>

            <div className="fulfillment-panel">
              <h3>
                <BarChart3 size={19} />
                Monthly Order Fulfillment Trends
              </h3>

              {fulfillmentAnalytics.monthlyTrends?.length > 0 ? (
                <div className="fulfillment-monthly-list">
                  {fulfillmentAnalytics.monthlyTrends.map((item, index) => (
                    <div
                      className="fulfillment-month-row"
                      key={`${item.year}-${item.month}-${index}`}
                    >
                      <div className="fulfillment-month-info">
                        <strong>{item.month} {item.year}</strong>
                        <span>
                          {item.deliveredOrders} delivered · {item.onTimeOrders} on time
                        </span>
                      </div>

                      <div className="fulfillment-progress-track">
                        <div
                          className="fulfillment-progress-fill"
                          style={{
                            width: `${item.deliveredOrders > 0
                              ? (item.onTimeOrders / item.deliveredOrders) * 100
                              : 0
                              }%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p>No monthly fulfillment data available yet.</p>
              )}
            </div>
          </>
        ) : (
          <p>Unable to load order fulfillment analytics.</p>
        )}
      </section>

      {/* Order Cancellation Analytics */}
      <section className="cancellation-analytics-section">
        <div className="section-header">
          <div>
            <h2>Order Cancellation Analytics</h2>
            <p>Understand order cancellations and their patterns</p>
          </div>
        </div>

        {cancellationLoading ? (
          <p>Loading cancellation analytics...</p>
        ) : cancellationAnalytics?.summary ? (
          <>
            <div className="cancellation-stats-grid">
              <div className="cancellation-stat-card">
                <h3>Total Cancelled Orders</h3>
                <p>
                  {cancellationAnalytics.summary.totalCancelledOrders}
                </p>
              </div>

              <div className="cancellation-stat-card">
                <h3>Cancellation Rate</h3>
                <p>
                  {cancellationAnalytics.summary.cancellationRate}%
                </p>
              </div>

              <div className="cancellation-stat-card">
                <h3>Customer Cancelled</h3>
                <p>
                  {cancellationAnalytics.summary.customerCancelled}
                </p>
              </div>

              <div className="cancellation-stat-card">
                <h3>Admin Cancelled</h3>
                <p>
                  {cancellationAnalytics.summary.adminCancelled}
                </p>
              </div>
            </div>

            <div className="cancellation-panels-grid">
              <div className="cancellation-panel">
                <h3>Cancellation Reasons</h3>

                {cancellationAnalytics.cancellationReasons?.length > 0 ? (
                  cancellationAnalytics.cancellationReasons.map(
                    (item, index) => (
                      <div
                        className="cancellation-reason-row"
                        key={`${item.reason}-${index}`}
                      >
                        <span>{item.reason}</span>
                        <strong>{item.count}</strong>
                      </div>
                    )
                  )
                ) : (
                  <p>No cancellation reasons available.</p>
                )}
              </div>

              <div className="cancellation-panel">
                <h3>Cancellation Sources</h3>

                <div className="cancellation-reason-row">
                  <span>Customer</span>
                  <strong>
                    {cancellationAnalytics.summary.customerCancelled}
                  </strong>
                </div>

                <div className="cancellation-reason-row">
                  <span>Admin</span>
                  <strong>
                    {cancellationAnalytics.summary.adminCancelled}
                  </strong>
                </div>

                <div className="cancellation-reason-row">
                  <span>Unknown</span>
                  <strong>
                    {cancellationAnalytics.summary.unknownSource}
                  </strong>
                </div>
              </div>
            </div>

            <div className="cancellation-panel cancellation-monthly-panel">
              <h3>Monthly Cancellation Trends</h3>

              {cancellationAnalytics.monthlyTrends?.length > 0 ? (
                cancellationAnalytics.monthlyTrends.map(
                  (item, index) => (
                    <div
                      className="cancellation-month-row"
                      key={`${item.month}-${index}`}
                    >
                      <span>
                        {new Date(item.month).toLocaleDateString(
                          "en-IN",
                          {
                            month: "short",
                            year: "numeric",
                          }
                        )}
                      </span>

                      <strong>{item.cancelledOrders} cancelled</strong>
                    </div>
                  )
                )
              ) : (
                <p>No monthly cancellation data available.</p>
              )}
            </div>
          </>
        ) : (
          <p>Unable to load cancellation analytics.</p>
        )}
      </section>


{/* Return & Refund Analytics */}
<section className="return-refund-analytics-section">
    <div className="section-header">
        <div>
            <h2>Return & Refund Analytics</h2>
            <p>Monitor customer returns and refund performance</p>
        </div>
    </div>

    {returnRefundLoading ? (
        <p>Loading return and refund analytics...</p>
    ) : returnRefundAnalytics?.summary ? (
        <>
            <div className="return-refund-stats-grid">
                <div className="return-refund-stat-card">
                    <h3>Total Return Requests</h3>
                    <p>
                        {returnRefundAnalytics.summary.totalReturnRequests}
                    </p>
                </div>

                <div className="return-refund-stat-card">
                    <h3>Return Rate</h3>
                    <p>{returnRefundAnalytics.summary.returnRate}%</p>
                </div>

                <div className="return-refund-stat-card">
                    <h3>Pending Returns</h3>
                    <p>{returnRefundAnalytics.summary.pendingReturns}</p>
                </div>

                <div className="return-refund-stat-card">
                    <h3>Approved Returns</h3>
                    <p>{returnRefundAnalytics.summary.approvedReturns}</p>
                </div>

                <div className="return-refund-stat-card">
                    <h3>Rejected Returns</h3>
                    <p>{returnRefundAnalytics.summary.rejectedReturns}</p>
                </div>

                <div className="return-refund-stat-card">
                    <h3>Refunded Orders</h3>
                    <p>{returnRefundAnalytics.summary.refundedOrders}</p>
                </div>

                <div className="return-refund-stat-card">
                    <h3>Total Refunded Amount</h3>
                    <p>
                        ₹{Number(
                            returnRefundAnalytics.summary.totalRefundedAmount || 0
                        ).toLocaleString("en-IN")}
                    </p>
                </div>
            </div>

            <div className="return-refund-panels-grid">
                <div className="return-refund-panel">
                    <h3>Return Reasons</h3>

                    {returnRefundAnalytics.returnReasons?.length > 0 ? (
                        returnRefundAnalytics.returnReasons.map(
                            (item, index) => (
                                <div
                                    className="return-refund-row"
                                    key={`${item.reason}-${index}`}
                                >
                                    <span>{item.reason}</span>
                                    <strong>{item.count}</strong>
                                </div>
                            )
                        )
                    ) : (
                        <p>No return reasons available.</p>
                    )}
                </div>

                <div className="return-refund-panel">
                    <h3>Monthly Return Trends</h3>

                    {returnRefundAnalytics.monthlyTrends?.length > 0 ? (
                        returnRefundAnalytics.monthlyTrends.map(
                            (item, index) => (
                                <div
                                    className="return-refund-row"
                                    key={`${item.month}-${index}`}
                                >
                                    <span>
                                        {new Date(item.month).toLocaleDateString(
                                            "en-IN",
                                            {
                                                month: "short",
                                                year: "numeric",
                                            }
                                        )}
                                    </span>

                                    <strong>
                                        {item.returnRequests} requests
                                    </strong>
                                </div>
                            )
                        )
                    ) : (
                        <p>No monthly return data available.</p>
                    )}
                </div>
            </div>
        </>
    ) : (
        <p>Unable to load return and refund analytics.</p>
    )}
</section>


      {/* Admin Activity Feed */}
      <section className="activity-feed-section">
        <div className="activity-feed-header">
          <div>
            <h2>
              <Activity size={21} />
              Recent Admin Activities
            </h2>
            <p>Track recent registrations, orders and payment updates</p>
          </div>

          <button
            className="activity-refresh-btn"
            onClick={fetchActivities}
            disabled={activityLoading}
          >
            <RefreshCw
              size={16}
              className={activityLoading ? "activity-spinning" : ""}
            />
            Refresh
          </button>
        </div>

        {activityLoading ? (
          <p className="dashboard-message">
            Loading activities...
          </p>
        ) : activityError ? (
          <p className="dashboard-error">{activityError}</p>
        ) : activities.length === 0 ? (
          <div className="activity-empty">
            <Clock size={28} />
            <p>No activities yet.</p>
            <span>
              New registrations, orders and status updates will appear here.
            </span>
          </div>
        ) : (
          <div className="activity-feed-list">
            {activities.map((activity) => {
              let icon = <Activity size={19} />;
              let iconClass = "activity-default";

              switch (activity.action) {
                case "USER_REGISTERED":
                  icon = <UserPlus size={19} />;
                  iconClass = "activity-user";
                  break;

                case "ORDER_PLACED":
                  icon = <ShoppingBag size={19} />;
                  iconClass = "activity-order";
                  break;

                case "ORDER_STATUS_UPDATED":
                  icon = <Package size={19} />;
                  iconClass = "activity-status";
                  break;

                case "PAYMENT_STATUS_UPDATED":
                  icon = <CreditCard size={19} />;
                  iconClass = "activity-payment";
                  break;

                default:
                  break;
              }

              return (
                <div className="activity-item" key={activity._id}>
                  <div className={`activity-icon ${iconClass}`}>
                    {icon}
                  </div>

                  <div className="activity-content">
                    <p>{activity.message}</p>

                    <div className="activity-meta">
                      {activity.relatedUser?.name && (
                        <span>
                          {activity.relatedUser.name}
                        </span>
                      )}

                      {activity.relatedOrder?._id && (
                        <span>
                          Order #{activity.relatedOrder._id.slice(-6)}
                        </span>
                      )}

                      <span>
                        {new Date(activity.createdAt).toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>


      {/* Best-Selling Products */}
      <section className="top-products-section">
        <div className="top-products-header">
          <div>
            <h2>
              <Trophy size={21} />
              Best-Selling Products
            </h2>
            <p>Top 5 products by quantity sold</p>
          </div>
        </div>

        {topProductsError ? (
          <p className="dashboard-error">{topProductsError}</p>
        ) : topProducts.length > 0 ? (
          <div className="top-products-list">
            {topProducts.map((product, index) => (
              <div
                className="top-product-card"
                key={product._id || index}
              >
                <span className="top-product-rank">
                  #{index + 1}
                </span>

                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.name}
                    className="top-product-image"
                  />
                ) : (
                  <div className="top-product-image-placeholder">
                    <Package size={22} />
                  </div>
                )}

                <div className="top-product-info">
                  <h3>{product.name}</h3>
                  <p>{product.quantitySold} units sold</p>
                </div>

                <strong>
                  ₹{(product.revenue || 0).toLocaleString("en-IN")}
                </strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="dashboard-message">
            No best-selling products available yet.
          </p>
        )}
      </section>

      {/* Low Stock Alerts */}
      <section className="low-stock-section">
        <div className="low-stock-header">
          <div>
            <h2>
              <AlertTriangle size={21} />
              Low Stock Alerts
            </h2>
            <p>Products with 5 or fewer items remaining</p>
          </div>

          <span className="low-stock-count">
            {lowStockProducts.length} Products
          </span>
        </div>

        {lowStockError ? (
          <p className="dashboard-error">{lowStockError}</p>
        ) : lowStockProducts.length > 0 ? (
          <div className="low-stock-list">
            {lowStockProducts.map((product) => (
              <div
                className="low-stock-card"
                key={product._id}
              >
                <div className="low-stock-product-info">
                  <Package size={20} />
                  <span>{product.name}</span>
                </div>

                <strong
                  className={
                    product.stock === 0
                      ? "out-of-stock"
                      : "low-stock-number"
                  }
                >
                  {product.stock} left
                </strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="dashboard-message">
            All products have sufficient stock.
          </p>
        )}
      </section>
    </div>
  );
}

export default AdminDashboard;
