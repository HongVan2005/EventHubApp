import axios from "axios";
import { API_BASE_URL } from "../config";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: { "Content-Type": "application/json" },
});

let accessToken = null;
let refreshToken = null;

// Được AuthContext gán khi login/logout/khôi phục phiên
let onRefreshSuccess = null; // (newAccessToken) => void — lưu lại token mới vào AsyncStorage
let onRefreshFailure = null; // () => void — refresh token cũng hết hạn, ép đăng xuất

export function setAuthTokens(newAccessToken, newRefreshToken) {
  accessToken = newAccessToken;
  refreshToken = newRefreshToken;
}

// Giữ tên cũ để tương thích ngược nếu còn chỗ nào gọi setAuthToken(token) đơn lẻ
export function setAuthToken(newAccessToken) {
  accessToken = newAccessToken;
}

export function setTokenHandlers({ onSuccess, onFailure }) {
  onRefreshSuccess = onSuccess;
  onRefreshFailure = onFailure;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// Hàng đợi các request đang chờ refresh xong để tránh gọi /refresh nhiều lần cùng lúc
let isRefreshing = false;
let pendingQueue = [];

function processQueue(error, newToken) {
  pendingQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(newToken);
  });
  pendingQueue = [];
}

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    const status = err.response?.status;
    const code = err.response?.data?.code;

    // Access token hết hạn -> thử refresh 1 lần rồi gọi lại request gốc
    if (status === 401 && code === "TOKEN_EXPIRED" && refreshToken && !original._retry) {
      if (isRefreshing) {
        // Đã có 1 request khác đang refresh -> xếp hàng chờ kết quả thay vì gọi refresh thêm lần nữa
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        })
          .then((newToken) => {
            original._retry = true;
            original.headers.Authorization = `Bearer ${newToken}`;
            return api(original);
          })
          .catch(() => Promise.reject(normalizeError(err)));
      }

      original._retry = true;
      isRefreshing = true;
      try {
        const res = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
        const newAccessToken = res.data.accessToken;
        accessToken = newAccessToken;
        onRefreshSuccess?.(newAccessToken);
        processQueue(null, newAccessToken);
        original.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(original);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        onRefreshFailure?.(); // refresh token cũng hỏng/hết hạn -> ép đăng xuất
        return Promise.reject(normalizeError(err));
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(normalizeError(err));
  }
);

function normalizeError(err) {
  const message =
    err.response?.data?.error ||
    (err.code === "ECONNABORTED"
      ? "Kết nối tới server quá lâu, kiểm tra lại mạng."
      : "Không kết nối được tới server. Kiểm tra IP trong src/config.js và đảm bảo backend đang chạy.");
  return new Error(message);
}

export default api;
