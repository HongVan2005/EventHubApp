import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
} from "react-native";
import { WebView } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { colors, radius } from "../theme/theme";
import CategoryChips from "../components/CategoryChips";
import { eventsAPI } from "../api/events";
import { normalizeEvents } from "../utils/format";
import { useLocation } from "../context/LocationContext";

const CATEGORY_COLOR = {
  sports: "#FF565F",
  music: "#7B6EF6",
  food: "#29D697",
  art: "#46CDFB",
  others: "#8B7CF6",
};

function buildMapHtml(markers, center, userLocation) {
  const markersJs = JSON.stringify(markers);
  const userJs = JSON.stringify(userLocation);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map {
      height: 100%;
      width: 100%;
      margin: 0;
      padding: 0;
      background: #EAECEF;
    }
    .marker-pin {
      width: 32px;
      height: 32px;
      border-radius: 16px 16px 16px 0;
      transform: rotate(-45deg);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 3px 6px rgba(0,0,0,0.3);
      border: 2px solid #fff;
    }
    .marker-pin .dot {
      width: 10px;
      height: 10px;
      background: #fff;
      border-radius: 50%;
    }
    .user-marker {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #4285F4;
      border: 4px solid #fff;
      box-shadow: 0 2px 8px rgba(0,0,0,0.35);
    }
    .leaflet-control-attribution {
      font-size: 9px !important;
    }
  </style>
</head>
<body>
  <div id="map"></div>

  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var map = L.map('map', {
      zoomControl: false,
      attributionControl: true
    }).setView([${center.latitude}, ${center.longitude}], 14);

    // Ban do duong pho OpenStreetMap
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    var markers = ${markersJs};
    var userLocation = ${userJs};
    var userMarker = null;

    function updateUserMarker(location) {
      if (!location) return;

      var icon = L.divIcon({
        className: '',
        html: '<div class="user-marker"></div>',
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      if (userMarker) {
        userMarker.setLatLng([location.latitude, location.longitude]);
      } else {
        userMarker = L.marker(
          [location.latitude, location.longitude],
          { icon: icon, zIndexOffset: 1000 }
        ).addTo(map);
      }
    }

    if (userLocation) {
      updateUserMarker(userLocation);
    }

    markers.forEach(function (m) {
      var icon = L.divIcon({
        className: '',
        html: '<div class="marker-pin" style="background:' +
          m.color + '"><div class="dot"></div></div>',
        iconSize: [32, 32],
        iconAnchor: [16, 28]
      });

      var marker = L.marker([m.lat, m.lng], { icon: icon }).addTo(map);

      marker.on('click', function () {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'markerPress',
          id: m.id
        }));
      });
    });

    window.centerOnUser = function (lat, lng) {
      var location = { latitude: lat, longitude: lng };
      updateUserMarker(location);
      map.setView([lat, lng], 16, { animate: true });
    };

    window.ReactNativeWebView.postMessage(JSON.stringify({
      type: 'mapReady'
    }));
  </script>
