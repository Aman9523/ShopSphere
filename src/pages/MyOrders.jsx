
import React, { useEffect, useState } from "react";
import API from "../services/api";
import { Package, ShoppingBag, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import "./MyOrders.css";

function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingOrderId, setCancellingOrderId] = useState(null);
  const [returnRequestingOrderId, setReturnRequestingOrderId] = useState(null);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const response = await API.get("/orders/myorders");
        setOrders(response.data.orders || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load your orders."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  const handleCancelOrder = async (order) => {
    const reason = window.prompt(
      "Please enter the reason for cancelling this order:"
    );

    if (reason === null) return;

    if (!reason.trim()) {
      alert("Cancellation reason is required.");
      return;
    }

    if (reason.trim().length > 500) {
      alert("Cancellation reason cannot exceed 500 characters.");
      return;
    }

    if (!window.confirm("Are you sure you want to cancel this order?")) {
      return;
    }

    try {
      setCancellingOrderId(order._id);

      await API.put(`/orders/${order._id}/cancel`, {
        reason: reason.trim(),
      });

      setOrders((previousOrders) =>
        previousOrders.map((item) =>
          item._id === order._id
            ? {
              ...item,
              orderStatus: "Cancelled",
              cancellationDetails: {
                cancelledBy: "Customer",
                reason: reason.trim(),
                cancelledAt: new Date(),
              },
            }
            : item
        )
      );

      alert("Order cancelled successfully.");
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Unable to cancel order."
      );
    } finally {
      setCancellingOrderId(null);
    }
  };

  const handleReturnRequest = async (order) => {
    const reason = window.prompt(
      "Please enter the reason for returning this order:"
    );

    if (reason === null) return;

    if (!reason.trim()) {
      alert("Return reason is required.");
      return;
    }

    if (reason.trim().length > 500) {
      alert("Return reason cannot exceed 500 characters.");
      return;
    }

    if (!window.confirm("Are you sure you want to submit this return request?")) {
      return;
    }

    try {
      setReturnRequestingOrderId(order._id);

      const response = await API.post(
        `/orders/${order._id}/return`,
        { reason: reason.trim() }
      );

      setOrders((previousOrders) =>
        previousOrders.map((item) =>
          item._id === order._id
            ? {
              ...item,
              returnDetails: response.data.order.returnDetails,
            }
            : item
        )
      );

      alert("Return request submitted successfully.");
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Unable to submit return request."
      );
    } finally {
      setReturnRequestingOrderId(null);
    }
  };

  if (loading) {
    return (
      <div className="my-orders-page">
        <h2>Loading your orders...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="my-orders-page">
        <h2>Something went wrong</h2>
        <p className="orders-error">{error}</p>
      </div>
    );
  }

  return (
    <div className="my-orders-page">
      <h1>My Orders</h1>
      <p className="orders-subtitle">
        Track and manage your purchases.
      </p>

      {orders.length === 0 ? (
        <div className="no-orders">
          <ShoppingBag size={60} />

          <h2>No Orders Yet!</h2>

          <p>
            You haven't placed any orders yet.
          </p>

          <Link to="/products" className="shop-now-btn">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <div className="order-card" key={order._id}>
              <div className="order-header">
                <div>
                  <h3>
                    <Package size={19} />
                    Order #{order._id.slice(-8).toUpperCase()}
                  </h3>

                  <p>
                    Placed on{" "}
                    {new Date(order.createdAt).toLocaleDateString("en-IN")}
                  </p>
                </div>

                <span
                  className={`order-status ${order.orderStatus
                    .toLowerCase()
                    .replace(/\s+/g, "-")}`}
                >
                  {order.orderStatus}
                </span>
              </div>

              <div className="order-products">
                {order.orderItems.map((item, index) => (
                  <div
                    className="order-product"
                    key={item._id || index}
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                    />

                    <div>
                      <h4>{item.name}</h4>
                      <p>Quantity: {item.quantity}</p>
                      <p>
                        ₹{item.price.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="order-footer">
                <div>
                  <p>Payment Method</p>
                  <strong>{order.paymentMethod}</strong>
                </div>

                <div>
                  <p>Payment Status</p>
                  <strong>{order.paymentStatus}</strong>
                </div>

                <div>
                  <p>Total Amount</p>
                  <strong>
                    ₹{order.totalPrice.toLocaleString("en-IN")}
                  </strong>
                </div>
              </div>
              {/* Return Request Section */}
              {(() => {
                const returnDetails = order.returnDetails;
                const returnStatus = returnDetails?.status || "Not Requested";

                const deliveredAt = order.deliveredAt
                  ? new Date(order.deliveredAt)
                  : null;

                const returnDeadline = deliveredAt
                  ? deliveredAt.getTime() + 7 * 24 * 60 * 60 * 1000
                  : null;

                const isEligible =
                  order.orderStatus === "Delivered" &&
                  deliveredAt &&
                  Date.now() <= returnDeadline &&
                  returnStatus === "Not Requested";

                return (
                  <div className="return-request-section">
                    {returnStatus !== "Not Requested" && (
                      <div className="return-status-info">
                        <strong>Return Status:</strong>{" "}
                        <span className={`return-status ${returnStatus.toLowerCase()}`}>
                          {returnStatus}
                        </span>

                        {returnDetails.reason && (
                          <p>
                            <strong>Reason:</strong> {returnDetails.reason}
                          </p>
                        )}

                        {order.returnDetails?.adminNote && (
                          <p>
                            <strong>Admin Note:</strong>{" "}
                            {order.returnDetails.adminNote}
                          </p>
                        )}

                        {order.returnDetails?.status === "Refunded" && (
                          <div className="customer-refund-details">
                            <p>
                              <strong>Refund Amount:</strong>{" "}
                              ₹{Number(
                                order.returnDetails.refundAmount || 0
                              ).toLocaleString("en-IN")}
                            </p>

                            <p>
                              <strong>Refund Recorded:</strong>{" "}
                              {order.returnDetails.refundedAt
                                ? new Date(
                                  order.returnDetails.refundedAt
                                ).toLocaleDateString("en-IN")
                                : "N/A"}
                            </p>

                            <p>
                              This is a demo refund record. No actual money transfer was made.
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {isEligible && (
                      <button
                        className="request-return-btn"
                        onClick={() => handleReturnRequest(order)}
                        disabled={returnRequestingOrderId === order._id}
                      >
                        {returnRequestingOrderId === order._id
                          ? "Submitting..."
                          : "Request Return"}
                      </button>
                    )}

                    {order.orderStatus === "Delivered" &&
                      returnStatus === "Not Requested" &&
                      deliveredAt &&
                      Date.now() > returnDeadline && (
                        <p className="return-window-expired">
                          Return window has expired.
                        </p>
                      )}
                  </div>


                );
              })()}

              {["Pending", "Processing"].includes(order.orderStatus) && (
                <div className="order-actions">
                  <button
                    className="cancel-order-btn"
                    onClick={() => handleCancelOrder(order)}
                    disabled={cancellingOrderId === order._id}
                  >
                    <XCircle size={17} />
                    {cancellingOrderId === order._id
                      ? "Cancelling..."
                      : "Cancel Order"}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyOrders;
