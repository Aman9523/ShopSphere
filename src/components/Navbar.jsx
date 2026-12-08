import React, { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Search,
  ShoppingCart,
  User,
  Bell,
  Users,
  RotateCcw,
} from "lucide-react";
import "./Navbar.css";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";
import socket from "../services/socket";
function Navbar() {
  const { cartCount } = useCart();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    const fetchUnreadCount = async () => {
      try {
        const response = await API.get("/notifications/unread-count");
        setUnreadCount(response.data.count || 0);
      } catch (error) {
        console.error(
          "Failed to fetch unread notifications:",
          error
        );
      }
    };

    // Fetch the current unread count
    fetchUnreadCount();

    // Handle new notifications
    const handleNewNotification = () => {
      setUnreadCount((previous) => previous + 1);
    };

    // Handle notifications being marked as read
    const handleNotificationsUpdated = () => {
      fetchUnreadCount();
    };

    socket.on("newNotification", handleNewNotification);

    window.addEventListener(
      "notificationsUpdated",
      handleNotificationsUpdated
    );

    return () => {
      socket.off("newNotification", handleNewNotification);

      window.removeEventListener(
        "notificationsUpdated",
        handleNotificationsUpdated
      );
    };
  }, [user, location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="navbar">
      <div className="nav-container">

        {/* Logo */}
        <Link to="/" className="logo">
          Shop<span>Sphere</span>
        </Link>

        {/* Search Bar */}
        <div className="search-box">
          <input
            type="text"
            placeholder="Search products..."
          />
          <button>
            <Search size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="nav-links">
          <Link to="/">Home</Link>
          <Link to="/products">Products</Link>

          {user ? (
            <>
              <Link to="/account">
                <User size={18} />
                Account
              </Link>
              {/* Admin Customers Link */}
              {user.role === "admin" && (
                <Link to="/admin/customers">
                  <Users size={18} />
                  Customers
                </Link>
              )}

              {user.role === "admin" && (
                <Link to="/admin/returns">
                  <RotateCcw size={18} />
                  Returns & Refunds
                </Link>
              )}
              {/* Admin Notification Bell */}
              <Link
                to={
                  user.role === "admin"
                    ? "/admin/notifications"
                    : "/notifications"
                }
                className="admin-notification-link"
                title="Notifications"
              >
                <span className="notification-bell-wrapper">
                  <Bell size={20} />

                  {unreadCount > 0 && (
                    <span className="notification-count-badge">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </span>
                Notifications
              </Link>
              <button onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <Link to="/login">
              <User size={18} />
              Login
            </Link>
          )}

          <Link to="/cart" className="cart-link">
            <ShoppingCart size={20} />
            Cart ({cartCount})
          </Link>
        </nav>

      </div>
    </header>
  );
}

export default Navbar;
