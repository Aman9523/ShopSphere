
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  Package,
  RotateCcw,
  RefreshCw,
  Check,
} from "lucide-react";

import API from "../services/api";
import socket from "../services/socket";
import "./AdminNotifications.css";

function CustomerNotifications() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/notifications");

      setNotifications(response.data.notifications || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to load notifications."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();

    const handleNewNotification = (newNotification) => {
      if (!newNotification?._id) return;

      setNotifications((previous) => {
        if (
          previous.some(
            (item) => item._id === newNotification._id
          )
        ) {
          return previous;
        }

        return [newNotification, ...previous].slice(0, 50);
      });

      window.dispatchEvent(
        new Event("notificationsUpdated")
      );
    };

    socket.on("newNotification", handleNewNotification);

    return () => {
      socket.off("newNotification", handleNewNotification);
    };
  }, []);

  const markAsRead = async (notificationId) => {
    try {
      await API.put(`/notifications/${notificationId}/read`);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification._id === notificationId
            ? { ...notification, isRead: true }
            : notification
        )
      );

      window.dispatchEvent(
        new Event("notificationsUpdated")
      );

      return true;
    } catch (err) {
      setError("Unable to mark notification as read.");
      return false;
    }
  };

  const markAllAsRead = async () => {
    try {
      await API.put("/notifications/read-all");

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          isRead: true,
        }))
      );

      window.dispatchEvent(
        new Event("notificationsUpdated")
      );
    } catch (err) {
      setError("Unable to mark all notifications as read.");
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      const success = await markAsRead(notification._id);

      if (!success) return;
    }

    if (notification.relatedOrder) {
      navigate("/my-orders");
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "ORDER_PLACED":
      case "ORDER_STATUS_UPDATED":
        return <Package />;

      case "RETURN_REQUESTED":
      case "RETURN_APPROVED":
      case "RETURN_REJECTED":
      case "RETURN_REFUNDED":
        return <RotateCcw />;

      default:
        return <Bell />;
    }
  };

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead
  ).length;

  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="admin-notifications-page">
      <div className="notifications-header">
        <div>
          <h1>My Notifications</h1>
          <p>
            Stay updated with your orders, returns and refunds.
          </p>
        </div>

        <div className="notification-header-actions">
          <button
            className="notification-refresh-btn"
            onClick={fetchNotifications}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <button
            className="mark-all-btn"
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
          >
            <CheckCheck size={17} />
            Mark all as read
          </button>
        </div>
      </div>

      <div className="notification-summary">
        <div className="notification-summary-icon">
          <Bell size={24} />
        </div>

        <div>
          <h3>{unreadCount}</h3>
          <p>Unread Notifications</p>
        </div>
      </div>

      {error && (
        <div className="notification-error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="notifications-loading">
          Loading notifications...
        </div>
      ) : notifications.length === 0 ? (
        <div className="notifications-empty">
          <Bell size={42} />
          <h3>No notifications yet</h3>
          <p>Your order and return updates will appear here.</p>
        </div>
      ) : (
        <div className="notifications-list">
          {notifications.map((notification) => (
            <div
              className={`notification-card ${
                notification.isRead ? "read" : "unread"
              }`}
              key={notification._id}
              onClick={() =>
                handleNotificationClick(notification)
              }
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleNotificationClick(notification);
                }
              }}
            >
              <div className="notification-icon">
                {getNotificationIcon(notification.type)}
              </div>

              <div className="notification-content">
                <div className="notification-title-row">
                  <h3>{notification.title}</h3>

                  {!notification.isRead && (
                    <span className="unread-indicator">
                      New
                    </span>
                  )}
                </div>

                <p>{notification.message}</p>

                <span className="notification-date">
                  {formatDate(notification.createdAt)}
                </span>
              </div>

              {!notification.isRead && (
                <button
                  className="mark-read-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    markAsRead(notification._id);
                  }}
                  title="Mark as read"
                >
                  <Check size={18} />
                  <span>Mark read</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default CustomerNotifications;
