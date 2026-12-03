import api from "./client";

export const eventsAPI = {
  list: (params = {}) => api.get("/events", { params }).then((r) => r.data.events),
  get: (id) => api.get(`/events/${id}`).then((r) => r.data.event),
  create: (payload) => api.post("/events", payload).then((r) => r.data),
  update: (id, payload) => api.put(`/events/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/events/${id}`).then((r) => r.data),
  buyTicket: (id, quantity = 1) => api.post(`/events/${id}/tickets`, { quantity }).then((r) => r.data),
  invite: (id, recipientIds, platform = "app") =>
    api.post(`/events/${id}/invite`, { recipient_ids: recipientIds, platform }).then((r) => r.data),
};
