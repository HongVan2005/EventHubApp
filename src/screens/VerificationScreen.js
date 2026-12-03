import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PrimaryButton } from "../components/Button";
import { colors, radius } from "../theme/theme";
import { authAPI } from "../api/auth";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "back"];

export default function VerificationScreen({ navigation, route }) {
  const email = route?.params?.email;
  const [code, setCode] = useState(["", "", "", ""]);
  const [seconds, setSeconds] = useState(60);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const press = (k) => {
    if (k === "back") {
      const idx = [...code].reverse().findIndex((c) => c !== "");
      if (idx === -1) return;
      const realIdx = code.length - 1 - idx;
      const next = [...code];
      next[realIdx] = "";
      setCode(next);
      return;
    }
    if (k === "") return;
    const idx = code.findIndex((c) => c === "");
    if (idx === -1) return;
    const next = [...code];
    next[idx] = k;
    setCode(next);
  };

  const handleContinue = async () => {
    const codeStr = code.join("");
    if (codeStr.length !== 4) {
      Alert.alert("Mã chưa đủ", "Vui lòng nhập đủ 4 số.");
      return;
    }
    if (!email) {
      Alert.alert("Lỗi", "Thiếu thông tin email. Vui lòng quay lại bước trước.");
      return;
    }
    setLoading(true);
    try {
      await authAPI.verifyOtp(email, codeStr);
      navigation.replace("SetNewPassword", { email, code: codeStr });
    } catch (err) {
      Alert.alert("Xác minh thất bại", err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) return;
    setResending(true);
    try {
      const res = await authAPI.resetPassword(email);
      setSeconds(60);
      setCode(["", "", "", ""]);
      const devHint = res.devOtp ? ` (Dev OTP: ${res.devOtp})` : "";
      Alert.alert("Đã gửi lại mã", res.message + devHint);
    } catch (err) {
      Alert.alert("Lỗi", err.message);
    } finally {
      setResending(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 20 }}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </TouchableOpacity>

      <Text style={styles.h1}>Verification</Text>
      <Text style={styles.desc}>Chúng tôi đã gửi mã xác minh tới {email || "email của bạn"}</Text>

      <View style={styles.codeRow}>
        {code.map((c, i) => (
          <View key={i} style={[styles.codeBox, c !== "" && styles.codeBoxFilled]}>
            <Text style={styles.codeText}>{c}</Text>
          </View>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 10 }} />
      ) : (
        <PrimaryButton title="CONTINUE" onPress={handleContinue} style={{ marginTop: 10 }} />
      )}

      <TouchableOpacity onPress={handleResend} disabled={seconds > 0 || resending} style={{ marginTop: 16 }}>
        <Text style={styles.resend}>
          {seconds > 0 ? (
            <>Gửi lại mã sau <Text style={{ color: colors.primary, fontWeight: "700" }}>0:{String(seconds).padStart(2, "0")}</Text></>
          ) : resending ? (
            "Đang gửi lại..."
          ) : (
            <Text style={{ color: colors.primary, fontWeight: "700" }}>Gửi lại mã</Text>
          )}
        </Text>
      </TouchableOpacity>

      <View style={styles.keypad}>
        {KEYS.map((k, i) => (
          <TouchableOpacity
            key={i}
            disabled={k === ""}
            style={styles.key}
            onPress={() => press(k)}
          >
            {k === "back" ? (
              <Ionicons name="backspace-outline" size={22} color={colors.text} />
            ) : (
              <Text style={styles.keyText}>{k}</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white, padding: 24, paddingTop: 60 },
  h1: { fontSize: 22, fontWeight: "700", color: colors.text },
  desc: { color: colors.textLight, marginTop: 8, marginBottom: 24, lineHeight: 20 },
  codeRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 24 },
  codeBox: {
    width: 60,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  codeBoxFilled: { borderWidth: 1.5, borderColor: colors.primary },
  codeText: { fontSize: 20, fontWeight: "700", color: colors.text },
  resend: { textAlign: "center", color: colors.textLight },
  keypad: { flexDirection: "row", flexWrap: "wrap", marginTop: "auto" },
  key: { width: "33.33%", height: 60, alignItems: "center", justifyContent: "center" },
  keyText: { fontSize: 22, fontWeight: "500", color: colors.text },
});
