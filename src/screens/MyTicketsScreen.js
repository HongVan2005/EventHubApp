import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { colors, radius } from "../theme/theme";
import { useAuth } from "../context/AuthContext";
import api from "../api/client";

export default function MyTicketsScreen({ navigation }) {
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
        .then((res) => setTickets(res.data.tickets))
        .catch((err) => console.warn("Không tải được vé:", err.message))
        .finally(() => setLoading(false));
    }, [user])
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Vé của tôi</Text>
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
              <Ionicons name="ticket-outline" size={48} color={colors.textLight} />
              <Text style={styles.emptyText}>Bạn chưa mua vé nào.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.ticketCard} onPress={() => navigation.navigate("TicketDetail", { ticket: item })}>
              <Image source={{ uri: item.cover_image_url }} style={styles.ticketImg} />
              <View style={styles.ticketDashLine} />
              <View style={styles.ticketBody}>
                <Text style={styles.ticketTitle} numberOfLines={2}>{item.title}</Text>
                <Text style={styles.ticketOrganizer}>Tổ chức bởi {item.organizer_name}</Text>
                <View style={styles.ticketRow}>
                  <Text style={styles.ticketCode}>Mã vé: {item.ticket_code}</Text>
                  <View style={[styles.statusBadge, item.checked_in_at ? styles.statusIn : styles.statusActive]}>
                    <Text style={styles.statusText}>{item.checked_in_at ? "Đã check-in" : "Còn hiệu lực"}</Text>
                  </View>
                </View>
                <Text style={styles.ticketMeta}>Số lượng: {item.quantity} • Mua lúc {new Date(item.purchase_date).toLocaleString()}</Text>
                <View style={styles.viewQrRow}>
                  <Ionicons name="qr-code-outline" size={14} color={colors.primary} />
                  <Text style={styles.viewQrText}>Xem mã QR</Text>
                </View>
              </View>
            </TouchableOpacity>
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
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", marginTop: 60 },
  emptyText: { color: colors.textLight, marginTop: 12, fontSize: 13 },
  ticketCard: { backgroundColor: colors.bg, borderRadius: radius.lg, marginBottom: 16, overflow: "hidden" },
  ticketImg: { width: "100%", height: 110 },
  ticketDashLine: { borderStyle: "dashed", borderWidth: 1, borderColor: colors.border, marginHorizontal: 16 },
  ticketBody: { padding: 16 },
  ticketTitle: { fontSize: 14, fontWeight: "700", color: colors.text, marginBottom: 4 },
  ticketOrganizer: { fontSize: 11, color: colors.textLight, marginBottom: 10 },
  ticketRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  ticketCode: { fontSize: 12, fontWeight: "700", color: colors.primary },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.full },
  statusActive: { backgroundColor: "#2ED47A22" },
  statusOther: { backgroundColor: colors.border },
  statusIn: { backgroundColor: "#5669FF22" },
  statusText: { fontSize: 10, fontWeight: "700", color: colors.text },
  ticketMeta: { fontSize: 11, color: colors.textLight },
  viewQrRow: { flexDirection: "row", alignItems: "center", marginTop: 10 },
  viewQrText: { fontSize: 11, fontWeight: "700", color: colors.primary, marginLeft: 4 },
});
