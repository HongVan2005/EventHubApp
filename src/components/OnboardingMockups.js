import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { gradients } from "../theme/theme";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
// Lịch tháng 3/2021 rút gọn: null = ô trống, số = ngày, dấu chấm màu đánh dấu có sự kiện
const CAL_ROWS = [
  [null, 1, 2, 3, 4, 5, 6],
  [7, 8, 9, { d: 10, c: "#FF9152" }, 11, 12, 13],
  [14, { d: 15, c: "#7B6EF6", active: true }, 16, 17, 18, 19, 20],
  [21, 22, { d: 23, c: "#2ED47A" }, 24, 25, 26, 27],
  [28, 29, 30, 31, null, null, null],
];

function Phone({ children }) {
  return (
    <View style={styles.phoneFrame}>
      <View style={styles.notch} />
      <View style={styles.phoneScreen}>{children}</View>
    </View>
  );
}

// Slide 1 — mini Home screen (search, category chips, event cards)
export function HomeMockup() {
  return (
    <Phone>
      <LinearGradient colors={gradients.primary} style={mock.homeHeader}>
        <View style={mock.homeHeaderTop}>
          <Ionicons name="menu" size={14} color="#fff" />
          <View style={{ alignItems: "center" }}>
            <Text style={mock.tinyWhiteFaded}>Current Location</Text>
            <Text style={mock.tinyWhiteBold}>New York, USA</Text>
          </View>
          <Ionicons name="notifications-outline" size={14} color="#fff" />
        </View>
        <View style={mock.searchPill}>
          <Ionicons name="search" size={9} color="#B9B4F5" />
          <Text style={mock.searchPillText}>Search...</Text>
          <View style={mock.filterDot} />
        </View>
        <View style={mock.chipRow}>
          <View style={[mock.chip, { backgroundColor: "#FF7A7A" }]}>
            <Ionicons name="football-outline" size={8} color="#fff" />
            <Text style={mock.chipText}>Sports</Text>
          </View>
          <View style={[mock.chip, { backgroundColor: "#7B6EF6" }]}>
            <Ionicons name="musical-notes-outline" size={8} color="#fff" />
            <Text style={mock.chipText}>Music</Text>
          </View>
          <View style={[mock.chip, { backgroundColor: "#2ED47A" }]}>
            <Ionicons name="close" size={8} color="#fff" />
            <Text style={mock.chipText}>Food</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={mock.homeBody}>
        <View style={mock.rowBetween}>
          <Text style={mock.sectionLabel}>Upcoming Events</Text>
          <Text style={mock.seeAllLabel}>See All</Text>
        </View>
        <View style={mock.cardRow}>
          <LinearGradient colors={["#FFB199", "#FF6F91"]} style={mock.eventCard}>
            <Text style={mock.eventCardTitle}>International{"\n"}Jazz Day</Text>
          </LinearGradient>
          <LinearGradient colors={["#8EC5FC", "#E0C3FC"]} style={mock.eventCard}>
            <Text style={mock.eventCardTitle}>Internatio...</Text>
          </LinearGradient>
        </View>
        <View style={[mock.rowBetween, { marginTop: 10 }]}>
          <Text style={mock.sectionLabel}>Nearby You</Text>
          <Text style={mock.seeAllLabel}>See All</Text>
        </View>
        <View style={mock.nearbyRow}>
          <LinearGradient colors={["#FF9A8B", "#FF6A88"]} style={mock.nearbyThumb} />
          <View style={{ flex: 1, marginLeft: 6 }}>
            <View style={mock.lineShort} />
            <View style={mock.lineTiny} />
          </View>
        </View>
      </View>
    </Phone>
  );
}

