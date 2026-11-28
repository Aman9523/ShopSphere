
import React, { useEffect, useState } from "react";
import API from "../services/api";
import { Trash2, Package } from "lucide-react";
import "./AdminOrders.css";

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = async () => {
    try {
      const response = await API.get("/orders");
      setOrders(response.data.orders || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to fetch orders."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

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

  if (loading) {
    return (
      <div className="admin-orders-page">
        <h2>Loading orders...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-orders-page">
        <h2>Error</h2>
        <p className="admin-orders-error">{error}</p>
      </div>
    );
  }

  return (
    <div className="admin-orders-page">
      <h1>Manage Orders</h1>
      <p className="admin-orders-subtitle">
        View and manage customer orders.
      </p>

      {orders.length === 0 ? (
        <div className="admin-no-orders">
          <Package size={50} />
          <h2>No Orders Found</h2>
          <p>Customer orders will appear here.</p>
        </div>
      ) : (
        <div className="admin-orders-list">
          {orders.map((order) => (
            <div className="admin-order-card" key={order._id}>
              <div className="admin-order-header">
                <div>
                  <h3>
                    Order #{order._id.slice(-8).toUpperCase()}
                  </h3>

                  <p>
                    {new Date(order.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>

                <span className={`admin-order-status ${order.orderStatus.toLowerCase()}`}>
                  {order.orderStatus}
                </span>
              </div>

              <div className="admin-customer-info">
                <h4>Customer Details</h4>
                <p>
                  <strong>Name:</strong>{" "}
                  {order.shippingAddress?.fullName}
                </p>
                <p>
                  <strong>Email:</strong>{" "}
                  {order.shippingAddress?.email}
                </p>
                <p>
                  <strong>Phone:</strong>{" "}
                  {order.shippingAddress?.phone}
                </p>
                <p>
                  <strong>Address:</strong>{" "}
                  {order.shippingAddress?.address},{" "}
                  {order.shippingAddress?.city},{" "}
                  {order.shippingAddress?.state} -{" "}
                  {order.shippingAddress?.postalCode}
                </p>
              </div>

              <div className="admin-order-items">
                <h4>Ordered Products</h4>

                {order.orderItems.map((item, index) => (
                  <div
                    className="admin-order-product"
                    key={item._id || index}
                  >
                    <img src={item.image} alt={item.name} />

                    <div>
                      <h5>{item.name}</h5>
                      <p>Quantity: {item.quantity}</p>
                      <p>
                        ₹{item.price.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="admin-order-bottom">
                <div className="admin-order-payment">
                  <p>Payment</p>
                  <strong>{order.paymentMethod}</strong>
                  <span>{order.paymentStatus}</span>
                </div>

                <div className="admin-order-total">
                  <p>Total</p>
                  <strong>
                    ₹{order.totalPrice.toLocaleString("en-IN")}
                  </strong>
                </div>
              </div>

              <div className="admin-order-actions">
                <div className="status-control">
                  <label>Update Status</label>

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

                <button
                  className="admin-delete-order-btn"
                  onClick={() => deleteOrder(order._id)}
                >
                  <Trash2 size={17} />
                  Delete Order
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminOrders;
