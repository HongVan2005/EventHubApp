import api from "./client";

export const messagesAPI = {
  inbox: () =>
    api.get("/messages").then((r) => r.data.conversations || []),

  conversation: (otherUserId) =>
    api.get(`/messages/${otherUserId}`).then((r) => r.data.messages || []),

  send: (otherUserId, content, replyToId = null) =>
    api.post(`/messages/${otherUserId}`, {
      content,
      replyToId,
    }).then((r) => r.data.messages || []),

  sendImage: (otherUserId, uri, replyToId = null) => {
    const formData = new FormData();

    const filename = uri.split("/").pop() || `image-${Date.now()}.jpg`;
    const extension = filename.split(".").pop()?.toLowerCase() || "jpg";
    const mimeTypes = {
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
      gif: "image/gif",
      heic: "image/heic",
      heif: "image/heif",
    };

    formData.append("image", {
      uri,
      name: filename,
      type: mimeTypes[extension] || "image/jpeg",
    });

    if (replyToId) {
      formData.append("replyToId", String(replyToId));
    }

    return api.post(`/messages/${otherUserId}/image`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }).then((r) => r.data.messages || []);
  },

  markRead: (otherUserId) =>
    api.post(`/messages/${otherUserId}/read`).then((r) => r.data),

  unreadCount: () =>
    api.get("/messages/unread-count").then((r) => r.data.count || 0),

  revoke: (messageId) =>
    api.patch(`/messages/${messageId}/revoke`).then((r) => r.data),

  deleteMessage: (messageId) =>
    api.delete(`/messages/${messageId}`).then((r) => r.data),

  search: (query) =>
    api.get("/messages/search", {
      params: { q: query },
    }).then((r) => r.data.messages || []),
};
