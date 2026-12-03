import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image, ActivityIndicator, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { colors, radius } from "../theme/theme";
import { eventsAPI } from "../api/events";
import { normalizeEvents } from "../utils/format";

export default function AdminEventsScreen({ navigation }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await eventsAPI.list();
      setEvents(normalizeEvents(data));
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

  const handleDelete = (item) => {
    Alert.alert("Xoá sự kiện", `Xoá "${item.title}"? Không thể hoàn tác.`, [
      { text: "Huỷ", style: "cancel" },
      {
        text: "Xoá",
        style: "destructive",
        onPress: async () => {
          try {
            await eventsAPI.remove(item.id);
            setEvents((prev) => prev.filter((e) => e.id !== item.id));
          } catch (err) {
            Alert.alert("Lỗi", err.message);
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Sự kiện ({events.length})</Text>
        <TouchableOpacity onPress={() => navigation.navigate("CreateEditEvent")}>
          <Ionicons name="add-circle" size={26} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={events}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={{ padding: 20 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Image source={{ uri: item.image }} style={styles.img} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
                <Text style={styles.meta}>{item.category} • ${item.price?.toString().replace("$", "")}</Text>
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => navigation.navigate("CreateEditEvent", { event: item, organizerId: item.host_id })}
                  >
                    <Ionicons name="create-outline" size={14} color={colors.primary} />
                    <Text style={styles.actionText}>Sửa</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item)}>
                    <Ionicons name="trash-outline" size={14} color={colors.danger} />
                    <Text style={[styles.actionText, { color: colors.danger }]}>Xoá</Text>
                  </TouchableOpacity>
                </View>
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
  card: { flexDirection: "row", backgroundColor: colors.bg, borderRadius: radius.md, padding: 12, marginBottom: 14 },
  img: { width: 64, height: 64, borderRadius: radius.md },
  title: { fontSize: 13, fontWeight: "700", color: colors.text, marginBottom: 4 },
  meta: { fontSize: 11, color: colors.textLight, marginBottom: 8, textTransform: "capitalize" },
  actionRow: { flexDirection: "row" },
  actionBtn: { flexDirection: "row", alignItems: "center", marginRight: 16 },
  actionText: { fontSize: 12, fontWeight: "600", color: colors.primary, marginLeft: 4 },
});
