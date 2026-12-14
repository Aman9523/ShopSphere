
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import API from "../services/api";
import {
  Trash2,
  Package,
  CalendarDays,
  UserRound,
  MapPin,
  Mail,
  Phone,
  CreditCard,
  ShoppingBag,
  Truck,
} from "lucide-react";
import "./AdminOrders.css";

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  const [searchParams] = useSearchParams();
  const highlightedOrderId = searchParams.get("orderId");

  const fetchOrders = async (page = currentPage) => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get(
        `/orders?page=${page}&limit=10`
      );

      setOrders(response.data.orders || []);
      setCurrentPage(response.data.currentPage || page);
      setTotalPages(response.data.totalPages || 1);
      setTotalOrders(response.data.totalOrders || 0);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to fetch orders."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);
  useEffect(() => {
    if (!highlightedOrderId || loading || orders.length === 0) {
      return;
    }

    const orderExists = orders.some(
      (order) => order._id === highlightedOrderId
    );

    if (!orderExists) return;

    const timer = setTimeout(() => {
      const orderElement = document.getElementById(
        `order-${highlightedOrderId}`
      );

      if (orderElement) {
        orderElement.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [highlightedOrderId, loading, orders]);
  const updateStatus = async (orderId, orderStatus) => {
    try {
      await API.put(`/orders/${orderId}`, { orderStatus });

      setOrders((prevOrders) =>
        prevOrders.map((order) =>
          order._id === orderId
            ? { ...order, orderStatus }
            : order
        )
      );
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Failed to update order status."
      );
    }
  };

  const updatePayment = async (orderId, paymentStatus) => {
    try {
      await API.put(`/orders/${orderId}/payment`, {
        paymentStatus,
      });

      setOrders((prevOrders) =>
        prevOrders.map((order) =>
          order._id === orderId
            ? { ...order, paymentStatus }
            : order
        )
      );
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Failed to update payment status."
      );
    }
  };

  const deleteOrder = async (orderId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this order?"
    );

    if (!confirmDelete) return;

    try {
      await API.delete(`/orders/${orderId}`);

      setOrders((prevOrders) =>
        prevOrders.filter((order) => order._id !== orderId)
      );
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Failed to delete order."
      );
    }
  };

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString("en-IN");

  if (loading) {
    return (
      <div className="admin-orders-page">
        <div className="admin-orders-message">
          <Package size={35} />
          <h2>Loading Orders...</h2>
          <p>Please wait while we fetch your orders.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-orders-page">
        <div className="admin-orders-message">
          <h2>Something went wrong</h2>
          <p className="admin-orders-error">{error}</p>
          <button onClick={fetchOrders}>Try Again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-orders-page">

      {/* Page Header */}
      <div className="admin-orders-heading">
        <div>
          <span className="admin-orders-label">
            ADMINISTRATION
          </span>

          <h1>Manage Orders</h1>

          <p>
            View, track and manage all customer orders.
          </p>
        </div>

        <div className="orders-count-card">
          <Package size={25} />
          <div>
            <strong>{totalOrders}</strong>
            <span>Total Orders</span>
          </div>
        </div>
      </div>

      {/* Orders List */}
      {orders.length === 0 ? (
        <div className="admin-no-orders">
          <div className="empty-orders-icon">
            <ShoppingBag size={38} />
          </div>

          <h2>No Orders Found</h2>
          <p>Customer orders will appear here.</p>
        </div>
      ) : (
        <div className="admin-orders-list">

          {orders.map((order) => {
            const statusClass = String(
              order.orderStatus || "pending"
            ).toLowerCase().replace(/\s+/g, "-");

            return (
              <div
                className={`admin-order-card ${highlightedOrderId === order._id ? "highlighted-order" : ""
                  }`}
                id={`order-${order._id}`}
                key={order._id}
              >

                {/* Order Header */}
                <div className="admin-order-header">
                  <div className="order-heading-info">
                    <span className="order-small-label">
                      ORDER ID
                    </span>

                    <h3>
                      #{order._id.slice(-8).toUpperCase()}

                    </h3>

                    <p>
                      <CalendarDays size={15} />
                      {new Date(order.createdAt).toLocaleString(
                        "en-IN"
                      )}
                    </p>
                  </div>

                  <span
                    className={`admin-order-status ${statusClass}`}
                  >
                    {order.orderStatus}
                  </span>
                </div>

                {/* Customer Information */}
                <div className="admin-order-content">

                  <div className="admin-customer-info">
                    <div className="order-section-title">
                      <UserRound size={19} />
                      <h4>Customer Details</h4>
                    </div>

                    <div className="customer-detail-row">
                      <UserRound size={16} />
                      <div>
                        <span>Full Name</span>
                        <strong>
                          {order.shippingAddress?.fullName || "N/A"}
                        </strong>
                      </div>
                    </div>

                    <div className="customer-detail-row">
                      <Mail size={16} />
                      <div>
                        <span>Email Address</span>
                        <strong>
                          {order.shippingAddress?.email || "N/A"}
                        </strong>
                      </div>
                    </div>

                    <div className="customer-detail-row">
                      <Phone size={16} />
                      <div>
                        <span>Phone Number</span>
                        <strong>
                          {order.shippingAddress?.phone || "N/A"}
                        </strong>
                      </div>
                    </div>

                    <div className="customer-detail-row">
                      <MapPin size={16} />
                      <div>
                        <span>Shipping Address</span>
                        <strong>
                          {[
                            order.shippingAddress?.address,
                            order.shippingAddress?.city,
                            order.shippingAddress?.state,
                            order.shippingAddress?.postalCode,
                          ]
                            .filter(Boolean)
                            .join(", ") || "N/A"}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Products */}
                  <div className="admin-order-items">
                    <div className="order-section-title">
                      <ShoppingBag size={19} />
                      <h4>Ordered Products</h4>
                    </div>

                    {order.orderItems.map((item, index) => (
                      <div
                        className="admin-order-product"
                        key={item._id || index}
                      >
                        <div className="order-product-image">
                          <img
                            src={item.image}
                            alt={item.name}
                          />
                        </div>

                        <div className="order-product-info">
                          <h5>{item.name}</h5>
                          <p>Quantity: {item.quantity}</p>
                        </div>

                        <strong className="order-product-price">
                          ₹{formatPrice(item.price)}
                        </strong>
                      </div>
                    ))}
                  </div>

                </div>

                {/* Payment and Total */}
                <div className="admin-order-bottom">

                  <div className="admin-order-payment">
                    <CreditCard size={20} />
                    <div>
                      <span>Payment Method</span>
                      <strong>{order.paymentMethod || "N/A"}</strong>
                    </div>
                    <span className="payment-status">
                      {order.paymentStatus || "N/A"}
                    </span>
                  </div>

                  <div className="admin-order-total">
                    <span>Order Total</span>
                    <strong>
                      ₹{formatPrice(order.totalPrice)}
                    </strong>
                  </div>

                </div>

                {/* Order Actions */}
                <div className="admin-order-actions">

                  <div className="status-control">
                    <label>
                      <Truck size={17} />
                      Update Order Status
                    </label>

                    <select
                      value={order.orderStatus}
                      onChange={(e) =>
                        updateStatus(order._id, e.target.value)
                      }
                    >
                      <option value="Pending">Pending</option>
                      <option value="Processing">Processing</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div className="status-control payment-control">
                    <label>
                      <CreditCard size={17} />
                      Update Payment Status
                    </label>

                    <select
                      value={order.paymentStatus || "Pending"}
                      onChange={(e) =>
                        updatePayment(order._id, e.target.value)
                      }
                    >
                      <option value="Pending">Pending</option>
                      <option value="Paid">Paid</option>
                      <option value="Failed">Failed</option>
                    </select>
                  </div>

                  <button
                    className="admin-delete-order-btn"
                    onClick={() => deleteOrder(order._id)}
                  >
                    <Trash2 size={17} />
                    Delete Order
                  </button>

                </div>

              </div>
            );
          })}

        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="admin-orders-pagination">
          <button
            disabled={currentPage === 1}
            onClick={() => fetchOrders(currentPage - 1)}
          >
            Previous
          </button>

          <span>
            Page {currentPage} of {totalPages}
          </span>

          <button
            disabled={currentPage === totalPages}
            onClick={() => fetchOrders(currentPage + 1)}
          >
            Next
          </button>
        </div>
      )}

    </div>
  );
}

export default AdminOrders;