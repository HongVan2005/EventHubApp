import api from "./client";

export const adminAPI = {
  stats: () => api.get("/admin/stats").then((r) => r.data.stats),
  users: () => api.get("/admin/users").then((r) => r.data.users),
  toggleAdmin: (id) => api.put(`/admin/users/${id}/toggle-admin`).then((r) => r.data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`).then((r) => r.data),
  organizers: () => api.get("/admin/organizers").then((r) => r.data.organizers),
  contacts: () => api.get("/contact").then((r) => r.data.contacts),
  resolveContact: (id) => api.put(`/admin/contacts/${id}/resolve`).then((r) => r.data),
  dispatch: (title, content) => api.post("/notifications/dispatch", { title, content }).then((r) => r.data),
};
