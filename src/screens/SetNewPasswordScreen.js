import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Input from "../components/Input";
import { PrimaryButton } from "../components/Button";
import { colors } from "../theme/theme";
import { authAPI } from "../api/auth";

export default function SetNewPasswordScreen({ navigation, route }) {
  const { email, code } = route?.params || {};
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!newPassword || !confirmPassword) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập đầy đủ mật khẩu mới.");
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert("Mật khẩu quá ngắn", "Mật khẩu mới cần ít nhất 6 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Không khớp", "Mật khẩu xác nhận không khớp.");
      return;
    }
    setLoading(true);
    try {
      const res = await authAPI.setNewPassword(email, code, newPassword);
      Alert.alert("Thành công", res.message, [
        { text: "Đăng nhập lại", onPress: () => navigation.reset({ index: 0, routes: [{ name: "SignIn" }] }) },
      ]);
    } catch (err) {
      Alert.alert("Lỗi", err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 20 }}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </TouchableOpacity>

      <Text style={styles.h1}>Đặt mật khẩu mới</Text>
      <Text style={styles.desc}>Tạo mật khẩu mới cho tài khoản {email}</Text>

      <Input icon="lock-closed-outline" placeholder="Mật khẩu mới" secure value={newPassword} onChangeText={setNewPassword} />
      <Input icon="lock-closed-outline" placeholder="Xác nhận mật khẩu mới" secure value={confirmPassword} onChangeText={setConfirmPassword} />

      <PrimaryButton title="ĐẶT MẬT KHẨU MỚI" onPress={handleSubmit} loading={loading} style={{ marginTop: 10 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white, padding: 24, paddingTop: 60 },
  h1: { fontSize: 22, fontWeight: "700", color: colors.text },
  desc: { color: colors.textLight, marginTop: 8, marginBottom: 24, lineHeight: 20 },
});
