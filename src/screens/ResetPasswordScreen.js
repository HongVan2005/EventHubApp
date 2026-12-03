import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Input from "../components/Input";
import { PrimaryButton } from "../components/Button";
import { colors } from "../theme/theme";
import { authAPI } from "../api/auth";

export default function ResetPasswordScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!email) {
      Alert.alert("Thiếu email", "Vui lòng nhập email của bạn.");
      return;
    }
    setLoading(true);
    try {
      const res = await authAPI.resetPassword(email.trim());
      const devHint = res.devOtp ? `\n\n(Chế độ dev — mã OTP: ${res.devOtp})` : "";
      Alert.alert("Đã gửi", res.message + devHint, [
        { text: "OK", onPress: () => navigation.navigate("Verification", { email: email.trim(), mode: "reset" }) },
      ]);
    } catch (err) {
      Alert.alert("Không thành công", err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 20 }}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </TouchableOpacity>

      <Text style={styles.h1}>Resset Password</Text>
      <Text style={styles.desc}>Please enter your email address to request a password reset</Text>

      <Input icon="mail-outline" placeholder="abc@email.com" keyboardType="email-address" value={email} onChangeText={setEmail} />

      <PrimaryButton title="SEND" onPress={handleSend} loading={loading} style={{ marginTop: 10 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white, padding: 24, paddingTop: 60 },
  h1: { fontSize: 22, fontWeight: "700", color: colors.text },
  desc: { color: colors.textLight, marginTop: 8, marginBottom: 24, lineHeight: 20 },
});
