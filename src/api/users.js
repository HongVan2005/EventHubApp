import api from "./client";

export const usersAPI = {
  me: () => api.get("/users/me").then((r) => r.data.user),
  profile: (id) => api.get(`/users/profile/${id}`).then((r) => r.data.user),
  updateProfile: (id, data) => api.put(`/users/profile/${id}`, data).then((r) => r.data),
  friends: (search = "") => api.get("/users/friends", { params: { search } }).then((r) => r.data.friends),
  bookmarks: (userId) => api.get(`/users/${userId}/bookmarks`).then((r) => r.data.bookmarks),
  addBookmark: (userId, eventId) => api.post(`/users/${userId}/bookmarks`, { event_id: eventId }).then((r) => r.data),
  removeBookmark: (userId, eventId) => api.delete(`/users/${userId}/bookmarks/${eventId}`).then((r) => r.data),
  follow: (userId, organizerId) => api.post(`/users/${userId}/follow`, { organizer_id: organizerId }).then((r) => r.data),
  unfollow: (userId, organizerId) => api.delete(`/users/${userId}/follow/${organizerId}`).then((r) => r.data),
};

export const organizersAPI = {
  get: (id) => api.get(`/organizers/${id}`).then((r) => r.data),
  me: () => api.get("/organizers/me").then((r) => r.data.organizer),
  become: () => api.post("/organizers/become").then((r) => r.data),
};

export const notificationsAPI = {
  list: () => api.get("/notifications").then((r) => r.data.notifications),
  respond: (id, action) => api.put(`/notifications/${id}/respond`, { action }).then((r) => r.data),
  markRead: (id) => api.put(`/notifications/${id}/read`).then((r) => r.data),
};
