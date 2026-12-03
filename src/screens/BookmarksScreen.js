import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { colors } from "../theme/theme";
import { useAuth } from "../context/AuthContext";
import { usersAPI } from "../api/users";
import { EventCardRow } from "../components/EventCard";
import { normalizeEvents } from "../utils/format";

export default function BookmarksScreen({ navigation }) {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!user) {
        setLoading(false);
        return;
      }
      usersAPI
        .bookmarks(user.id)
        .then((data) => setEvents(normalizeEvents(data)))
        .catch((err) => console.warn("Không tải được bookmark:", err.message))
        .finally(() => setLoading(false));
    }, [user])
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Đã lưu</Text>
        <View style={{ width: 22 }} />
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={events}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={{ padding: 20, flexGrow: 1 }}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Ionicons name="bookmark-outline" size={48} color={colors.textLight} />
              <Text style={styles.emptyText}>Bạn chưa lưu sự kiện nào.</Text>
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
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", marginTop: 60 },
  emptyText: { color: colors.textLight, marginTop: 12, fontSize: 13 },
});
