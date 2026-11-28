
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../services/api";
import "./DemoPayment.css";

function DemoPayment() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const response = await API.get("/orders/myorders");

        const foundOrder = response.data.orders.find(
          (item) => item._id === orderId
        );

        if (!foundOrder) {
          setError("Order not found.");
          return;
        }

        if (foundOrder.paymentMethod !== "Demo Online Payment") {
          setError("This order is not a demo payment order.");
          return;
        }

        setOrder(foundOrder);
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load order."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId]);

  const handlePayment = async (outcome) => {
    try {
      setProcessing(true);
      setError("");

      await API.post("/orders/demo-payment", {
        orderId,
        outcome,
      });

      if (outcome === "success") {
        alert("Demo payment successful!");
      } else {
        alert("Demo payment failed!");
      }

      navigate("/account");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to process payment."
      );
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return <div className="demo-payment-page">Loading payment...</div>;
  }

  if (error && !order) {
    return (
      <div className="demo-payment-page">
        <p className="demo-payment-error">{error}</p>
        <button onClick={() => navigate("/account")}>
          Go to Account
        </button>
      </div>
    );
  }

  return (
    <div className="demo-payment-page">
      <div className="demo-payment-card">
        <h1>ShopSphere Demo Payment</h1>

        <p className="demo-payment-notice">
          This is a simulated payment. No real money will be charged.
        </p>

        <div className="demo-payment-details">
          <p>
            <strong>Order ID:</strong> {order._id}
          </p>

          <h2>
            ₹{order.totalPrice.toLocaleString("en-IN")}
          </h2>

          <p>Payment Method: Demo Online Payment</p>
          <p>Payment Status: {order.paymentStatus}</p>
        </div>

        {error && (
          <p className="demo-payment-error">{error}</p>
        )}

        <div className="demo-payment-actions">
          <button
            className="demo-success-btn"
            onClick={() => handlePayment("success")}
            disabled={processing || order.paymentStatus !== "Pending"}
          >
            {processing ? "Processing..." : "Simulate Successful Payment"}
          </button>

          <button
            className="demo-failure-btn"
            onClick={() => handlePayment("failure")}
            disabled={processing || order.paymentStatus !== "Pending"}
          >
            Simulate Failed Payment
          </button>
        </div>

        <button
          className="demo-cancel-btn"
          onClick={() => navigate("/account")}
          disabled={processing}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

export default DemoPayment;