</body>
</html>
`;
}

export default function MapViewScreen({ navigation }) {
  const { location } = useLocation();

  const [cat, setCat] = useState(null);
  const [events, setEvents] = useState([]);
  const [activeEvent, setActiveEvent] = useState(null);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [locationLoading, setLocationLoading] = useState(true);
  const [mapCenter, setMapCenter] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [mapReady, setMapReady] = useState(false);
  const webviewRef = useRef(null);

  // Tai su kien
  useEffect(() => {
    let mounted = true;

    eventsAPI.list()
      .then((data) => {
        if (!mounted) return;

        const normalized = normalizeEvents(data).filter((event) => {
          const lat = Number(event.latitude);
          const lng = Number(event.longitude);
          return Number.isFinite(lat) &&
            Number.isFinite(lng) &&
            lat >= -90 && lat <= 90 &&
            lng >= -180 && lng <= 180;
        });

        setEvents(normalized);
        if (normalized.length) {
          setActiveEvent(normalized[0]);
        }
      })
      .catch((error) => {
        console.warn("Khong tai duoc su kien:", error.message);
      })
      .finally(() => {
        if (mounted) setEventsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Uu tien GPS that, neu khong co GPS thi dung thanh pho da chon
  useEffect(() => {
    let mounted = true;

    async function resolveLocation() {
      let coordinates = null;

      try {
        const permission =
          await Location.requestForegroundPermissionsAsync();

        if (permission.status === "granted") {
          const position = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });

          coordinates = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };

          if (mounted) setUserLocation(coordinates);
        }
      } catch (error) {
        console.warn("Khong lay duoc GPS:", error.message);
      }

      // Neu GPS bi tu choi, tim toa do thanh pho da chon
      if (!coordinates && location?.city) {
        try {
          const results = await Location.geocodeAsync(
            `${location.city}, ${location.country || ""}`
          );

          if (results && results.length > 0) {
            coordinates = {
              latitude: results[0].latitude,
              longitude: results[0].longitude,
            };
          }
        } catch (error) {
          console.warn("Khong tim duoc toa do thanh pho:", error.message);
        }
      }

      if (mounted && coordinates) {
        setMapCenter(coordinates);
      }

      if (mounted) setLocationLoading(false);
    }

    resolveLocation();

    return () => {
      mounted = false;
    };
  }, [location?.city, location?.country]);

  const filteredEvents = useMemo(() => {
    return cat
      ? events.filter((event) => event.category === cat)
      : events;
  }, [events, cat]);

  const markers = useMemo(() => {
    return filteredEvents.map((event) => ({
      id: event.id,
      lat: Number(event.latitude),
      lng: Number(event.longitude),
      color: CATEGORY_COLOR[event.category] || CATEGORY_COLOR.others,
    }));
  }, [filteredEvents]);

  // Neu khong co GPS va geocoding that bai, dung toa do su kien dau tien
  const center = mapCenter || (
    filteredEvents.length
      ? {
          latitude: Number(filteredEvents[0].latitude),
          longitude: Number(filteredEvents[0].longitude),
        }
      : { latitude: 16.0544, longitude: 108.2022 }
  );

  const html = useMemo(
    () => buildMapHtml(markers, center, userLocation),
    [markers, center.latitude, center.longitude, userLocation]
  );

  const handleLocateMe = async () => {
    try {
      let permission =
        await Location.getForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        permission =
          await Location.requestForegroundPermissionsAsync();
      }

      if (permission.status !== "granted") {
        Alert.alert(
          "Chua co quyen vi tri",
          "Hay cap quyen vi tri cho EventHub trong cai dat dien thoai de su dung GPS."
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const coords = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };

      setUserLocation(coords);
      setMapCenter(coords);

      if (webviewRef.current && mapReady) {
        webviewRef.current.injectJavaScript(
          `window.centerOnUser(${coords.latitude}, ${coords.longitude}); true;`
        );
      } else {
        setMapReady(false);
      }
    } catch (error) {
      Alert.alert(
        "Khong lay duoc vi tri",
        "Vui long kiem tra GPS va thu lai. " + error.message
      );
    }
  };

  const onMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);

      if (data.type === "mapReady") {
        setMapReady(true);
      }

      if (data.type === "markerPress") {
        const found = events.find((item) => item.id === data.id);
        if (found) setActiveEvent(found);
      }
    } catch (error) {
      console.warn("Map message error:", error.message);
    }
  };

  const loading = eventsLoading || locationLoading;

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.loadingText}>Dang xac dinh vi tri...</Text>
        </View>
      ) : (
        <WebView
          ref={webviewRef}
          key={`${center.latitude}-${center.longitude}-${markers.length}`}
          source={{ html }}
          style={styles.map}
          onMessage={onMessage}
          javaScriptEnabled
          domStorageEnabled
          originWhitelist={["*"]}
          onError={(event) =>
            console.warn("Map WebView error:", event.nativeEvent.description)
          }
        />
      )}

      <View style={styles.topContainer}>
        <View style={styles.searchRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.searchBar}>
            <Ionicons name="search" size={16} color={colors.textLight} />
            <TextInput
              style={styles.input}
              placeholder="Tim su kien..."
              placeholderTextColor={colors.textLight}
            />
          </View>

          <TouchableOpacity
            style={styles.gpsBtn}
            onPress={handleLocateMe}
            activeOpacity={0.75}
          >
            <Ionicons name="locate" size={21} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <CategoryChips
          selected={cat}
          onSelect={(id) => setCat(cat === id ? null : id)}
        />
      </View>

      {activeEvent && (
        <View style={styles.bottomCardWrap}>
          <TouchableOpacity
            style={styles.previewCard}
            onPress={() =>
              navigation.navigate("EventDetails", { event: activeEvent })
            }
            activeOpacity={0.9}
          >
            <Image
              source={{ uri: activeEvent.image }}
              style={styles.cardImg}
            />

            <View style={styles.cardContent}>
              <Text style={styles.cardDate}>{activeEvent.date}</Text>
              <Text style={styles.cardTitle} numberOfLines={2}>
                {activeEvent.title}
              </Text>

              <View style={styles.locationRow}>
                <Ionicons
                  name="location-sharp"
                  size={12}
                  color={colors.textLight}
                />
                <Text style={styles.cardLoc} numberOfLines={1}>
                  {activeEvent.location}
                </Text>
              </View>
            </View>

            <Ionicons
              name="bookmark-outline"
              size={18}
              color="#FF565F"
            />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#EAECEF",
  },
  map: {
    flex: 1,
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: colors.textLight,
  },
  topContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 50,
    paddingHorizontal: 20,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    height: 48,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    marginRight: 10,
  },
  input: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    color: colors.text,
  },
  gpsBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
  },
  bottomCardWrap: {
    position: "absolute",
    bottom: 30,
    left: 20,
    right: 20,
  },
  previewCard: {
    flexDirection: "row",
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 12,
    alignItems: "center",
  },
  cardImg: {
    width: 70,
    height: 70,
    borderRadius: radius.md,
    marginRight: 12,
  },
  cardContent: {
    flex: 1,
  },
  cardDate: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.primary,
    marginBottom: 2,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 4,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  cardLoc: {
    fontSize: 11,
    color: colors.textLight,
    marginLeft: 3,
  },
});
