import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image, ActivityIndicator, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { colors, radius } from "../theme/theme";
import { PrimaryButton } from "../components/Button";
import { organizersAPI } from "../api/users";
import { eventsAPI } from "../api/events";
import { normalizeEvents } from "../utils/format";
import { useAuth } from "../context/AuthContext";

export default function MyEventsScreen({ navigation }) {
  const { user } = useAuth();
  const [organizer, setOrganizer] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [becoming, setBecoming] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const org = await organizersAPI.me();
      setOrganizer(org);
      if (org) {
        const data = await organizersAPI.get(org.id);
        setEvents(normalizeEvents(data.events));
      }
    } catch (err) {
      console.warn("Lỗi tải My Events:", err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleBecome = async () => {
    setBecoming(true);
    try {
      const res = await organizersAPI.become();
      setOrganizer(res.organizer);
      Alert.alert("Thành công", res.message);
    } catch (err) {
      Alert.alert("Lỗi", err.message);
    } finally {
      setBecoming(false);
    }
  };

  const handleDelete = (eventId) => {
    Alert.alert("Xoá sự kiện", "Bạn chắc chắn muốn xoá sự kiện này?", [
      { text: "Huỷ", style: "cancel" },
      {
        text: "Xoá",
        style: "destructive",
        onPress: async () => {
          try {
            await eventsAPI.remove(eventId);
            setEvents((prev) => prev.filter((e) => e.id !== eventId));
          } catch (err) {
            Alert.alert("Lỗi", err.message);
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={[styles.container, { alignItems: "center", justifyContent: "center" }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Sự kiện của tôi</Text>
          <View style={{ width: 22 }} />
        </View>
        <Text style={{ textAlign: "center", marginTop: 40, color: colors.textLight }}>Vui lòng đăng nhập.</Text>
      </View>
    );
  }

  if (!organizer) {
    return (
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Sự kiện của tôi</Text>
          <View style={{ width: 22 }} />
        </View>
        <View style={styles.becomeWrap}>
          <Ionicons name="megaphone-outline" size={54} color={colors.primary} />
          <Text style={styles.becomeTitle}>Trở thành nhà tổ chức</Text>
          <Text style={styles.becomeDesc}>
            Đăng ký làm nhà tổ chức để tạo và quản lý sự kiện của riêng bạn trên EventHub.
          </Text>
          <PrimaryButton title="ĐĂNG KÝ NGAY" onPress={handleBecome} loading={becoming} style={{ marginTop: 20, width: "100%" }} />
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
        <Text style={styles.headerTitle}>Sự kiện của tôi</Text>
        <View style={{ flexDirection: "row" }}>
          <TouchableOpacity onPress={() => navigation.navigate("ScanTicket")} style={{ marginRight: 14 }}>
            <Ionicons name="qr-code-outline" size={24} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate("CreateEditEvent", { organizerId: organizer.id })}>
            <Ionicons name="add-circle" size={26} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={events}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={{ padding: 20, flexGrow: 1 }}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="calendar-outline" size={48} color={colors.textLight} />
            <Text style={styles.emptyText}>Bạn chưa có sự kiện nào.{"\n"}Nhấn nút + để tạo sự kiện đầu tiên.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.eventCard}>
            <Image source={{ uri: item.image }} style={styles.eventImg} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.eventTitle} numberOfLines={2}>{item.title}</Text>
              <Text style={styles.eventMeta}>{item.date}</Text>
              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => navigation.navigate("CreateEditEvent", { event: item, organizerId: organizer.id })}
                >
                  <Ionicons name="create-outline" size={14} color={colors.primary} />
                  <Text style={styles.actionText}>Sửa</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item.id)}>
                  <Ionicons name="trash-outline" size={14} color={colors.danger} />
                  <Text style={[styles.actionText, { color: colors.danger }]}>Xoá</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 55, paddingBottom: 16 },
  headerTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  becomeWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 },
  becomeTitle: { fontSize: 18, fontWeight: "700", color: colors.text, marginTop: 16, marginBottom: 8 },
  becomeDesc: { fontSize: 13, color: colors.textLight, textAlign: "center", lineHeight: 20 },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", marginTop: 60 },
  emptyText: { color: colors.textLight, marginTop: 12, fontSize: 13, textAlign: "center", lineHeight: 20 },
  eventCard: { flexDirection: "row", backgroundColor: colors.bg, borderRadius: radius.md, padding: 12, marginBottom: 14 },
  eventImg: { width: 70, height: 70, borderRadius: radius.md },
  eventTitle: { fontSize: 13, fontWeight: "700", color: colors.text, marginBottom: 4 },
  eventMeta: { fontSize: 11, color: colors.textLight, marginBottom: 8 },
  actionRow: { flexDirection: "row" },
  actionBtn: { flexDirection: "row", alignItems: "center", marginRight: 16 },
  actionText: { fontSize: 12, fontWeight: "600", color: colors.primary, marginLeft: 4 },
});
