import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Input from "../components/Input";
import { PrimaryButton } from "../components/Button";
import { colors } from "../theme/theme";
import { adminAPI } from "../api/admin";

export default function AdminNotifyScreen({ navigation }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập đủ Tiêu đề và Nội dung.");
      return;
    }
    setSending(true);
    try {
      const res = await adminAPI.dispatch(title.trim(), content.trim());
      Alert.alert("Đã gửi!", res.message, [{ text: "OK", onPress: () => navigation.goBack() }]);
    } catch (err) {
      Alert.alert("Lỗi", err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 20 }}>
        <Ionicons name="arrow-back" size={22} color={colors.text} />
      </TouchableOpacity>

      <Text style={styles.h1}>Gửi thông báo</Text>
      <Text style={styles.desc}>Gửi push notification thật tới toàn bộ người dùng, lưu vào hộp thông báo của từng người.</Text>

      <Input icon="text-outline" placeholder="🔥 Tiêu đề thông báo" value={title} onChangeText={setTitle} />
      <Input icon="chatbox-outline" placeholder="Nội dung thông báo..." value={content} onChangeText={setContent} />

      <PrimaryButton title="GỬI NGAY" onPress={handleSend} loading={sending} style={{ marginTop: 10 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white, padding: 24, paddingTop: 55 },
  h1: { fontSize: 22, fontWeight: "700", color: colors.text, marginBottom: 8 },
  desc: { color: colors.textLight, marginBottom: 24, lineHeight: 20, fontSize: 13 },
});
