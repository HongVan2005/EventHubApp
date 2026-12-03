import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Image, ActivityIndicator } from "react-native";
import { WebView } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "../theme/theme";
import CategoryChips from "../components/CategoryChips";
import { eventsAPI } from "../api/events";
import { normalizeEvents } from "../utils/format";

const CATEGORY_COLOR = {
  sports: "#FF565F",
  music: "#7B6EF6",
  food: "#29D697",
  art: "#46CDFB",
  others: "#8B7CF6",
};

// Trang HTML nhúng Leaflet + lớp ảnh vệ tinh miễn phí của Esri (không cần API key)
function buildMapHtml(markers, centerLat, centerLng) {
  const markersJs = JSON.stringify(markers);
  return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { height: 100%; margin: 0; padding: 0; background: #EAECEF; }
    .marker-pin {
      width: 32px; height: 32px; border-radius: 16px 16px 16px 0;
      transform: rotate(45deg); display: flex; align-items: center; justify-content: center;
      box-shadow: 0 3px 6px rgba(0,0,0,0.35); border: 2px solid #fff;
    }
    .marker-pin .dot { transform: rotate(-45deg); width: 10px; height: 10px; background: #fff; border-radius: 5px; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var map = L.map('map', { zoomControl: false, attributionControl: false }).setView([${centerLat}, ${centerLng}], 13);

    // Lớp ảnh vệ tinh miễn phí Esri World Imagery
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
    }).addTo(map);

    var markers = ${markersJs};
    markers.forEach(function (m) {
      var icon = L.divIcon({
        className: '',
        html: '<div class="marker-pin" style="background:' + m.color + '"><div class="dot"></div></div>',
        iconSize: [32, 32],
        iconAnchor: [16, 32],
      });
      var mk = L.marker([m.lat, m.lng], { icon: icon }).addTo(map);
      mk.on('click', function () {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'markerPress', id: m.id }));
      });
    });
  </script>
</body>
</html>
`;
}

export default function MapViewScreen({ navigation }) {
  const [cat, setCat] = useState(null);
  const [events, setEvents] = useState([]);
  const [activeEvent, setActiveEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const webviewRef = useRef(null);

  useEffect(() => {
    eventsAPI
      .list()
      .then((data) => {
        const norm = normalizeEvents(data).filter((e) => e.latitude && e.longitude);
        setEvents(norm);
        if (norm.length) setActiveEvent(norm[0]);
      })
      .catch((err) => console.warn("Không tải được events cho map:", err.message))
      .finally(() => setLoading(false));
  }, []);

  const filteredEvents = cat ? events.filter((e) => e.category === cat) : events;

  const markers = useMemo(
    () =>
      filteredEvents.map((e) => ({
        id: e.id,
        lat: e.latitude,
        lng: e.longitude,
        color: CATEGORY_COLOR[e.category] || CATEGORY_COLOR.others,
      })),
    [filteredEvents]
  );

  const centerLat = filteredEvents[0]?.latitude || 40.7128;
  const centerLng = filteredEvents[0]?.longitude || -74.006;

  const html = useMemo(() => buildMapHtml(markers, centerLat, centerLng), [markers, centerLat, centerLng]);

  const onMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === "markerPress") {
        const found = events.find((e) => e.id === data.id);
        if (found) setActiveEvent(found);
      }
    } catch (e) {
      // ignore
    }
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <WebView
          ref={webviewRef}
          key={html.length} // buộc reload khi marker thay đổi
          source={{ html }}
          style={styles.map}
          onMessage={onMessage}
          javaScriptEnabled
          domStorageEnabled
        />
      )}

      {/* Top Search Bar */}
      <View style={styles.topContainer}>
        <View style={styles.searchRow}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={16} color={colors.textLight} />
            <TextInput
              style={styles.input}
              placeholder="Find for food or restaurant..."
              placeholderTextColor={colors.textLight}
            />
          </View>
          <TouchableOpacity style={styles.gpsBtn}>
            <Ionicons name="locate" size={18} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <CategoryChips selected={cat} onSelect={(id) => setCat(cat === id ? null : id)} />
      </View>

      {/* Bottom Event Preview Card */}
      {activeEvent && (
        <View style={styles.bottomCardWrap}>
          <TouchableOpacity
            style={styles.previewCard}
            onPress={() => navigation.navigate("EventDetails", { event: activeEvent })}
            activeOpacity={0.9}
          >
            <Image source={{ uri: activeEvent.image }} style={styles.cardImg} />
            <View style={styles.cardContent}>
              <Text style={styles.cardDate}>{activeEvent.date}</Text>
              <Text style={styles.cardTitle} numberOfLines={2}>
                {activeEvent.title}
              </Text>
              <View style={styles.locationRow}>
                <Ionicons name="location-sharp" size={12} color={colors.textLight} />
                <Text style={styles.cardLoc} numberOfLines={1}>{activeEvent.location}</Text>
              </View>
            </View>
            <Ionicons name="bookmark-outline" size={18} color="#FF565F" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#EAECEF" },
  map: { flex: 1 },
  loadingWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  topContainer: { position: "absolute", top: 0, left: 0, right: 0, paddingTop: 50, paddingHorizontal: 20 },
  searchRow: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.white, alignItems: "center", justifyContent: "center", marginRight: 10 },
  searchBar: { flex: 1, flexDirection: "row", alignItems: "center", backgroundColor: colors.white, height: 42, borderRadius: radius.md, paddingHorizontal: 12, marginRight: 10 },
  input: { flex: 1, marginLeft: 8, fontSize: 13, color: colors.text },
  gpsBtn: { width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  bottomCardWrap: { position: "absolute", bottom: 30, left: 20, right: 20 },
  previewCard: { flexDirection: "row", backgroundColor: colors.white, borderRadius: radius.lg, padding: 12, alignItems: "center" },
  cardImg: { width: 70, height: 70, borderRadius: radius.md, marginRight: 12 },
  cardContent: { flex: 1 },
  cardDate: { fontSize: 11, fontWeight: "600", color: colors.primary, marginBottom: 2 },
  cardTitle: { fontSize: 13, fontWeight: "700", color: colors.text, marginBottom: 4 },
  locationRow: { flexDirection: "row", alignItems: "center" },
  cardLoc: { fontSize: 11, color: colors.textLight, marginLeft: 3 },
});
