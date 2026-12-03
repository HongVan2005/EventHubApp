import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { colors, radius } from "../theme/theme";
import { useAuth } from "../context/AuthContext";
import api from "../api/client";

export default function CalendarScreen({ navigation }) {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!user) {
        setLoading(false);
        return;
      }
      api
        .get(`/tickets/user/${user.id}`)
        .then((res) => {
          const sorted = res.data.tickets
            .slice()
            .sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
          setTickets(sorted);
        })
        .catch((err) => console.warn("Không tải được lịch:", err.message))
        .finally(() => setLoading(false));
    }, [user])
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Lịch của tôi</Text>
        <View style={{ width: 22 }} />
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={(i) => i.ticket_id}
          contentContainerStyle={{ padding: 20, flexGrow: 1 }}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Ionicons name="calendar-outline" size={48} color={colors.textLight} />
              <Text style={styles.emptyText}>Chưa có sự kiện nào trong lịch.{"\n"}Mua vé để thêm vào lịch của bạn.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const d = new Date(item.start_time.replace(" ", "T"));
            return (
              <View style={styles.row}>
                <View style={styles.dateBadge}>
                  <Text style={styles.dateNum}>{d.getDate()}</Text>
                  <Text style={styles.dateMonth}>{d.toLocaleDateString("en-US", { month: "short" }).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.time}>{d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} • {item.location_name}</Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 55, paddingBottom: 16 },
  headerTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", marginTop: 60, paddingHorizontal: 30 },
  emptyText: { color: colors.textLight, marginTop: 12, fontSize: 13, textAlign: "center", lineHeight: 20 },
  row: { flexDirection: "row", alignItems: "center", marginBottom: 20 },
  dateBadge: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" },
  dateNum: { fontSize: 16, fontWeight: "700", color: colors.primary },
  dateMonth: { fontSize: 9, color: colors.textLight, fontWeight: "700" },
  title: { fontSize: 13, fontWeight: "700", color: colors.text, marginBottom: 4 },
  time: { fontSize: 11, color: colors.textLight },
});