// Slide 2 — mini Calendar screen (month grid + dots + event bars)
export function CalendarMockup() {
  return (
    <Phone>
      <View style={mock.calHeader}>
        <Ionicons name="chevron-back" size={12} color="#1E1E2D" />
        <Text style={mock.calHeaderTitle}>Calendar</Text>
        <Ionicons name="ellipsis-vertical" size={11} color="#1E1E2D" />
      </View>
      <View style={mock.calMonthRow}>
        <Ionicons name="chevron-back" size={10} color="#9E9EA7" />
        <Text style={mock.calMonthText}>March 2021</Text>
        <Ionicons name="chevron-forward" size={10} color="#9E9EA7" />
      </View>

      <View style={mock.calGrid}>
        <View style={mock.calWeekRow}>
          {WEEKDAYS.map((w, i) => (
            <Text key={i} style={mock.calWeekday}>{w}</Text>
          ))}
        </View>
        {CAL_ROWS.map((row, ri) => (
          <View key={ri} style={mock.calWeekRow}>
            {row.map((cell, ci) => {
              if (cell === null) return <View key={ci} style={mock.calCell} />;
              const isObj = typeof cell === "object";
              const day = isObj ? cell.d : cell;
              return (
                <View
                  key={ci}
                  style={[
                    mock.calCell,
                    isObj && cell.active && { backgroundColor: "#7B6EF6", borderRadius: 8 },
                  ]}
                >
                  <Text style={[mock.calDay, isObj && cell.active && { color: "#fff" }]}>{day}</Text>
                  {isObj && !cell.active && <View style={[mock.calDot, { backgroundColor: cell.c }]} />}
                </View>
              );
            })}
          </View>
        ))}
      </View>

      <View style={mock.calAgenda}>
        <Text style={mock.calAgendaDate}>MON, 15TH MARCH, 2021</Text>
        <LinearGradient colors={["#FF9152", "#FF6A88"]} style={mock.calEventBar}>
          <Text style={mock.calEventText}>Gala Music Festival</Text>
        </LinearGradient>
        <LinearGradient colors={["#8B7CF6", "#B39DFB"]} style={mock.calEventBar}>
          <Text style={mock.calEventText}>Women's Leadership</Text>
        </LinearGradient>
      </View>
    </Phone>
  );
}

// Slide 3 — mini Map screen (search, chips, markers grid)
export function MapMockup() {
  return (
    <Phone>
      <View style={mock.mapSearchRow}>
        <Ionicons name="chevron-back" size={11} color="#1E1E2D" />
        <View style={mock.mapSearchPill}>
          <Ionicons name="search" size={8} color="#9E9EA7" />
          <Text style={mock.mapSearchText}>Search event, location etc</Text>
        </View>
        <View style={mock.mapGpsBtn}>
          <Ionicons name="locate" size={9} color="#7B6EF6" />
        </View>
      </View>
      <View style={mock.chipRowLight}>
        <View style={[mock.chip, { backgroundColor: "#FF7A7A" }]}>
          <Text style={mock.chipText}>Sports</Text>
        </View>
        <View style={[mock.chip, { backgroundColor: "#7B6EF6" }]}>
          <Text style={mock.chipText}>Music</Text>
        </View>
        <View style={[mock.chip, { backgroundColor: "#2ED47A" }]}>
          <Text style={mock.chipText}>Food</Text>
        </View>
      </View>

      <View style={mock.mapArea}>
        <View style={mock.mapGridH} />
        <View style={mock.mapGridV} />
        <View style={[mock.mapPin, { top: 14, left: 20, backgroundColor: "#7B6EF6" }]}>
          <Ionicons name="musical-notes" size={9} color="#fff" />
        </View>
        <View style={[mock.mapPin, { top: 44, left: 74, backgroundColor: "#FF7A7A" }]}>
          <Ionicons name="football" size={9} color="#fff" />
        </View>
        <View style={[mock.mapPin, { top: 6, right: 16, backgroundColor: "#2ED47A" }]}>
          <Ionicons name="close" size={9} color="#fff" />
        </View>
        <View style={mock.mapPinLabel}>
          <Text style={mock.mapPinLabelText}>Music concert</Text>
        </View>
      </View>

      <View style={mock.mapBottomCard}>
        <LinearGradient colors={["#FFC3A0", "#FFAFBD"]} style={mock.mapBottomThumb} />
        <View style={{ flex: 1, marginLeft: 6 }}>
          <View style={mock.lineShort} />
          <View style={mock.lineTiny} />
        </View>
      </View>
    </Phone>
  );
}

