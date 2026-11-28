
import React, { useState } from "react";
import { useCart } from "../context/CartContext";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import "./Checkout.css";

function Checkout() {
  const {
    cart,
    cartTotal,
    clearCart
  } = useCart();

  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    postalCode: "",
  });

  const [paymentMethod, setPaymentMethod] = useState(
  "Cash on Delivery"
);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (cart.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const orderItems = cart.map((item) => ({
        product: item._id || item.id,
        quantity: item.quantity,
      }));

      const shippingAddress = {
        ...formData,
      };

      const response = await API.post("/orders", {
        orderItems,
        shippingAddress,
        paymentMethod: paymentMethod,
      });

      if (paymentMethod === "Demo Online Payment") {
  clearCart();

  navigate(`/demo-payment/${response.data._id}`);
  return;
}

alert("Order placed successfully!");

clearCart();

navigate("/account");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to place your order. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="checkout-page">
        <h2>Your cart is empty!</h2>
        <button onClick={() => navigate("/products")}>
          Shop Now
        </button>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <h1>Checkout</h1>

      <div className="checkout-layout">
        <form
          className="checkout-form"
          onSubmit={handleSubmit}
        >
          <h2>Shipping Details</h2>

          {error && (
            <p className="checkout-error">{error}</p>
          )}

          <label>Full Name</label>
          <input
            type="text"
            name="fullName"
            value={formData.fullName}
            onChange={handleChange}
            required
          />

          <label>Email</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <label>Phone Number</label>
          <input
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            pattern="[0-9]{10}"
            maxLength="10"
            required
          />

          <label>Address</label>
          <textarea
            name="address"
            value={formData.address}
            onChange={handleChange}
            required
          />

          <label>City</label>
          <input
            type="text"
            name="city"
            value={formData.city}
            onChange={handleChange}
            required
          />

          <label>State</label>
          <input
            type="text"
            name="state"
            value={formData.state}
            onChange={handleChange}
            required
          />

          <label>PIN Code</label>
          <input
            type="text"
            name="postalCode"
            value={formData.postalCode}
            onChange={handleChange}
            pattern="[0-9]{6}"
            maxLength="6"
            required
          />

          <h2>Payment Method</h2>

<div className="payment-method-options">

  <label className="payment-option">
    <input
      type="radio"
      name="paymentMethod"
      value="Cash on Delivery"
      checked={paymentMethod === "Cash on Delivery"}
      onChange={(e) => setPaymentMethod(e.target.value)}
    />
    <span>Cash on Delivery</span>
  </label>

  <label className="payment-option">
    <input
      type="radio"
      name="paymentMethod"
      value="Demo Online Payment"
      checked={paymentMethod === "Demo Online Payment"}
      onChange={(e) => setPaymentMethod(e.target.value)}
    />
    <span>Demo Online Payment</span>
  </label>

</div>
          <button
            type="submit"
            className="place-order-btn"
            disabled={loading}
          >
            {loading ? "Placing Order..." : "Place Order"}
          </button>
        </form>

        <div className="checkout-summary">
          <h2>Your Order</h2>

          {cart.map((item) => (
            <div className="checkout-item" key={item.id}>
              <img src={item.image} alt={item.name} />

              <div>
                <h4>{item.name}</h4>
                <p>Quantity: {item.quantity}</p>
                <p>
                  ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          ))}

          <div className="checkout-total">
            <span>Total</span>
            <strong>
              ₹{cartTotal.toLocaleString("en-IN")}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;
