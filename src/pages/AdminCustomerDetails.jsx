
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    UserRound,
    Mail,
    CalendarDays,
    ShoppingBag,
    IndianRupee,
    Clock,
    CheckCircle,
    Package,
    RefreshCw,
    Activity as ActivityIcon,
} from "lucide-react";
import API from "../services/api";
import "./AdminCustomerDetails.css";

function AdminCustomerDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [customer, setCustomer] = useState(null);
    const [statistics, setStatistics] = useState({});
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activities, setActivities] = useState([]);
    const [activityLoading, setActivityLoading] = useState(true);

    const fetchCustomerDetails = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get(
                `/users/admin/customers/${id}`
            );

            setCustomer(response.data.customer);
            setStatistics(response.data.statistics || {});
            setOrders(response.data.orders || []);
        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Failed to load customer details."
            );
        } finally {
            setLoading(false);
        }
    };
    const fetchCustomerActivities = async () => {
        try {
            setActivityLoading(true);

            const response = await API.get(
                `/activities/customer/${id}`
            );

            setActivities(response.data.activities || []);
        } catch (error) {
            console.error("Failed to fetch customer activities:", error);
        } finally {
            setActivityLoading(false);
        }
    };

    const refreshCustomerData = () => {
        fetchCustomerDetails();
        fetchCustomerActivities();
    };
    useEffect(() => {
        fetchCustomerDetails();
    }, [id]);

    useEffect(() => {
        fetchCustomerActivities();
    }, [id]);
    const formatDate = (date) => {
        if (!date) return "N/A";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const formatCurrency = (amount) =>
        `₹${Number(amount || 0).toLocaleString("en-IN")}`;

    const getStatusClass = (status) =>
        status?.toLowerCase().replace(/\s+/g, "-") || "";

    if (loading) {
        return (
            <div className="customer-details-message">
                Loading customer details...
            </div>
        );
    }

    if (error || !customer) {
        return (
            <div className="customer-details-page">
                <button
                    className="customer-back-btn"
                    onClick={() => navigate("/admin/customers")}
                >
                    <ArrowLeft size={18} />
                    Back to Customers
                </button>

                <div className="customer-details-error">
                    {error || "Customer not found."}
                </div>
            </div>
        );
    }

    return (
        <div className="customer-details-page">
            <div className="customer-details-header">
                <div>
                    <button
                        className="customer-back-btn"
                        onClick={() => navigate("/admin/customers")}
                    >
                        <ArrowLeft size={18} />
                        Back to Customers
                    </button>

                    <h1>Customer Details</h1>
                    <p>View customer profile and complete order history.</p>
                </div>

                <button
                    className="customer-details-refresh"
                    onClick={refreshCustomerData}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            <div className="customer-profile-card">
                <div className="customer-profile-avatar">
                    {customer.name?.charAt(0).toUpperCase()}
                </div>

                <div className="customer-profile-info">
                    <h2>{customer.name}</h2>

                    <p>
                        <Mail size={16} />
                        {customer.email}
                    </p>

                    <p>
                        <CalendarDays size={16} />
                        Joined {formatDate(customer.createdAt)}
                    </p>
                </div>

                <span className="customer-profile-badge">
                    Customer
                </span>
            </div>

            <div className="customer-statistics">
                <div className="customer-stat-card">
                    <div className="customer-stat-icon blue">
                        <ShoppingBag size={22} />
                    </div>
                    <div>
                        <h3>{statistics.totalOrders || 0}</h3>
                        <p>Total Orders</p>
                    </div>
                </div>

                <div className="customer-stat-card">
                    <div className="customer-stat-icon green">
                        <IndianRupee size={22} />
                    </div>
                    <div>
                        <h3>{formatCurrency(statistics.totalSpent)}</h3>
                        <p>Total Spending</p>
                    </div>
                </div>

                <div className="customer-stat-card">
                    <div className="customer-stat-icon orange">
                        <Clock size={22} />
                    </div>
                    <div>
                        <h3>{statistics.pendingOrders || 0}</h3>
                        <p>Pending Orders</p>
                    </div>
                </div>

                <div className="customer-stat-card">
                    <div className="customer-stat-icon purple">
                        <CheckCircle size={22} />
                    </div>
                    <div>
                        <h3>{statistics.deliveredOrders || 0}</h3>
                        <p>Delivered Orders</p>
                    </div>
                </div>

                <div className="customer-stat-card">
                    <div className="customer-stat-icon blue">
                        <IndianRupee size={22} />
                    </div>
                    <div>
                        <h3>{formatCurrency(statistics.averageOrderValue)}</h3>
                        <p>Average Order Value</p>
                    </div>
                </div>

                <div className="customer-stat-card">
                    <div className="customer-stat-icon purple">
                        <CalendarDays size={22} />
                    </div>
                    <div>
                        <h3>{formatDate(statistics.lastOrderDate)}</h3>
                        <p>Last Order Date</p>
                    </div>
                </div>

            </div>

            <div className="customer-order-history customer-product-insights">
                <div className="customer-order-header">
                    <div>
                        <h2>Most Purchased Products</h2>
                        <p>Products this customer purchases most frequently.</p>
                    </div>
                </div>

                {statistics.mostPurchasedProducts?.length > 0 ? (
                    <div className="customer-insights-products">
                        {statistics.mostPurchasedProducts.map((product) => (
                            <div
                                className="customer-insight-product"
                                key={product.productId}
                            >
                                {product.image ? (
                                    <img src={product.image} alt={product.name} />
                                ) : (
                                    <div className="customer-product-placeholder">
                                        <Package size={20} />
                                    </div>
                                )}

                                <div className="customer-insight-product-info">
                                    <strong>{product.name}</strong>
                                    <p>{product.quantity} units purchased</p>
                                </div>

                                <strong className="customer-insight-product-total">
                                    {formatCurrency(product.totalSpent)}
                                </strong>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="customer-no-orders">
                        <Package size={35} />
                        <h3>No purchase insights yet</h3>
                        <p>This customer has no eligible product purchases.</p>
                    </div>
                )}
            </div>


            <div className="customer-activity-section">
                <div className="customer-activity-header">
                    <div>
                        <h2>
                            <ActivityIcon size={21} />
                            Customer Activity Timeline
                        </h2>
                        <p>Recent activities and events from this customer.</p>
                    </div>

                    <span>{activities.length} Activities</span>
                </div>

                {activityLoading ? (
                    <div className="customer-no-orders">
                        Loading customer activities...
                    </div>
                ) : activities.length === 0 ? (
                    <div className="customer-no-orders">
                        <ActivityIcon size={38} />
                        <h3>No activities yet</h3>
                        <p>Customer activities will appear here.</p>
                    </div>
                ) : (
                    <div className="customer-activity-list">
                        {activities.map((activity) => (
                            <div
                                className="customer-activity-item"
                                key={activity._id}
                            >
                                <div className="customer-activity-icon">
                                    <ActivityIcon size={19} />
                                </div>

                                <div className="customer-activity-content">
                                    <strong>
                                        {activity.action.replaceAll("_", " ")}
                                    </strong>

                                    <p>{activity.message}</p>

                                    {activity.relatedOrder && (
                                        <div className="customer-activity-order">
                                            Order #
                                            {activity.relatedOrder._id
                                                ?.slice(-8)
                                                .toUpperCase()}

                                            {activity.relatedOrder.totalPrice != null &&
                                                ` • ${formatCurrency(
                                                    activity.relatedOrder.totalPrice
                                                )}`}
                                        </div>
                                    )}

                                    <span>
                                        {new Date(activity.createdAt).toLocaleString(
                                            "en-IN",
                                            {
                                                day: "numeric",
                                                month: "short",
                                                year: "numeric",
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            }
                                        )}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>


            <div className="customer-order-history">
                <div className="customer-order-header">
                    <div>
                        <h2>Order History</h2>
                        <p>All orders placed by this customer.</p>
                    </div>

                    <span>{orders.length} Orders</span>
                </div>

                {orders.length === 0 ? (
                    <div className="customer-no-orders">
                        <Package size={42} />
                        <h3>No orders yet</h3>
                        <p>This customer hasn't placed any orders.</p>
                    </div>
                ) : (
                    <div className="customer-orders-list">
                        {orders.map((order) => (
                            <div
                                className="customer-order-card"
                                key={order._id}
                            >
                                <div className="customer-order-top">
                                    <div>
                                        <h3>
                                            Order #{order._id.slice(-8).toUpperCase()}
                                        </h3>
                                        <p>
                                            {formatDate(order.createdAt)}
                                        </p>
                                    </div>

                                    <span
                                        className={`customer-order-status ${getStatusClass(order.orderStatus)}`}
                                    >
                                        {order.orderStatus}
                                    </span>
                                </div>

                                <div className="customer-order-products">
                                    {order.orderItems?.map((item, index) => (
                                        <div
                                            className="customer-order-product"
                                            key={item._id || index}
                                        >
                                            {item.image ? (
                                                <img
                                                    src={item.image}
                                                    alt={item.name}
                                                />
                                            ) : (
                                                <div className="customer-product-placeholder">
                                                    <Package size={20} />
                                                </div>
                                            )}

                                            <div>
                                                <strong>{item.name}</strong>
                                                <p>
                                                    Qty: {item.quantity} ×{" "}
                                                    {formatCurrency(item.price)}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="customer-order-bottom">
                                    <div>
                                        <p>Payment Method</p>
                                        <strong>{order.paymentMethod}</strong>
                                    </div>

                                    <div>
                                        <p>Payment Status</p>
                                        <strong>{order.paymentStatus}</strong>
                                    </div>

                                    <div className="customer-order-total">
                                        <p>Order Total</p>
                                        <strong>
                                            {formatCurrency(order.totalPrice)}
                                        </strong>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default AdminCustomerDetails;
