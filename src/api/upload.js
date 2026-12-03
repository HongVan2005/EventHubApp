import * as FileSystem from "expo-file-system/legacy";
import { API_BASE_URL } from "../config";

async function doUpload(localUri, accessToken) {
  const filename = localUri.split("/").pop();
  const match = /\.(\w+)$/.exec(filename || "");
  const mimeType = match ? `image/${match[1]}` : "image/jpeg";

  const res = await FileSystem.uploadAsync(`${API_BASE_URL}/upload`, localUri, {
    httpMethod: "POST",
    uploadType: FileSystem.FileSystemUploadType.MULTIPART,
    fieldName: "image",
    mimeType,
    parameters: {},
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  let data = {};
  try {
    data = JSON.parse(res.body);
  } catch {
    data = {};
  }

  return { ok: res.status >= 200 && res.status < 300, status: res.status, data };
}

/**
 * Upload ảnh thật lên backend. Dùng expo-file-system (uploadAsync) thay vì fetch + FormData
 * vì fetch/FormData kiểu cũ ({uri, name, type}) không còn tương thích với runtime fetch mới
 * của Expo từ SDK 54 trở lên, gây lỗi "Unsupported FormDataPart implementation".
 *
 * @param localUri - đường dẫn ảnh trên máy
 * @param accessToken - access token hiện tại
 * @param refreshToken - refresh token, dùng để tự làm mới access token nếu đã hết hạn
 * @param onTokenRefreshed - callback(newAccessToken) để AuthContext lưu lại token mới
 */
export async function uploadImage(localUri, accessToken, refreshToken, onTokenRefreshed) {
  let result = await doUpload(localUri, accessToken);

  if (!result.ok && result.data?.code === "TOKEN_EXPIRED" && refreshToken) {
    const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    const refreshData = await refreshRes.json().catch(() => ({}));
    if (refreshRes.ok && refreshData.accessToken) {
      onTokenRefreshed?.(refreshData.accessToken);
      result = await doUpload(localUri, refreshData.accessToken);
    }
  }

  if (!result.ok) throw new Error(result.data?.error || "Tải ảnh lên thất bại");
  return result.data.url;
}