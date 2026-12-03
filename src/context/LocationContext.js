import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const LocationContext = createContext(null);

const DEFAULT_LOCATION = { city: "New York", country: "USA" };
const STORAGE_KEY = "eventhub_selected_location";

export function LocationProvider({ children }) {
  const [location, setLocationState] = useState(DEFAULT_LOCATION);
  const [loading, setLoading] = useState(true);

  // Đọc lại vị trí đã lưu mỗi khi mở app, để lựa chọn của người dùng không bị
  // mất/reset về New York sau khi tắt mở lại app.
  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) setLocationState(JSON.parse(stored));
      } catch (e) {
        console.warn("Không đọc được vị trí đã lưu:", e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const setLocation = async (newLocation) => {
    setLocationState(newLocation);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newLocation));
    } catch (e) {
      console.warn("Không lưu được vị trí:", e.message);
    }
  };

  return (
    <LocationContext.Provider value={{ location, setLocation, loading }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error("useLocation must be used within LocationProvider");
  return ctx;
}
