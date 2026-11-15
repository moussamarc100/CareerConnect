import { useEffect, useRef, useState } from "react";
import "./NotificationBell.css";
import { useNavigate } from "react-router-dom";
import { markNotificationRead, notificationPath } from "./utils/notificationActions";

// How often the bell asks the server for new notifications.
const REFRESH_MS = 60 * 1000;

function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const wrapperRef = useRef(null);
  const navigate = useNavigate();
  const [isUpdating, setIsUpdating] = useState(false);
  // Ignore an older refresh if a click has changed the read state since it started.
  const requestVersion = useRef(0);
  const updateInProgress = useRef(false);

  const loadNotifications = async () => {
    if (updateInProgress.current) return;
    const version = ++requestVersion.current;
    try {
      const response = await fetch("/api/notifications", {
        credentials: "same-origin",
      });

      // The page itself redirects to /login when the user is logged out.
      if (!response.ok) {
        throw new Error("Could not load notifications.");
      }

      const result = await response.json();
      if (version !== requestVersion.current) return;
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
      setErrorMessage("");
    } catch (error) {
      if (version === requestVersion.current) setErrorMessage("Could not load notifications.");
    }
  };

  // Load once, then refresh every minute.
  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  // Close the panel when the user clicks somewhere else.
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const handleToggle = () => {
    setIsOpen(!isOpen);
    // Looking at the list does not mark all notifications as read.
    if (!isOpen) loadNotifications();
  };

  const handleNotificationClick = async (item) => {
    if (updateInProgress.current) return;
    updateInProgress.current = true;
    setIsUpdating(true);
    requestVersion.current++;
    setErrorMessage("");
    try {
      const result = await markNotificationRead(item.id);
      setNotifications(current => current.map(notification =>
        notification.id === item.id ? result.notification : notification
      ));
      setUnreadCount(result.unreadCount);
      const path = notificationPath(item);
      if (path) {
        setIsOpen(false);
        navigate(path);
      }
    } catch (error) {
      setErrorMessage(error.message || "Could not update notification. Please try again.");
    } finally {
      updateInProgress.current = false;
      setIsUpdating(false);
    }
  };

  return (
    <div className="notification-bell" ref={wrapperRef}>
      <button
        type="button"
        className="bell-button"
        onClick={handleToggle}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={isOpen}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path
            d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3a1.5 1.5 0 0 0-3 0v1.16A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z"
            fill="currentColor"
          />
        </svg>
        {unreadCount > 0 && <span className="bell-count">{unreadCount}</span>}
      </button>

      {isOpen && (
        <div className="bell-panel">
          <p className="bell-title">Notifications</p>
          {errorMessage && <p className="bell-empty" role="alert">{errorMessage}</p>}
          {!errorMessage && notifications.length === 0 && (
            <p className="bell-empty">No notifications yet.</p>
          )}
          <ul className="bell-list">
            {notifications.map((item) => (
              <li
                key={item.id}
                className={`bell-item bell-${item.type}${item.read ? "" : " unread"}`}
              >
                <button type="button" className="bell-item-button"
                  onClick={() => handleNotificationClick(item)} disabled={isUpdating}>
                <span className="bell-message">{item.message}</span>
                <span className="bell-read-state">{item.read ? "Read" : "Unread"}</span>
                <span className="bell-date">
                  {new Date(item.createdAt).toLocaleString()}
                </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
