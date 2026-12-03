import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "../theme/theme";

const FAQS = [
  { q: "Làm sao để mua vé sự kiện?", a: "Vào chi tiết sự kiện bạn muốn tham gia, nhấn nút 'BUY TICKET' ở cuối màn hình. Vé sẽ xuất hiện trong mục 'Vé của tôi' ở trang cá nhân." },
  { q: "Tôi có thể huỷ vé đã mua không?", a: "Hiện tại tính năng huỷ vé chưa khả dụng trong bản demo này. Vui lòng liên hệ đội ngũ hỗ trợ qua mục Contact Us." },
  { q: "Làm sao để trở thành nhà tổ chức sự kiện?", a: "Liên hệ với đội ngũ EventHub qua Contact Us để được hướng dẫn đăng ký tài khoản nhà tổ chức." },
  { q: "Tôi quên mật khẩu, phải làm sao?", a: "Ở màn hình đăng nhập, nhấn 'Forgot Password?' và làm theo hướng dẫn để đặt lại mật khẩu qua email." },
  { q: "Làm sao để mời bạn bè tham gia sự kiện?", a: "Vào chi tiết sự kiện, nhấn nút 'Invite', chọn bạn bè muốn mời rồi nhấn 'INVITE'. Bạn bè sẽ nhận được thông báo lời mời." },
];

export default function HelpFAQsScreen({ navigation }) {
  const [openIndex, setOpenIndex] = useState(null);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 24, paddingTop: 55 }}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 20 }}>
        <Ionicons name="arrow-back" size={22} color={colors.text} />
      </TouchableOpacity>

      <Text style={styles.h1}>Helps & FAQs</Text>

      {FAQS.map((item, i) => {
        const open = openIndex === i;
        return (
          <TouchableOpacity key={i} style={styles.card} onPress={() => setOpenIndex(open ? null : i)} activeOpacity={0.8}>
            <View style={styles.qRow}>
              <Text style={styles.question}>{item.q}</Text>
              <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={colors.textLight} />
            </View>
            {open && <Text style={styles.answer}>{item.a}</Text>}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  h1: { fontSize: 22, fontWeight: "700", color: colors.text, marginBottom: 24 },
  card: { backgroundColor: colors.bg, borderRadius: radius.md, padding: 16, marginBottom: 12 },
  qRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  question: { flex: 1, fontSize: 13, fontWeight: "700", color: colors.text, marginRight: 10 },
  answer: { fontSize: 12, color: colors.textLight, marginTop: 12, lineHeight: 19 },
});
