import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { categories, filterCategoryIcons } from "../data/mockData";
import { colors } from "../theme/theme";

// Multi-select circular icon buttons — dùng cho FilterScreen
export default function CategoryIconSelector({ selectedIds = [], onToggle }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {categories.map((c) => {
        const active = selectedIds.includes(c.id);
        return (
          <TouchableOpacity key={c.id} style={styles.item} onPress={() => onToggle(c.id)} activeOpacity={0.8}>
            <View
              style={[
                styles.circle,
                { borderColor: c.color },
                active && { backgroundColor: c.color },
              ]}
            >
              <Ionicons
                name={filterCategoryIcons[c.id] || c.icon}
                size={22}
                color={active ? colors.white : c.color}
              />
            </View>
            <Text style={[styles.label, active && { color: colors.text, fontWeight: "700" }]}>{c.label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingRight: 8 },
  item: { alignItems: "center", marginRight: 18 },
  circle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  label: { fontSize: 11, color: colors.textLight, marginTop: 6, fontWeight: "500" },
});
