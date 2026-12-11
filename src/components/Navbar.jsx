
import React, { useEffect, useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  Search,
  ShoppingCart,
  User,
  Bell,
  Users,
  RotateCcw,
  Menu,
  X,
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
  const [searchTerm, setSearchTerm] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  // Close mobile menu after navigation
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Notification functionality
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

  fetchUnreadCount();

  const handleNewNotification = () => {
      setUnreadCount((previous) => previous + 1);
    };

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

  // Product search
  const handleSearch = (e) => {
    e.preventDefault();

    const query = searchTerm.trim();

    if (!query) return;

    setMenuOpen(false);

    navigate(`/products?search=${encodeURIComponent(query)}`);
  };

  // Logout
  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate("/login");
  };

  // Close menu manually
  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <header className="navbar">
      <div className="nav-container">

        {/* Logo */}
        <Link to="/" className="logo" onClick={closeMenu}>
          Shop<span>Sphere</span>
        </Link>

        {/* Search Bar */}
        <form className="search-box" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          <button type="submit" aria-label="Search products">
            <Search size={20} />
          </button>
        </form>

        {/* Navigation */}
        <nav
          id="main-navigation"
          className={`nav-links ${menuOpen ? "nav-links-open" : ""}`}
        >
          <NavLink
            to="/"
            end
            onClick={closeMenu}
          >
            Home
          </NavLink>

          <NavLink
            to="/products"
            onClick={closeMenu}
          >
            Products
          </NavLink>

          {user ? (
            <>
              <NavLink to="/account" onClick={closeMenu}>
                <User size={18} />
                Account
              </NavLink>

              {user.role === "admin" && (
                <NavLink to="/admin/customers" onClick={closeMenu}>
                  <Users size={18} />
                  Customers
                </NavLink>
              )}

              {user.role === "admin" && (
                <NavLink to="/admin/returns" onClick={closeMenu}>
                  <RotateCcw size={18} />
                  Returns & Refunds
                </NavLink>
              )}

              <NavLink
                to={
                  user.role === "admin"
                    ? "/admin/notifications"
                    : "/notifications"
                }
                className="admin-notification-link"
                title="Notifications"
                onClick={closeMenu}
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
              </NavLink>

              <button onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <NavLink to="/login" onClick={closeMenu}>
              <User size={18} />
              Login
            </NavLink>
          )}

          <NavLink
            to="/cart"
            className="cart-link"
            onClick={closeMenu}
          >
            <ShoppingCart size={20} />
            Cart ({cartCount})
          </NavLink>
        </nav>

        {/* Mobile Menu Button */}
        <button
          className="mobile-menu-toggle"
          onClick={() => setMenuOpen((previous) => !previous)}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
          type="button"
        >
          {menuOpen ? <X size={26} /> : <Menu size={26} />}
        </button>

      </div>
    </header>
  );
}

export default Navbar;
