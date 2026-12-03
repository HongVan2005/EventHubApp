import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { colors, radius } from "../theme/theme";
import { adminAPI } from "../api/admin";

const MENU = [
  { key: "AdminEvents", icon: "calendar-outline", label: "Quản lý sự kiện", desc: "Tạo, sửa, xoá mọi sự kiện" },
  { key: "AdminUsers", icon: "people-outline", label: "Quản lý người dùng", desc: "Cấp quyền admin, xoá tài khoản" },
  { key: "AdminContacts", icon: "mail-outline", label: "Liên hệ", desc: "Xem & xử lý liên hệ từ Contact Us" },
  { key: "AdminNotify", icon: "megaphone-outline", label: "Gửi thông báo", desc: "Push notification hàng loạt" },
];

export default function AdminDashboardScreen({ navigation }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await adminAPI.stats();
      setStats(data);
    } catch (err) {
      console.warn("Lỗi tải admin stats:", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Admin Panel</Text>
        <View style={{ width: 22 }} />
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView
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
        >
          <View style={styles.statsGrid}>
            <StatCard icon="people" label="Users" value={stats?.total_users} color="#5669FF" />
            <StatCard icon="calendar" label="Events" value={stats?.total_events} color="#FF565F" />
            <StatCard icon="ticket" label="Vé đã bán" value={stats?.tickets_sold} color="#29D697" />
            <StatCard icon="cash" label="Doanh thu" value={`$${Number(stats?.gross_revenue || 0).toFixed(0)}`} color="#F59E0B" />
          </View>

          <View style={styles.pendingCard}>
            <Text style={styles.pendingTitle}>Cần xử lý</Text>
            <View style={styles.pendingRow}>
              <Ionicons name="mail-unread-outline" size={16} color={colors.danger} />
              <Text style={styles.pendingText}>{stats?.new_contacts ?? 0} liên hệ chưa xử lý</Text>
            </View>
            <View style={styles.pendingRow}>
              <Ionicons name="hourglass-outline" size={16} color={colors.primary} />
              <Text style={styles.pendingText}>{stats?.pending_invites ?? 0} lời mời đang chờ</Text>
            </View>
            <View style={styles.pendingRow}>
              <Ionicons name="business-outline" size={16} color={colors.textLight} />
              <Text style={styles.pendingText}>{stats?.total_organizers ?? 0} nhà tổ chức</Text>
            </View>
          </View>

          <Text style={styles.sectionLabel}>Quản lý</Text>
          {MENU.map((item) => (
            <TouchableOpacity key={item.key} style={styles.menuRow} onPress={() => navigation.navigate(item.key)}>
              <View style={styles.menuIconWrap}>
                <Ionicons name={item.icon} size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <Text style={styles.menuDesc}>{item.desc}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

function StatCard({ icon, label, value, color }) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIconWrap, { backgroundColor: color + "22" }]}>
        <Ionicons name={icon} size={16} color={color} />
      </View>
      <Text style={styles.statValue}>{value ?? "—"}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 55, paddingBottom: 16 },
  headerTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  statCard: { width: "48%", backgroundColor: colors.bg, borderRadius: radius.md, padding: 14, marginBottom: 12 },
  statIconWrap: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  statValue: { fontSize: 18, fontWeight: "700", color: colors.text },
  statLabel: { fontSize: 11, color: colors.textLight, marginTop: 2 },
  pendingCard: { backgroundColor: colors.bg, borderRadius: radius.md, padding: 16, marginTop: 4, marginBottom: 24 },
  pendingTitle: { fontSize: 13, fontWeight: "700", color: colors.text, marginBottom: 10 },
  pendingRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  pendingText: { fontSize: 12, color: colors.text, marginLeft: 8 },
  sectionLabel: { fontSize: 13, fontWeight: "700", color: colors.text, marginBottom: 12 },
  menuRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  menuIconWrap: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#5669FF15", alignItems: "center", justifyContent: "center", marginRight: 12 },
  menuLabel: { fontSize: 13, fontWeight: "700", color: colors.text },
  menuDesc: { fontSize: 11, color: colors.textLight, marginTop: 2 },
});
