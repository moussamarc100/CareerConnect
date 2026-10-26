import { useEffect, useRef, useState } from "react";
import "./NotificationBell.css";

// How often the bell asks the server for new notifications.
const REFRESH_MS = 60 * 1000;

function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const wrapperRef = useRef(null);

  const loadNotifications = async () => {
    try {
      const response = await fetch("/api/notifications", {
        credentials: "same-origin",
      });

      // The page itself redirects to /login when the user is logged out.
      if (!response.ok) {
        return;
      }

      const result = await response.json();
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
      setErrorMessage("");
    } catch (error) {
      setErrorMessage("Could not load notifications.");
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

  const handleToggle = async () => {
    const opening = !isOpen;
    setIsOpen(opening);

    // Opening the panel marks everything as read.
    // New items stay highlighted until the next refresh.
    if (opening && unreadCount > 0) {
      setUnreadCount(0);
      try {
        await fetch("/api/notifications/read-all", {
          method: "PATCH",
          credentials: "same-origin",
        });
      } catch (error) {
        // Not critical: they will be marked read next time.
      }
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
          {errorMessage && <p className="bell-empty">{errorMessage}</p>}
          {!errorMessage && notifications.length === 0 && (
            <p className="bell-empty">No notifications yet.</p>
          )}
          <ul className="bell-list">
            {notifications.map((item) => (
              <li
                key={item.id}
                className={`bell-item bell-${item.type}${item.read ? "" : " unread"}`}
              >
                <p>{item.message}</p>
                <span className="bell-date">
                  {new Date(item.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
