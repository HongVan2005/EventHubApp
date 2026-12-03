import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, TextInput, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { eventsAPI } from "../api/events";
import { EventCardRow } from "../components/EventCard";
import { colors, radius } from "../theme/theme";
import { normalizeEvents } from "../utils/format";

export default function SearchScreen({ navigation }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      if (query.trim().length === 0) {
        setResults([]);
        setSearched(false);
        return;
      }
      setLoading(true);
      setSearched(true);
      eventsAPI
        .list({ search: query.trim() })
        .then((data) => setResults(normalizeEvents(data)))
        .catch((err) => console.warn("Search error:", err.message))
        .finally(() => setLoading(false));
    }, 400);
    return () => clearTimeout(t);
  }, [query]);

  const showEmpty = searched && !loading && results.length === 0;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Search</Text>
        <View style={{ width: 22 }} />
      </View>

      <View style={styles.searchRow}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color={colors.textLight} />
          <TextInput
            style={styles.input}
            placeholder="Search..."
            placeholderTextColor={colors.textLight}
            value={query}
            onChangeText={setQuery}
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery("")}>
              <Ionicons name="close-circle" size={16} color={colors.textLight} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity style={styles.filterBtn} onPress={() => navigation.navigate("Filter")}>
          <Ionicons name="options-outline" size={16} color={colors.white} />
          <Text style={styles.filterText}>Filters</Text>
        </TouchableOpacity>
      </View>

      {loading && <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />}

      {showEmpty ? (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="calendar-outline" size={40} color={colors.primary} />
            <View style={styles.emptyClock}>
              <Ionicons name="time-outline" size={16} color={colors.white} />
            </View>
          </View>
          <Text style={styles.emptyTitle}>No Upcoming Event</Text>
          <Text style={styles.emptyDesc}>Không tìm thấy sự kiện phù hợp với "{query}"</Text>
          <TouchableOpacity style={styles.exploreBtn} onPress={() => setQuery("")}>
            <Text style={styles.exploreBtnText}>EXPLORE EVENTS</Text>
            <Ionicons name="arrow-forward" size={16} color={colors.white} />
          </TouchableOpacity>
        </View>
      ) : (
        !loading && (
          <FlatList
            data={results}
            keyExtractor={(i) => String(i.id)}
            contentContainerStyle={{ padding: 20 }}
            ListEmptyComponent={
              query.length === 0 ? (
                <Text style={styles.hintText}>Gõ để tìm kiếm sự kiện, địa điểm...</Text>
              ) : null
            }
            renderItem={({ item }) => (
              <EventCardRow event={item} onPress={() => navigation.navigate("EventDetails", { event: item })} />
            )}
          />
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 55, paddingBottom: 16 },
  headerTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  searchRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, marginBottom: 10 },
  searchBar: { flex: 1, flexDirection: "row", alignItems: "center", backgroundColor: colors.bg, borderRadius: radius.md, height: 44, paddingHorizontal: 14, marginRight: 10 },
  input: { flex: 1, marginLeft: 8, fontSize: 13, color: colors.text },
  filterBtn: { flexDirection: "row", alignItems: "center", backgroundColor: colors.primary, borderRadius: radius.md, height: 44, paddingHorizontal: 14 },
  filterText: { color: colors.white, fontSize: 12, fontWeight: "600", marginLeft: 4 },
  hintText: { textAlign: "center", color: colors.textLight, marginTop: 40, fontSize: 13 },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40, marginTop: 40 },
  emptyIconWrap: { width: 90, height: 90, borderRadius: 45, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  emptyClock: { position: "absolute", bottom: 4, right: 4, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: colors.text, marginBottom: 6 },
  emptyDesc: { fontSize: 12, color: colors.textLight, textAlign: "center", marginBottom: 24 },
  exploreBtn: { flexDirection: "row", alignItems: "center", backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: radius.md },
  exploreBtnText: { color: colors.white, fontWeight: "700", fontSize: 12, marginRight: 8 },
});
