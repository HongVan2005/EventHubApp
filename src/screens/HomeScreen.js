import React, { useState, useEffect, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, ActivityIndicator, RefreshControl } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useFocusEffect } from "@react-navigation/native";
import { events as mockEvents } from "../data/mockData";
import { EventCardLarge } from "../components/EventCard";
import CategoryChips from "../components/CategoryChips";
import { eventsAPI } from "../api/events";
import { useAuth } from "../context/AuthContext";
import { normalizeEvents } from "../utils/format";
import { useSocket } from "../context/SocketContext";
import { useLocation } from "../context/LocationContext";

export default function HomeScreen({ navigation }) {
  const [cat, setCat] = useState("sports");
  const [activeTab, setActiveTab] = useState("Explore");
  const [events, setEvents] = useState(normalizeEvents(mockEvents));
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useAuth();
  const { unreadNotifs, clearNotifBadge } = useSocket();
  const { location } = useLocation();

  const loadEvents = useCallback(async () => {
    try {
      const data = await eventsAPI.list();
      setEvents(normalizeEvents(data));
    } catch (err) {
      // Backend chưa chạy/không kết nối được -> giữ dữ liệu mẫu để UI vẫn dùng được
      console.warn("Không tải được events từ API, dùng dữ liệu mẫu:", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Tự tải lại danh sách mỗi khi quay lại màn Home (vd: sau khi tạo sự kiện mới,
  // hoặc quay lại từ màn khác) — không cần người dùng phải tự kéo xuống refresh.
  useFocusEffect(
    useCallback(() => {
      loadEvents();
    }, [loadEvents])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadEvents();
  };

  const filteredEvents = cat ? events.filter((e) => (e.category || "").toLowerCase() === cat) : events;
  const displayEvents = filteredEvents.length ? filteredEvents : events;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Header Container */}
      <LinearGradient colors={["#4A43EC", "#3D56F0"]} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => navigation.openDrawer()}>
            <Ionicons name="menu-outline" size={26} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity style={{ alignItems: "center" }} onPress={() => navigation.navigate("SelectLocation")}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={styles.locLabel}>Current Location</Text>
              <Ionicons name="caret-down-sharp" size={10} color="rgba(255,255,255,0.7)" style={{ marginLeft: 3 }} />
            </View>
            <Text style={styles.locValue}>{location.city}, {location.country}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => {
              clearNotifBadge();
              navigation.navigate("Notifications");
            }}
          >
            <Ionicons name="notifications" size={20} color="#FFFFFF" />
            {unreadNotifs > 0 && <View style={styles.dot} />}
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchRow}>
          <TouchableOpacity style={styles.searchBar} onPress={() => navigation.navigate("Search")}>
            <Ionicons name="search" size={18} color="rgba(255,255,255,0.6)" />
            <Text style={styles.searchPlaceholder}>Search...</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.filterBtn} onPress={() => navigation.navigate("Filter")}>
            <View style={styles.filterIconWrap}>
              <Ionicons name="options-outline" size={14} color="#FFFFFF" />
            </View>
            <Text style={styles.filterText}>Filters</Text>
          </TouchableOpacity>
        </View>

        {/* Horizontal Category Chips */}
        <View style={{ marginTop: 12, marginBottom: -10 }}>
          <CategoryChips selected={cat} onSelect={setCat} />
        </View>
      </LinearGradient>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 90 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#5669FF"]} />}
      >
        {/* Upcoming Events Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Upcoming Events</Text>
          <TouchableOpacity onPress={() => navigation.navigate("SeeAllEvents")}>
            <View style={styles.seeAllRow}>
              <Text style={styles.seeAll}>See All</Text>
              <Ionicons name="caret-forward-sharp" size={10} color="#747688" style={{ marginLeft: 2 }} />
            </View>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator color="#5669FF" style={{ marginVertical: 20 }} />
        ) : (
          <FlatList
            data={displayEvents}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(i) => String(i.id)}
            contentContainerStyle={{ paddingLeft: 20, paddingRight: 10 }}
            renderItem={({ item }) => (
              <EventCardLarge
                event={item}
                onPress={() => navigation.navigate("EventDetails", { event: item })}
              />
            )}
          />
        )}

        {/* Invite Banner */}
        <View style={{ paddingHorizontal: 20, marginVertical: 14 }}>
          <View style={styles.inviteBanner}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.inviteTitle}>Invite your friends</Text>
              <Text style={styles.inviteDesc}>Get $20 for ticket</Text>
              <TouchableOpacity
                style={styles.inviteBtn}
                onPress={() => navigation.navigate("InviteFriend")}
                activeOpacity={0.85}
              >
                <Text style={styles.inviteBtnText}>INVITE</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.giftIconCircle}>
              <Ionicons name="gift" size={42} color="#00F5D4" />
            </View>
          </View>
        </View>

        {/* Nearby You Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Nearby You</Text>
          <TouchableOpacity onPress={() => navigation.navigate("SeeAllEvents")}>
            <View style={styles.seeAllRow}>
              <Text style={styles.seeAll}>See All</Text>
              <Ionicons name="caret-forward-sharp" size={10} color="#747688" style={{ marginLeft: 2 }} />
            </View>
          </TouchableOpacity>
        </View>

        <FlatList
          data={events.slice().reverse()}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(i) => "nearby-" + String(i.id)}
          contentContainerStyle={{ paddingLeft: 20, paddingRight: 10 }}
          renderItem={({ item }) => (
            <EventCardLarge
              event={item}
              onPress={() => navigation.navigate("EventDetails", { event: item })}
            />
          )}
        />
      </ScrollView>

      {/* Floating Bottom Navigation Bar */}
      <View style={styles.bottomNavContainer}>
        <TouchableOpacity style={styles.navItem} onPress={() => setActiveTab("Explore")}>
          <Ionicons name="compass" size={22} color={activeTab === "Explore" ? "#5669FF" : "#747688"} />
          <Text style={[styles.navLabel, activeTab === "Explore" && styles.activeNavLabel]}>Explore</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate("SeeAllEvents")}>
          <Ionicons name="calendar-outline" size={22} color="#747688" />
          <Text style={styles.navLabel}>Events</Text>
        </TouchableOpacity>

        {/* Floating Center (+) Button */}
        <View style={styles.fabWrapper}>
          <TouchableOpacity style={styles.fabBtn} activeOpacity={0.85} onPress={() => navigation.navigate("Filter")}>
            <Ionicons name="add" size={28} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate("MapView")}>
          <Ionicons name="location-outline" size={22} color="#747688" />
          <Text style={styles.navLabel}>Map</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate("Profile")}>
          <Ionicons name="person-outline" size={22} color="#747688" />
          <Text style={styles.navLabel}>Profile</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FE" },
  header: {
    paddingTop: 48,
    paddingBottom: 14,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  locLabel: { color: "rgba(255,255,255,0.7)", fontSize: 11, fontWeight: "500" },
  locValue: { color: "#FFFFFF", fontWeight: "700", fontSize: 13, marginTop: 1 },
  bellBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  dot: { position: "absolute", top: 8, right: 8, width: 7, height: 7, borderRadius: 4, backgroundColor: "#02E9FE" },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 12,
    height: 44,
    paddingHorizontal: 12,
    marginRight: 10,
  },
  searchPlaceholder: { color: "rgba(255,255,255,0.6)", fontSize: 14, marginLeft: 8 },
  filterBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#5D56F3",
    borderRadius: 22,
    height: 34,
    paddingHorizontal: 12,
  },
  filterIconWrap: { width: 20, height: 20, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center", marginRight: 4 },
  filterText: { color: "#FFFFFF", fontSize: 12, fontWeight: "600" },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginTop: 14,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#120D26" },
  seeAllRow: { flexDirection: "row", alignItems: "center" },
  seeAll: { fontSize: 13, color: "#747688", fontWeight: "500" },

  inviteBanner: {
    flexDirection: "row",
    backgroundColor: "#D7F9F8",
    borderRadius: 18,
    padding: 18,
    alignItems: "center",
    justifyContent: "space-between",
  },
  inviteTitle: { color: "#120D26", fontWeight: "700", fontSize: 17 },
  inviteDesc: { color: "#484D70", fontSize: 13, marginTop: 4, marginBottom: 12 },
  inviteBtn: {
    backgroundColor: "#00F5D4",
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  inviteBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12 },
  giftIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  bottomNavContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 70,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 8,
    paddingHorizontal: 10,
  },
  navItem: { alignItems: "center", justifyContent: "center", flex: 1 },
  navLabel: { fontSize: 11, color: "#747688", marginTop: 2 },
  activeNavLabel: { color: "#5669FF", fontWeight: "700" },
  fabWrapper: {
    top: -24,
    width: 54,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
  },
  fabBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#5669FF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#5669FF",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
});
