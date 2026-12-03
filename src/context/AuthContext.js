import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { setAuthTokens, setTokenHandlers } from "../api/client";
import api from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessTokenState] = useState(null);
  const [refreshTokenState, setRefreshTokenState] = useState(null);
  const [loading, setLoading] = useState(true);
  const logoutRef = useRef(null);

  useEffect(() => {
    // Khi access token tự refresh thành công ở client.js -> đồng bộ lại state + AsyncStorage
    setTokenHandlers({
      onSuccess: (newAccessToken) => {
        setAccessTokenState(newAccessToken);
        AsyncStorage.setItem("eventhub_access_token", newAccessToken);
      },
      onFailure: () => {
        // Refresh token cũng hết hạn/không hợp lệ -> không còn cách nào khác, đăng xuất
        console.warn("Refresh token hết hạn, tự động đăng xuất.");
        logoutRef.current?.();
      },
    });
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const storedAccess = await AsyncStorage.getItem("eventhub_access_token");
        const storedRefresh = await AsyncStorage.getItem("eventhub_refresh_token");
        const storedUser = await AsyncStorage.getItem("eventhub_user");
        if (storedRefresh && storedUser) {
          setAccessTokenState(storedAccess);
          setRefreshTokenState(storedRefresh);
          setUser(JSON.parse(storedUser));
          setAuthTokens(storedAccess, storedRefresh);
        }
      } catch (e) {
        console.warn("Failed to load stored session", e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = async (newAccessToken, newRefreshToken, newUser) => {
    setAccessTokenState(newAccessToken);
    setRefreshTokenState(newRefreshToken);
    setUser(newUser);
    setAuthTokens(newAccessToken, newRefreshToken);
    await AsyncStorage.setItem("eventhub_access_token", newAccessToken);
    await AsyncStorage.setItem("eventhub_refresh_token", newRefreshToken);
    await AsyncStorage.setItem("eventhub_user", JSON.stringify(newUser));
  };

  const updateUser = async (partialUser) => {
    const merged = { ...user, ...partialUser };
    setUser(merged);
    await AsyncStorage.setItem("eventhub_user", JSON.stringify(merged));
  };

  const logout = async () => {
    // Thu hồi refresh token ở server (best-effort, không chặn nếu lỗi mạng)
    if (refreshTokenState) {
      api.post("/auth/logout", { refreshToken: refreshTokenState }).catch(() => {});
    }
    setAccessTokenState(null);
    setRefreshTokenState(null);
    setUser(null);
    setAuthTokens(null, null);
    await AsyncStorage.multiRemove(["eventhub_access_token", "eventhub_refresh_token", "eventhub_user"]);
  };

  const updateAccessToken = async (newAccessToken) => {
    setAccessTokenState(newAccessToken);
    setAuthTokens(newAccessToken, refreshTokenState);
    await AsyncStorage.setItem("eventhub_access_token", newAccessToken);
  };

  logoutRef.current = logout;

  return (
    <AuthContext.Provider
      value={{
        user,
        token: accessToken,
        accessToken,
        refreshToken: refreshTokenState,
        loading,
        login,
        logout,
        updateUser,
        updateAccessToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
