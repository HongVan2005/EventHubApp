import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { io } from "socket.io-client";
import axios from "axios";
import { API_BASE_URL, SERVER_URL } from "../config";
import { useAuth } from "./AuthContext";
import { messagesAPI } from "../api/messages";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { token, user, refreshToken, updateAccessToken, logout } = useAuth();
  const socketRef = useRef(null);
  const hasRetriedRef = useRef(false);

  const [connected, setConnected] = useState(false);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [lastNotification, setLastNotification] = useState(null);
  const [lastMessage, setLastMessage] = useState(null);
  const [lastRead, setLastRead] = useState(null);

  const refreshUnreadMessages = useCallback(async () => {
    try {
      const count = await messagesAPI.unreadCount();
      setUnreadMessages(Number(count) || 0);
    } catch (err) {
      console.warn("Không đồng bộ được số tin chưa đọc:", err.message);
    }
  }, []);

  useEffect(() => {
    if (!token || !user) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      setConnected(false);
      setUnreadMessages(0);
      return;
    }

    refreshUnreadMessages();
    hasRetriedRef.current = false;

    const socket = io(SERVER_URL, {
      auth: { token },
      transports: ["websocket"],
      reconnection: true,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      hasRetriedRef.current = false;
      refreshUnreadMessages();
    });

    socket.on("disconnect", () => setConnected(false));

    socket.on("connect_error", async (err) => {
      const msg = err.message || "";
      const isTokenIssue =
        msg.includes("token") || msg.includes("Token") || msg.includes("jwt");

      if (isTokenIssue && refreshToken && !hasRetriedRef.current) {
        hasRetriedRef.current = true;

        try {
          const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
            refreshToken,
          });

          const newAccessToken = res.data.accessToken;
          await updateAccessToken(newAccessToken);
          socket.auth = { token: newAccessToken };
          socket.connect();
          return;
        } catch (refreshErr) {
          console.warn("Refresh token hết hạn khi kết nối socket.");
          logout();
          return;
        }
      }

      console.warn("Socket lỗi kết nối:", msg);
    });

    socket.on("notification:new", (payload) => {
      setUnreadNotifs((count) => count + 1);
      setLastNotification({ ...payload, receivedAt: Date.now() });
    });

    socket.on("message:new", (payload) => {
      setLastMessage({ ...payload, receivedAt: Date.now() });
      refreshUnreadMessages();
    });

    socket.on("message:read", (payload) => {
      setLastRead({ ...payload, receivedAt: Date.now() });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [
    token,
    user,
    refreshToken,
    updateAccessToken,
    logout,
    refreshUnreadMessages,
  ]);

  const clearNotifBadge = () => setUnreadNotifs(0);

  return (
    <SocketContext.Provider
      value={{
        connected,
        unreadNotifs,
        unreadMessages,
        lastNotification,
        lastMessage,
        lastRead,
        clearNotifBadge,
        clearMessageBadge: refreshUnreadMessages,
        refreshUnreadMessages,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
