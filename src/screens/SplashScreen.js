import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import Logo from "../components/Logo";
import { colors } from "../theme/theme";
import { useAuth } from "../context/AuthContext";

export default function SplashScreen({ navigation }) {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return; // đang khôi phục phiên đăng nhập từ AsyncStorage
    const t = setTimeout(() => {
      navigation.replace(user ? "Main" : "Onboarding");
    }, 1200);
    return () => clearTimeout(t);
  }, [loading, user]);

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <Logo size={56} textSize={38} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
});
