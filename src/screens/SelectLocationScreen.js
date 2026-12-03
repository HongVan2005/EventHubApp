import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, TextInput } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "../theme/theme";
import { useLocation } from "../context/LocationContext";
import { LOCATIONS } from "../data/locations";

export default function SelectLocationScreen({ navigation }) {
  const { location, setLocation } = useLocation();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LOCATIONS;
    return LOCATIONS.filter(
      (l) => l.city.toLowerCase().includes(q) || l.country.toLowerCase().includes(q)
    );
  }, [query]);

  const handleSelect = async (item) => {
    await setLocation(item);
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chọn địa điểm</Text>
        <View style={{ width: 22 }} />
      </View>

      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={colors.textLight} />
        <TextInput
          style={styles.searchInput}
          placeholder="Tìm thành phố hoặc quốc gia..."
          placeholderTextColor={colors.textLight}
          value={query}
          onChangeText={setQuery}
          autoFocus
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery("")}>
            <Ionicons name="close-circle" size={18} color={colors.textLight} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={results}
        keyExtractor={(item) => `${item.city}-${item.country}`}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text style={styles.emptyText}>Không tìm thấy địa điểm phù hợp.</Text>
        }
        renderItem={({ item }) => {
          const isSelected = item.city === location.city && item.country === location.country;
          return (
            <TouchableOpacity style={styles.row} onPress={() => handleSelect(item)}>
              <View style={styles.pinWrap}>
                <Ionicons name="location" size={16} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.city}>{item.city}</Text>
                <Text style={styles.country}>{item.country}</Text>
              </View>
              {isSelected && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    marginHorizontal: 20,
    marginBottom: 12,
    height: 46,
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 14, color: colors.text },
  emptyText: { textAlign: "center", color: colors.textLight, marginTop: 40, fontSize: 13 },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  pinWrap: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#5669FF15", alignItems: "center", justifyContent: "center" },
  city: { fontSize: 14, fontWeight: "700", color: colors.text },
  country: { fontSize: 12, color: colors.textLight, marginTop: 2 },
});
