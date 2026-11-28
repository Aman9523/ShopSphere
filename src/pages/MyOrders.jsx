
import React, { useEffect, useState } from "react";
import API from "../services/api";
import { Package, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import "./MyOrders.css";

function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyOrders;
