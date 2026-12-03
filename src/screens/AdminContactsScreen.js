import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { colors, radius } from "../theme/theme";
import { adminAPI } from "../api/admin";

export default function AdminContactsScreen({ navigation }) {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await adminAPI.contacts();
      setContacts(data);
    } catch (err) {
      Alert.alert("Lỗi", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleResolve = async (id) => {
    try {
      await adminAPI.resolveContact(id);
      setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, status: "RESOLVED" } : c)));
    } catch (err) {
      Alert.alert("Lỗi", err.message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Liên hệ ({contacts.length})</Text>
        <View style={{ width: 22 }} />
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={contacts}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 20 }}
          ListEmptyComponent={<Text style={styles.emptyText}>Chưa có liên hệ nào.</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.sender}>{item.name || item.email || "Ẩn danh"}</Text>
                <View style={[styles.badge, item.status === "NEW" ? styles.badgeNew : styles.badgeResolved]}>
                  <Text style={styles.badgeText}>{item.status === "NEW" ? "MỚI" : "ĐÃ XỬ LÝ"}</Text>
                </View>
              </View>
              {item.subject ? <Text style={styles.subject}>{item.subject}</Text> : null}
              <Text style={styles.content}>{item.content}</Text>
              <Text style={styles.time}>{new Date(item.created_at).toLocaleString()}</Text>
              {item.status === "NEW" && (
                <TouchableOpacity style={styles.resolveBtn} onPress={() => handleResolve(item.id)}>
                  <Ionicons name="checkmark" size={14} color={colors.primary} />
                  <Text style={styles.resolveText}>Đánh dấu đã xử lý</Text>
                </TouchableOpacity>
              )}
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
  emptyText: { textAlign: "center", color: colors.textLight, marginTop: 30 },
  card: { backgroundColor: colors.bg, borderRadius: radius.md, padding: 14, marginBottom: 14 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  sender: { fontSize: 13, fontWeight: "700", color: colors.text },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full },
  badgeNew: { backgroundColor: "#FF565F22" },
  badgeResolved: { backgroundColor: "#29D69722" },
  badgeText: { fontSize: 9, fontWeight: "700", color: colors.text },
  subject: { fontSize: 12, fontWeight: "600", color: colors.text, marginBottom: 4 },
  content: { fontSize: 12, color: colors.textLight, lineHeight: 18, marginBottom: 8 },
  time: { fontSize: 10, color: colors.textLight, marginBottom: 8 },
  resolveBtn: { flexDirection: "row", alignItems: "center" },
  resolveText: { fontSize: 12, fontWeight: "700", color: colors.primary, marginLeft: 4 },
});
