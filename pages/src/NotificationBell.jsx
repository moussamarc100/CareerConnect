import { useEffect, useRef, useState } from "react";
import "./NotificationBell.css";
import { useNavigate } from "react-router-dom";
import {
  clearReadNotifications,
  deleteNotification,
  markNotificationRead,
  notificationPath,
} from "./utils/notificationActions";
import { formatInterviewDate } from "./utils/interviewFormat";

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

  // Runs one update request at a time (click, delete or clear) so refreshes
  // and repeated clicks cannot overwrite each other.
  const runUpdate = async (action) => {
    if (updateInProgress.current) return;
    updateInProgress.current = true;
    setIsUpdating(true);
    requestVersion.current++;
    setErrorMessage("");
    try {
      await action();
    } catch (error) {
      setErrorMessage(error.message || "Could not update notification. Please try again.");
    } finally {
      updateInProgress.current = false;
      setIsUpdating(false);
    }
  };

  const handleNotificationClick = (item) => runUpdate(async () => {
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
  });

  // US-29: remove one notification from the list once the server confirms.
  const handleDelete = (item) => runUpdate(async () => {
    const result = await deleteNotification(item.id);
    setNotifications(current => current.filter(notification => notification.id !== item.id));
    setUnreadCount(result.unreadCount);
  });

  // US-29: remove every read notification; unread ones stay.
  const handleClearRead = () => runUpdate(async () => {
    const result = await clearReadNotifications();
    const removed = new Set(result.removedIds);
    setNotifications(current => current.filter(notification => !removed.has(notification.id)));
    setUnreadCount(result.unreadCount);
  });

  const hasRead = notifications.some(item => item.read);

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
          <div className="bell-header">
            <p className="bell-title">Notifications</p>
            {hasRead && (
              <button type="button" className="bell-clear" onClick={handleClearRead} disabled={isUpdating}>
                Clear read
              </button>
            )}
          </div>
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
                {item.type === "interview" && <span className="bell-badge">Interview invitation</span>}
                {item.type === "interview-reminder" && <span className="bell-badge">Interview reminder</span>}
                <span className="bell-message">{item.message}</span>
                {item.interviewAt && (
                  <span className="bell-interview-time">
                    Interview: {formatInterviewDate(item.interviewAt)}
                  </span>
                )}
                <span className="bell-read-state">{item.read ? "Read" : "Unread"}</span>
                <span className="bell-date">
                  {new Date(item.createdAt).toLocaleString()}
                </span>
                </button>
                <button type="button" className="bell-delete" aria-label="Delete notification"
                  onClick={() => handleDelete(item)} disabled={isUpdating}>
                  ×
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
