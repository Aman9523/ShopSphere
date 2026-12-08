
import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  ShoppingBag,
  UserPlus,
  CreditCard,
  Package,
  RefreshCw,
  Check,
} from "lucide-react";
import API from "../services/api";
import socket from "../services/socket";
import "./AdminNotifications.css";

function AdminNotifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(
    () => localStorage.getItem("shopsphere-notification-sound") === "true"
  );
  const audioContextRef = useRef(null);
  const soundEnabledRef = useRef(soundEnabled);
  const processedNotificationIdsRef = useRef(new Set());
  const [desktopNotificationPermission, setDesktopNotificationPermission] =
    useState(
      "Notification" in window
        ? Notification.permission
        : "unsupported"
    );

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const toggleNotificationSound = async () => {
    try {
      if (!audioContextRef.current) {
        const AudioContext =
          window.AudioContext || window.webkitAudioContext;

        if (!AudioContext) {
          throw new Error("Audio is not supported by this browser.");
        }

        audioContextRef.current = new AudioContext();

        if (soundEnabledRef.current) {
          if (audioContextRef.current.state === "suspended") {
            await audioContextRef.current.resume();
          }

          return;
        }
      }

      if (audioContextRef.current.state === "suspended") {
        await audioContextRef.current.resume();
      }

      const next = !soundEnabledRef.current;

      soundEnabledRef.current = next;
      setSoundEnabled(next);

      localStorage.setItem(
        "shopsphere-notification-sound",
        String(next)
      );
    } catch (error) {
      console.error("Unable to enable notification sound:", error);
    }
  };

  const enableDesktopNotifications = async () => {
    if (!("Notification" in window)) {
      setDesktopNotificationPermission("unsupported");
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      setDesktopNotificationPermission(permission);
    } catch (error) {
      console.error("Desktop notification permission error:", error);
    }
  };


  const playNotificationSound = () => {
    if (!soundEnabledRef.current || !audioContextRef.current) return;

    const audioContext = audioContextRef.current;
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, audioContext.currentTime);

    gainNode.gain.setValueAtTime(0.15, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + 0.25
    );

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.25);
  };

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/notifications");

      const fetchedNotifications = response.data.notifications || [];

      setNotifications((previous) => {
        const notificationMap = new Map();

        fetchedNotifications.forEach((notification) => {
          notificationMap.set(notification._id, notification);
        });

        previous.forEach((notification) => {
          if (!notificationMap.has(notification._id)) {
            notificationMap.set(notification._id, notification);
          }
        });

        return Array.from(notificationMap.values())
          .sort(
            (a, b) =>
              new Date(b.createdAt) - new Date(a.createdAt)
          )
          .slice(0, 50);
      });

      fetchedNotifications.forEach((notification) => {
        processedNotificationIdsRef.current.add(notification._id);
      });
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
      const notificationId = newNotification._id;

      if (
        !notificationId ||
        processedNotificationIdsRef.current.has(notificationId)
      ) {
        return;
      }

      processedNotificationIdsRef.current.add(notificationId);

      setNotifications((previous) =>
        [newNotification, ...previous].slice(0, 50)
      );

      // Play notification sound
      playNotificationSound();

      // Show desktop notification
      if (
        document.hidden &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        const desktopNotification = new Notification(
          newNotification.title || "ShopSphere Notification",
          {
            body: newNotification.message,
            tag: notificationId,
          }
        );

        desktopNotification.onclick = () => {
          window.focus();
          desktopNotification.close();
        };
      }

      // Update Navbar unread count
      window.dispatchEvent(new Event("notificationsUpdated"));
    };

    socket.on("newNotification", handleNewNotification);

    return () => {
      socket.off("newNotification", handleNewNotification);
    };
  }, []);


  // Mark one notification as read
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

      // Update Navbar unread count
      window.dispatchEvent(
        new Event("notificationsUpdated")
      );
      return true;
    } catch (err) {
      setError("Unable to mark notification as read.");
    }
    return false;
  };
  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      await API.put("/notifications/read-all");

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          isRead: true,
        }))
      );

      // Update Navbar unread count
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

    switch (notification.type) {
      case "ORDER_PLACED":
      case "ORDER_STATUS_UPDATED":
      case "PAYMENT_STATUS_UPDATED":
        if (notification.relatedOrder?._id) {
          navigate(
            `/admin/orders?orderId=${notification.relatedOrder._id}`
          );
        } else if (notification.relatedOrder) {
          navigate(
            `/admin/orders?orderId=${notification.relatedOrder}`
          );
        } else {
          navigate("/admin/orders");
        }
        break;

      case "USER_REGISTERED":
        navigate("/admin");
        break;

      default:
        break;
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "USER_REGISTERED":
        return <UserPlus />;

      case "ORDER_PLACED":
        return <ShoppingBag />;

      case "ORDER_STATUS_UPDATED":
        return <Package />;

      case "PAYMENT_STATUS_UPDATED":
        return <CreditCard />;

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
          <h1>Notifications</h1>
          <p>
            Stay updated with customer registrations, orders and payments.
          </p>
        </div>

        <div className="notification-header-actions">
          <button
            className="notification-sound-btn"
            onClick={toggleNotificationSound}
          >
            <Bell size={17} />
            {soundEnabled ? "Sound On" : "Sound Off"}
          </button>

          <button
            className="notification-sound-btn"
            onClick={enableDesktopNotifications}
            disabled={
              desktopNotificationPermission === "granted" ||
              desktopNotificationPermission === "unsupported"
            }
          >
            <Bell size={17} />
            {desktopNotificationPermission === "granted"
              ? "Desktop Notifications On"
              : desktopNotificationPermission === "denied"
                ? "Permission Blocked"
                : desktopNotificationPermission === "unsupported"
                  ? "Not Supported"
                  : "Enable Desktop Notifications"}
          </button>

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
          <p>New activity will appear here.</p>
        </div>
      ) : (
        <div className="notifications-list">
          {notifications.map((notification) => (
            <div
              className={`notification-card ${notification.isRead ? "read" : "unread"
                }`}
              key={notification._id}
              onClick={() => handleNotificationClick(notification)}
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

export default AdminNotifications;
