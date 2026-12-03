import React from "react";
import { View, Text, Image, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

// Avatar stack mock images
const mockAvatars = [
  "https://i.pravatar.cc/100?img=33",
  "https://i.pravatar.cc/100?img=12",
  "https://i.pravatar.cc/100?img=5",
];

// Large card used in Home "Upcoming Events" & "Nearby You" horizontal list
export function EventCardLarge({ event, onPress }) {
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={styles.largeCardContainer}>
      <View style={styles.imageWrapper}>
        <Image source={{ uri: event.image }} style={styles.largeImage} />

        {/* Date Badge */}
        <View style={styles.dateBadge}>
          <Text style={styles.dateNum}>10</Text>
          <Text style={styles.dateMon}>JUNE</Text>
        </View>

        {/* Bookmark Icon */}
        <TouchableOpacity style={styles.bookmarkBtn} activeOpacity={0.8}>
          <Ionicons name="bookmark" size={15} color="#FA5672" />
        </TouchableOpacity>
      </View>

      {/* Card Content */}
      <View style={styles.cardContent}>
        <Text numberOfLines={1} style={styles.largeTitle}>
          {event.title}
        </Text>

        {/* Going Avatars Stack */}
        <View style={styles.avatarRow}>
          <View style={styles.avatarStack}>
            {mockAvatars.map((url, idx) => (
              <Image
                key={idx}
                source={{ uri: url }}
                style={[styles.avatar, { marginLeft: idx === 0 ? 0 : -8, zIndex: 3 - idx }]}
              />
            ))}
          </View>
          <Text style={styles.goingText}>+20 Going</Text>
        </View>

        {/* Location Row */}
        <View style={styles.locationRow}>
          <Ionicons name="location-sharp" size={14} color="#747688" />
          <Text numberOfLines={1} style={styles.locationText}>
            {event.location || "36 Guild Street London, UK"}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// List row card used in Search / See all events
export function EventCardRow({ event, onPress }) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={styles.rowCard}>
      <Image source={{ uri: event.image }} style={styles.rowImage} />
      <View style={{ flex: 1, marginLeft: 14 }}>
        <Text style={styles.rowDate}>{event.date || "1ST MAY - SAT - 2:00 PM"}</Text>
        <Text numberOfLines={2} style={styles.rowTitle}>{event.title}</Text>
        <View style={styles.rowLocRow}>
          <Ionicons name="location-sharp" size={13} color="#747688" />
          <Text numberOfLines={1} style={styles.rowLoc}>{event.location || "Radius Gallery • Santa Cruz, CA"}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  largeCardContainer: {
    width: 230,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 10,
    marginRight: 16,
    marginBottom: 10,
    shadowColor: "#5669FF",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  imageWrapper: {
    position: "relative",
    width: "100%",
    height: 130,
    borderRadius: 14,
    overflow: "hidden",
  },
  largeImage: { width: "100%", height: "100%" },
  dateBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignItems: "center",
  },
  dateNum: { fontSize: 15, fontWeight: "700", color: "#FA5672", lineHeight: 17 },
  dateMon: { fontSize: 9, fontWeight: "700", color: "#FA5672" },
  bookmarkBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardContent: { paddingHorizontal: 4, paddingTop: 10, paddingBottom: 4 },
  largeTitle: { fontSize: 15, fontWeight: "700", color: "#120D26", marginBottom: 8 },
  avatarRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  avatarStack: { flexDirection: "row", alignItems: "center" },
  avatar: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: "#FFFFFF" },
  goingText: { fontSize: 12, fontWeight: "700", color: "#3F38DD", marginLeft: 8 },
  locationRow: { flexDirection: "row", alignItems: "center" },
  locationText: { fontSize: 12, color: "#747688", marginLeft: 4, flex: 1 },

  rowCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 10,
    marginBottom: 14,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  rowImage: { width: 75, height: 75, borderRadius: 12 },
  rowDate: { fontSize: 11, color: "#5669FF", fontWeight: "700", marginBottom: 4 },
  rowTitle: { fontSize: 14, fontWeight: "700", color: "#120D26", lineHeight: 18 },
  rowLocRow: { flexDirection: "row", alignItems: "center", marginTop: 6 },
  rowLoc: { fontSize: 12, color: "#747688", marginLeft: 4, flex: 1 },
});
