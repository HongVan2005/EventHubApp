import api from "./client";

export const ticketsAPI = {
  myTickets: (userId) => api.get(`/tickets/user/${userId}`).then((r) => r.data.tickets),
  lookup: (ticketCode) => api.get(`/tickets/lookup/${ticketCode}`).then((r) => r.data.ticket),
  checkin: (ticketCode) => api.put(`/tickets/checkin/${ticketCode}`).then((r) => r.data),
};
