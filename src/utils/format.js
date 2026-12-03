// Chuẩn hoá 1 event từ backend (cover_image_url, location_name, start_time...)
// sang format UI đang dùng (image, location, date...) để không phải sửa lại
// toàn bộ component hiển thị.
export function normalizeEvent(e) {
  if (!e) return e;
  const start = e.start_time ? new Date(e.start_time.replace(" ", "T")) : null;
  const dateLabel = start
    ? start.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) +
      " - " +
      start.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    : e.date;

  return {
    ...e,
    image: e.cover_image_url || e.image,
    location: e.location_name || e.location,
    date: dateLabel,
    price: e.price !== undefined ? `$${Number(e.price).toFixed(0)}` : e.price,
    organizer: e.organizer_name || e.organizer,
    going: e.going !== undefined ? e.going : e.going,
  };
}

export function normalizeEvents(list) {
  return (list || []).map(normalizeEvent);
}

export function formatDateTime(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr.replace(" ", "T"));
  return d.toLocaleDateString("en-US", { day: "2-digit", month: "long", year: "numeric" });
}

export function formatTimeRange(startStr, endStr) {
  if (!startStr) return "";
  const s = new Date(startStr.replace(" ", "T"));
  const weekday = s.toLocaleDateString("en-US", { weekday: "long" });
  const startTime = s.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (!endStr) return `${weekday}, ${startTime}`;
  const e = new Date(endStr.replace(" ", "T"));
  const endTime = e.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${weekday}, ${startTime} - ${endTime}`;
}
