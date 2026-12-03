import React from "react";
import { ScrollView, Text, TouchableOpacity, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../theme/theme";

const categoryList = [
  { id: "sports", label: "Sports", icon: "basketball", color: "#FA5672" },
  { id: "music", label: "Music", icon: "musical-notes", color: "#F59E0B" },
  { id: "food", label: "Food", icon: "restaurant", color: "#29D697" },
  { id: "art", label: "Art", icon: "color-palette", color: "#46CDFB" },
];

export default function CategoryChips({ selected, onSelect }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContainer}
    >
      {categoryList.map((c) => {
        const isSelected = selected === c.id;
        return (
          <TouchableOpacity
            key={c.id}
            activeOpacity={0.85}
            onPress={() => onSelect && onSelect(c.id)}
            style={[styles.chip, { backgroundColor: c.color }]}
          >
            <Ionicons name={c.icon} size={15} color="#FFFFFF" />
            <Text style={styles.chipText}>{c.label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: { paddingHorizontal: 20, paddingVertical: 10 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    marginRight: 10,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
  },
  chipText: { fontSize: 13, fontWeight: "600", color: "#FFFFFF", marginLeft: 6 },
});