const styles = StyleSheet.create({
  phoneFrame: {
    width: 210,
    height: 300,
    backgroundColor: "#fff",
    borderRadius: 22,
    borderWidth: 6,
    borderColor: "#1E1E2D",
    overflow: "hidden",
    alignSelf: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  notch: {
    position: "absolute",
    top: 0,
    left: "50%",
    marginLeft: -20,
    width: 40,
    height: 14,
    backgroundColor: "#1E1E2D",
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    zIndex: 10,
  },
  phoneScreen: { flex: 1 },
});

const mock = StyleSheet.create({
  // Home mockup
  homeHeader: { paddingTop: 18, paddingHorizontal: 12, paddingBottom: 10 },
  homeHeaderTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tinyWhiteFaded: { color: "rgba(255,255,255,0.7)", fontSize: 6 },
  tinyWhiteBold: { color: "#fff", fontSize: 7, fontWeight: "700" },
  searchPill: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,255,255,0.18)", borderRadius: 6, height: 18, paddingHorizontal: 8, marginTop: 8 },
  searchPillText: { color: "rgba(255,255,255,0.7)", fontSize: 7, marginLeft: 4, flex: 1 },
  filterDot: { width: 10, height: 10, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.4)" },
  chipRow: { flexDirection: "row", marginTop: 8 },
  chipRowLight: { flexDirection: "row", paddingHorizontal: 10, marginBottom: 6 },
  chip: { flexDirection: "row", alignItems: "center", borderRadius: 8, paddingHorizontal: 6, paddingVertical: 3, marginRight: 5 },
  chipText: { color: "#fff", fontSize: 6, fontWeight: "700", marginLeft: 2 },
  homeBody: { padding: 12, flex: 1 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionLabel: { fontSize: 8, fontWeight: "700", color: "#1E1E2D" },
  seeAllLabel: { fontSize: 6, color: "#9E9EA7" },
  cardRow: { flexDirection: "row", marginTop: 6 },
  eventCard: { width: 76, height: 56, borderRadius: 8, marginRight: 6, padding: 5, justifyContent: "flex-end" },
  eventCardTitle: { color: "#fff", fontSize: 6, fontWeight: "700" },
  nearbyRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  nearbyThumb: { width: 32, height: 32, borderRadius: 6 },
  lineShort: { width: 70, height: 5, backgroundColor: "#ECECF4", borderRadius: 2, marginBottom: 4 },
  lineTiny: { width: 40, height: 4, backgroundColor: "#F2F2F7", borderRadius: 2 },

  // Calendar mockup
  calHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingTop: 18, paddingBottom: 6 },
  calHeaderTitle: { fontSize: 9, fontWeight: "700", color: "#1E1E2D" },
  calMonthRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginBottom: 6 },
  calMonthText: { fontSize: 8, fontWeight: "700", color: "#1E1E2D", marginHorizontal: 10 },
  calGrid: { paddingHorizontal: 10 },
  calWeekRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3 },
  calWeekday: { width: 15, textAlign: "center", fontSize: 6, color: "#9E9EA7", fontWeight: "700" },
  calCell: { width: 15, height: 15, alignItems: "center", justifyContent: "center" },
  calDay: { fontSize: 6, color: "#1E1E2D" },
  calDot: { position: "absolute", bottom: 1, width: 3, height: 3, borderRadius: 1.5 },
  calAgenda: { paddingHorizontal: 12, marginTop: 8 },
  calAgendaDate: { fontSize: 6, color: "#9E9EA7", fontWeight: "700", marginBottom: 6 },
  calEventBar: { borderRadius: 6, padding: 6, marginBottom: 5 },
  calEventText: { color: "#fff", fontSize: 7, fontWeight: "700" },

  // Map mockup
  mapSearchRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingTop: 16, marginBottom: 6 },
  mapSearchPill: { flex: 1, flexDirection: "row", alignItems: "center", backgroundColor: "#F2F2F7", borderRadius: 6, height: 16, paddingHorizontal: 6, marginHorizontal: 6 },
  mapSearchText: { fontSize: 6, color: "#9E9EA7", marginLeft: 3 },
  mapGpsBtn: { width: 16, height: 16, borderRadius: 5, backgroundColor: "#F2F2F7", alignItems: "center", justifyContent: "center" },
  mapArea: { flex: 1, backgroundColor: "#EAECEF", marginHorizontal: 0, position: "relative", overflow: "hidden" },
  mapGridH: { position: "absolute", top: "40%", left: 0, right: 0, height: 6, backgroundColor: "#fff" },
  mapGridV: { position: "absolute", left: "55%", top: 0, bottom: 0, width: 5, backgroundColor: "#fff" },
  mapPin: { position: "absolute", width: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  mapPinLabel: { position: "absolute", top: 10, left: 42, backgroundColor: "#fff", borderRadius: 4, paddingHorizontal: 4, paddingVertical: 2 },
  mapPinLabelText: { fontSize: 5, color: "#1E1E2D", fontWeight: "700" },
  mapBottomCard: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", margin: 8, borderRadius: 8, padding: 6 },
  mapBottomThumb: { width: 28, height: 28, borderRadius: 6 },
});
