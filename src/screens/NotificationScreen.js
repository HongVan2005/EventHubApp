import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image, ActivityIndicator, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "../theme/theme";
import { notificationsAPI } from "../api/users";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";

export default function NotificationScreen({ navigation }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [responding, setResponding] = useState(null);
  const { user } = useAuth();
  const { lastNotification, clearNotifBadge } = useSocket();

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const data = await notificationsAPI.list();
      setNotifications(data);
    } catch (err) {
      console.warn("Không tải được thông báo:", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  // Có notification mới đến qua socket -> tự tải lại danh sách, không cần thoát vào lại
  useEffect(() => {
    if (lastNotification) load();
  }, [lastNotification]);

  useEffect(() => {
    clearNotifBadge();
  }, []);

  const handleRespond = async (id, action) => {
    setResponding(id);
    try {
      await notificationsAPI.respond(id, action);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, status: action === "accept" ? "ACCEPTED" : "REJECTED" } : n))
      );
    } catch (err) {
      console.warn("Respond error:", err.message);
    } finally {
      setResponding(null);
    }
  };

  const hasData = notifications.length > 0;

  if (!user) {
    return (
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Notification</Text>
          <View style={{ width: 22 }} />
        </View>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyDesc}>Vui lòng đăng nhập để xem thông báo.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notification</Text>
        <Ionicons name="ellipsis-vertical" size={20} color={colors.text} />
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : !hasData ? (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="happy-outline" size={40} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>No Notifications!</Text>
          <Text style={styles.emptyDesc}>Lorem ipsum dolor sit amet, consectetur adipiscing elit sed do eiusmod tempor</Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 20 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load();
              }}
              colors={[colors.primary]}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.row}>
              <Image source={{ uri: item.actor_avatar || "https://i.pravatar.cc/100" }} style={styles.avatar} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.name}>
                  {item.actor_name} <Text style={styles.action}>{item.content}</Text>
                </Text>
                <Text style={styles.time}>{new Date(item.created_at).toLocaleString()}</Text>
                {item.type === "invite" && item.status === "PENDING" && (
                  <View style={styles.btnRow}>
                    <TouchableOpacity
                      style={styles.rejectBtn}
                      disabled={responding === item.id}
                      onPress={() => handleRespond(item.id, "reject")}
                    >
                      <Text style={styles.rejectText}>Reject</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.acceptBtn}
                      disabled={responding === item.id}
                      onPress={() => handleRespond(item.id, "accept")}
                    >
                      {responding === item.id ? (
                        <ActivityIndicator size="small" color={colors.white} />
                      ) : (
                        <Text style={styles.acceptText}>Accept</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}
                {item.type === "invite" && item.status !== "PENDING" && (
                  <Text style={styles.statusText}>
                    {item.status === "ACCEPTED" ? "✓ Đã chấp nhận" : "✕ Đã từ chối"}
                  </Text>
                )}
              </View>
            </View>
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
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 },
  emptyIconWrap: { width: 90, height: 90, borderRadius: 45, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: colors.text, marginBottom: 6 },
  emptyDesc: { fontSize: 12, color: colors.textLight, textAlign: "center", lineHeight: 18 },
  row: { flexDirection: "row", marginBottom: 20 },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  name: { fontSize: 13, fontWeight: "700", color: colors.text, lineHeight: 18 },
  action: { fontWeight: "400", color: colors.textLight },
  time: { fontSize: 11, color: colors.textLight, marginTop: 4 },
  btnRow: { flexDirection: "row", marginTop: 10 },
  rejectBtn: { borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, paddingVertical: 7, borderRadius: radius.sm, marginRight: 8 },
  rejectText: { fontSize: 11, fontWeight: "700", color: colors.text },
  acceptBtn: { backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 7, borderRadius: radius.sm, minWidth: 60, alignItems: "center" },
  acceptText: { fontSize: 11, fontWeight: "700", color: colors.white },
  statusText: { fontSize: 11, color: colors.textLight, marginTop: 8, fontStyle: "italic" },
});
