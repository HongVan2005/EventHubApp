import React, { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  TouchableOpacity,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { colors, gradients, radius } from "../theme/theme";
import { HomeMockup, CalendarMockup, MapMockup } from "../components/OnboardingMockups";

const { width } = Dimensions.get("window");

const slides = [
  {
    key: "1",
    title: "Explore Upcoming and\nNearby Events",
    desc: "In publishing and graphic design, Lorem is a placeholder text commonly",
    Mockup: HomeMockup,
  },
  {
    key: "2",
    title: "Web Have Modern Events\nCalendar Feature",
    desc: "In publishing and graphic design, Lorem is a placeholder text commonly",
    Mockup: CalendarMockup,
  },
  {
    key: "3",
    title: "To Look Up More Events or\nActivities Nearby By Map",
    desc: "In publishing and graphic design, Lorem is a placeholder text commonly",
    Mockup: MapMockup,
  },
];

export default function OnboardingScreen({ navigation }) {
  const [index, setIndex] = useState(0);
  const listRef = useRef(null);

  const goNext = () => {
    if (index < slides.length - 1) {
      listRef.current.scrollToIndex({ index: index + 1 });
      setIndex(index + 1);
    } else {
      navigation.replace("SignIn");
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <FlatList
        ref={listRef}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.key}
        onMomentumScrollEnd={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / width);
          setIndex(i);
        }}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <item.Mockup />
          </View>
        )}
      />
      <LinearGradient colors={gradients.primary} style={styles.bottomSheet}>
        <Text style={styles.title}>{slides[index].title}</Text>
        <Text style={styles.desc}>{slides[index].desc}</Text>
        <View style={styles.footerRow}>
          <TouchableOpacity onPress={() => navigation.replace("SignIn")}>
            <Text style={styles.skip}>Skip</Text>
          </TouchableOpacity>
          <View style={styles.dots}>
            {slides.map((_, i) => (
              <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
            ))}
          </View>
          <TouchableOpacity style={styles.nextBtn} onPress={goNext}>
            <Text style={styles.nextText}>Next</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  slide: { alignItems: "center", justifyContent: "center", paddingTop: 40, paddingBottom: 10 },
  bottomSheet: {
    flex: 1,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: 28,
    paddingTop: 36,
    maxHeight: 260,
  },
  title: { color: colors.white, fontSize: 22, fontWeight: "700", lineHeight: 30 },
  desc: { color: "rgba(255,255,255,0.85)", fontSize: 13, marginTop: 12, lineHeight: 20 },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: "auto",
    marginBottom: 10,
  },
  skip: { color: "rgba(255,255,255,0.8)", fontWeight: "600" },
  dots: { flexDirection: "row" },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.4)",
    marginHorizontal: 3,
  },
  dotActive: { width: 18, backgroundColor: colors.white },
  nextBtn: {
    backgroundColor: colors.white,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  nextText: { color: colors.primary, fontWeight: "700" },
});
