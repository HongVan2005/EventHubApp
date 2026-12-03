import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { eventsAPI } from "../api/events";
import { EventCardRow } from "../components/EventCard";
import { colors, radius } from "../theme/theme";
import { normalizeEvents } from "../utils/format";

export default function SeeAllEventsScreen({ navigation, route }) {
  const [tab, setTab] = useState("upcoming");
  const [allEvents, setAllEvents] = useState(route?.params?.filteredEvents || []);
  const [loading, setLoading] = useState(!route?.params?.filteredEvents);
  const [isFiltered, setIsFiltered] = useState(!!route?.params?.filteredEvents);

  useEffect(() => {
    if (route?.params?.filteredEvents) {
      // Có kết quả filter mới (kể cả khi màn hình này đã mở sẵn) -> cập nhật ngay
      setAllEvents(normalizeEvents(route.params.filteredEvents));
      setIsFiltered(true);
      setLoading(false);
      return;
    }
    eventsAPI
      .list()
      .then((data) => setAllEvents(normalizeEvents(data)))
      .catch((err) => console.warn("Không tải được events:", err.message))
      .finally(() => setLoading(false));
  }, [route?.params?.filteredEvents]);

  // Mỗi khi quay lại màn này (vd: vừa tạo/sửa/xoá sự kiện xong bấm back) và đang
  // KHÔNG ở chế độ đã lọc -> tự tải lại danh sách mới nhất, không cần kéo refresh tay.
  useFocusEffect(
    useCallback(() => {
      if (route?.params?.filteredEvents || isFiltered) return;
      eventsAPI
        .list()
        .then((data) => setAllEvents(normalizeEvents(data)))
        .catch((err) => console.warn("Không tải được events:", err.message));
    }, [route?.params?.filteredEvents, isFiltered])
  );

  const now = new Date();
  const upcoming = allEvents.filter((e) => !e.start_time || new Date(e.start_time.replace(" ", "T")) >= now);
  const past = allEvents.filter((e) => e.start_time && new Date(e.start_time.replace(" ", "T")) < now);
  const list = isFiltered ? allEvents : tab === "upcoming" ? upcoming : past;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Events</Text>
        <View style={{ flexDirection: "row" }}>
          <TouchableOpacity onPress={() => navigation.navigate("Search")}>
            <Ionicons name="search" size={20} color={colors.text} style={{ marginRight: 16 }} />
          </TouchableOpacity>
          <Ionicons name="ellipsis-vertical" size={20} color={colors.text} />
        </View>
      </View>

      <View style={styles.tabRow}>
        <TouchableOpacity onPress={() => setTab("upcoming")} style={[styles.tab, tab === "upcoming" && styles.tabActive]}>
          <Text style={[styles.tabText, tab === "upcoming" && styles.tabTextActive]}>UPCOMING</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setTab("past")} style={[styles.tab, tab === "past" && styles.tabActive]}>
          <Text style={[styles.tabText, tab === "past" && styles.tabTextActive]}>PAST EVENTS</Text>
        </TouchableOpacity>
      </View>

      {isFiltered && (
        <View style={styles.filterBanner}>
          <Ionicons name="funnel" size={14} color={colors.primary} />
          <Text style={styles.filterBannerText}>Đang lọc: {allEvents.length} kết quả</Text>
          <TouchableOpacity
            onPress={() => {
              setIsFiltered(false);
              setLoading(true);
              eventsAPI
                .list()
                .then((data) => setAllEvents(normalizeEvents(data)))
                .finally(() => setLoading(false));
            }}
          >
            <Text style={styles.filterClearText}>Xoá lọc</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={{ padding: 20, flexGrow: 1 }}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIconWrap}>
                <Ionicons name="calendar-outline" size={40} color={colors.primary} />
                <View style={styles.emptyClock}>
                  <Ionicons name="time-outline" size={16} color={colors.white} />
                </View>
              </View>
              <Text style={styles.emptyTitle}>
                {tab === "upcoming" ? "No Upcoming Event" : "No Past Events"}
              </Text>
              <Text style={styles.emptyDesc}>Lorem ipsum dolor sit amet, consectetur</Text>
              <TouchableOpacity style={styles.exploreBtn} onPress={() => navigation.navigate("Search")}>
                <Text style={styles.exploreBtnText}>EXPLORE EVENTS</Text>
                <Ionicons name="arrow-forward" size={16} color={colors.white} />
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <EventCardRow event={item} onPress={() => navigation.navigate("EventDetails", { event: item })} />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 55, paddingBottom: 16 },
  headerTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  tabRow: { flexDirection: "row", marginHorizontal: 20, backgroundColor: colors.bg, borderRadius: radius.full, padding: 4, marginBottom: 10 },
  tab: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: radius.full },
  tabActive: {
    backgroundColor: colors.white,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  tabText: { fontSize: 11, fontWeight: "700", color: colors.textLight },
  tabTextActive: { color: colors.text },
  filterBanner: { flexDirection: "row", alignItems: "center", marginHorizontal: 20, marginBottom: 10 },
  filterBannerText: { flex: 1, marginLeft: 6, fontSize: 12, color: colors.text, fontWeight: "600" },
  filterClearText: { fontSize: 12, color: colors.primary, fontWeight: "700" },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40, paddingTop: 60 },
  emptyIconWrap: { width: 90, height: 90, borderRadius: 45, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  emptyClock: { position: "absolute", bottom: 4, right: 4, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: colors.text, marginBottom: 6 },
  emptyDesc: { fontSize: 12, color: colors.textLight, textAlign: "center", marginBottom: 24 },
  exploreBtn: { flexDirection: "row", alignItems: "center", backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: radius.md },
  exploreBtnText: { color: colors.white, fontWeight: "700", fontSize: 12, marginRight: 8 },
});
