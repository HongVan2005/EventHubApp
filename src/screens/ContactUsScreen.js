import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Input from "../components/Input";
import { PrimaryButton } from "../components/Button";
import { colors } from "../theme/theme";
import { useAuth } from "../context/AuthContext";
import api from "../api/client";

export default function ContactUsScreen({ navigation }) {
  const { user } = useAuth();
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!content.trim()) {
      Alert.alert("Thiếu nội dung", "Vui lòng nhập nội dung liên hệ.");
      return;
    }
    setSending(true);
    try {
      await api.post("/contact", {
        name: user?.full_name,
        email: user?.email,
        subject,
        content,
      });
      Alert.alert("Đã gửi!", "Chúng tôi đã nhận được liên hệ của bạn và sẽ phản hồi sớm nhất.", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      Alert.alert("Lỗi", err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 24, paddingTop: 55 }}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 20 }}>
        <Ionicons name="arrow-back" size={22} color={colors.text} />
      </TouchableOpacity>

      <Text style={styles.h1}>Contact Us</Text>
      <Text style={styles.desc}>Có câu hỏi hoặc góp ý? Gửi cho đội ngũ EventHub, chúng tôi sẽ phản hồi sớm nhất.</Text>

      <Input icon="pricetag-outline" placeholder="Chủ đề (không bắt buộc)" value={subject} onChangeText={setSubject} />
      <Input icon="chatbox-outline" placeholder="Nội dung liên hệ..." value={content} onChangeText={setContent} />

      <PrimaryButton title="GỬI LIÊN HỆ" onPress={handleSend} loading={sending} style={{ marginTop: 10 }} />

      <View style={styles.infoBox}>
        <View style={styles.infoRow}>
          <Ionicons name="mail-outline" size={16} color={colors.primary} />
          <Text style={styles.infoText}>support@eventhub.com</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="call-outline" size={16} color={colors.primary} />
          <Text style={styles.infoText}>+1 234 567 890</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  h1: { fontSize: 22, fontWeight: "700", color: colors.text, marginBottom: 8 },
  desc: { color: colors.textLight, marginBottom: 24, lineHeight: 20, fontSize: 13 },
  infoBox: { marginTop: 30, paddingTop: 20, borderTopWidth: 1, borderTopColor: colors.border },
  infoRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  infoText: { marginLeft: 10, fontSize: 13, color: colors.text },
});
