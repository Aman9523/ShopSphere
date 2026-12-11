
import React from "react";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";
import "./Account.css";

function Account() {
  const { user } = useAuth();

  return (
    <div className="account-page">
      <div className="account-card">
        <h1>My Account</h1>
        <p className="account-subtitle">
          Welcome to your ShopSphere account!
        </p>

        <div className="account-avatar">
          {user?.name?.charAt(0).toUpperCase()}
        </div>

        <div className="account-details">
          <p><strong>Name:</strong> {user?.name}</p>
          <p className="email-detail">
            <strong>Email:</strong>
            <span className="email-value">{user?.email}</span>
          </p>
        </div>
      </div>
      <div className="account-actions">
        <Link to="/my-orders" className="account-action-btn">
          My Orders
        </Link>

        <Link to="/products" className="account-action-btn">
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}

export default Account;
