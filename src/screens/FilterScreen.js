import React, { useState, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView, PanResponder, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import CategoryIconSelector from "../components/CategoryIconSelector";
import { PrimaryButton, OutlineButton } from "../components/Button";
import { colors, radius } from "../theme/theme";
import { eventsAPI } from "../api/events";
import { normalizeEvents } from "../utils/format";

const timeOptions = ["Today", "Tomorrow", "This week"];
const TRACK_WIDTH = Dimensions.get("window").width - 48 - 40; // trừ padding 24*2 và thumb
const PRICE_MIN = 0;
const PRICE_MAX = 200;

// Thanh kéo giá thật, dùng PanResponder (không cần thư viện ngoài)
function PriceRangeSlider({ minPrice, maxPrice, onChange }) {
  const initMinPos = ((minPrice - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * TRACK_WIDTH;
  const initMaxPos = ((maxPrice - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * TRACK_WIDTH;
  const [minPos, setMinPos] = useState(initMinPos);
  const [maxPos, setMaxPos] = useState(initMaxPos);

  const posToPrice = (pos) => Math.round(PRICE_MIN + (pos / TRACK_WIDTH) * (PRICE_MAX - PRICE_MIN));

  const createResponder = (isMin) =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (evt, gestureState) => {
        const touchX = Math.max(0, Math.min(gestureState.moveX - 24, TRACK_WIDTH));
        if (isMin) {
          setMinPos(Math.max(0, Math.min(touchX, maxPos - 20)));
        } else {
          setMaxPos(Math.min(TRACK_WIDTH, Math.max(touchX, minPos + 20)));
        }
      },
      onPanResponderRelease: () => {
        onChange(posToPrice(minPos), posToPrice(maxPos));
      },
    });

  const minResponder = useRef(createResponder(true)).current;
  const maxResponder = useRef(createResponder(false)).current;

  return (
    <View style={styles.sliderTrack}>
      <View style={[styles.sliderFill, { left: minPos, width: Math.max(maxPos - minPos, 0) }]} />
      <View {...minResponder.panHandlers} style={[styles.sliderThumb, { left: minPos - 10 }]} />
      <View {...maxResponder.panHandlers} style={[styles.sliderThumb, { left: maxPos - 10 }]} />
    </View>
  );
}

export default function FilterScreen({ navigation }) {
  const [selectedCats, setSelectedCats] = useState(["sports", "art"]);
  const [time, setTime] = useState("Tomorrow");
  const [minPrice, setMinPrice] = useState(20);
  const [maxPrice, setMaxPrice] = useState(120);
  const [applying, setApplying] = useState(false);

  const toggleCat = (id) => {
    setSelectedCats((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  const handleReset = () => {
    setSelectedCats([]);
    setTime("Tomorrow");
    setMinPrice(20);
    setMaxPrice(120);
  };

  const handleApply = async () => {
    setApplying(true);
    try {
      const dateMap = { Today: "today", Tomorrow: "tomorrow", "This week": "week" };
      const params = { min_price: minPrice, max_price: maxPrice, date: dateMap[time] };

      let results = [];
      if (selectedCats.length === 0) {
        results = await eventsAPI.list(params);
      } else {
        const lists = await Promise.all(
          selectedCats.map((cat) => eventsAPI.list({ ...params, category: cat }))
        );
        const seen = new Set();
        lists.flat().forEach((e) => {
          if (!seen.has(e.id)) {
            seen.add(e.id);
            results.push(e);
          }
        });
      }

      navigation.navigate("SeeAllEvents", { filteredEvents: normalizeEvents(results) });
    } catch (err) {
      navigation.navigate("SeeAllEvents");
    } finally {
      setApplying(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.handle} />
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Filter</Text>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        <CategoryIconSelector selectedIds={selectedCats} onToggle={toggleCat} />

        <Text style={styles.label}>Time & Date</Text>
        <View style={styles.rowWrap}>
          {timeOptions.map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setTime(t)}
              style={[styles.timeChip, time === t && styles.timeChipActive]}
            >
              <Text style={[styles.timeChipText, time === t && { color: colors.white }]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity style={styles.calendarRow}>
          <Ionicons name="calendar-outline" size={16} color={colors.primary} />
          <Text style={styles.calendarText}>Choose from calender</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textLight} />
        </TouchableOpacity>

        <Text style={styles.label}>Location</Text>
        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={16} color={colors.primary} />
          <Text style={styles.locationText}>New York, USA</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textLight} />
        </View>

        <View style={styles.priceHeaderRow}>
          <Text style={styles.label}>Select price range</Text>
          <Text style={styles.priceValue}>${minPrice}-${maxPrice}</Text>
        </View>
        <PriceRangeSlider
          minPrice={minPrice}
          maxPrice={maxPrice}
          onChange={(mn, mx) => {
            setMinPrice(mn);
            setMaxPrice(mx);
          }}
        />
      </ScrollView>

      <View style={styles.footerRow}>
        <OutlineButton title="RESET" onPress={handleReset} style={{ flex: 1, marginRight: 10 }} />
        {applying ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <PrimaryButton title="APPLY" onPress={handleApply} style={{ flex: 1 }} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white, padding: 24, paddingTop: 12 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: "center", marginBottom: 16 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  headerTitle: { fontSize: 18, fontWeight: "700", color: colors.text },
  label: { fontSize: 13, fontWeight: "700", color: colors.text, marginTop: 20, marginBottom: 12 },
  rowWrap: { flexDirection: "row", flexWrap: "wrap" },
  timeChip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, marginRight: 8, marginBottom: 8 },
  timeChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  timeChipText: { fontSize: 12, color: colors.text, fontWeight: "600" },
  calendarRow: { flexDirection: "row", alignItems: "center", marginTop: 6 },
  calendarText: { flex: 1, marginLeft: 8, fontSize: 12, color: colors.text, fontWeight: "600" },
  locationRow: { flexDirection: "row", alignItems: "center", backgroundColor: colors.bg, borderRadius: radius.md, padding: 14 },
  locationText: { flex: 1, marginLeft: 8, fontSize: 13, color: colors.text, fontWeight: "600" },
  priceHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  priceValue: { color: colors.primary, fontWeight: "700", marginTop: 20, fontSize: 13 },
  sliderTrack: { height: 4, backgroundColor: colors.border, borderRadius: 2, marginTop: 24, marginBottom: 20, position: "relative" },
  sliderFill: { position: "absolute", height: 4, backgroundColor: colors.primary, borderRadius: 2 },
  sliderThumb: {
    position: "absolute",
    top: -10,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.primary,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  footerRow: { flexDirection: "row", paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border, marginBottom: 10 },
});
