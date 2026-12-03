import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, gradients } from "../theme/theme";
import { useAuth } from "../context/AuthContext";
import { PrimaryButton } from "../components/Button";

const PLANS = [
  { id: "monthly", label: "Hàng tháng", price: "49.000đ", per: "/tháng", badge: null },
  { id: "yearly", label: "Hàng năm", price: "399.000đ", per: "/năm", badge: "Tiết kiệm 32%" },
];

const FEATURES = [
  { icon: "ticket-outline", title: "Không giới hạn vé đặt", desc: "Đặt vé cho bao nhiêu sự kiện tuỳ thích, không giới hạn mỗi tháng." },
  { icon: "flash-outline", title: "Ưu tiên check-in", desc: "Làn quét vé riêng, vào sự kiện nhanh hơn không cần xếp hàng." },
  { icon: "pricetag-outline", title: "Giá vé ưu đãi", desc: "Giảm giá độc quyền cho thành viên Pro trên các sự kiện đối tác." },
  { icon: "megaphone-outline", title: "Tạo sự kiện nổi bật", desc: "Sự kiện bạn tạo được ưu tiên hiển thị ở trang chủ và tìm kiếm." },
  { icon: "shield-checkmark-outline", title: "Hỗ trợ ưu tiên", desc: "Được phản hồi nhanh hơn từ đội ngũ hỗ trợ EventHub." },
];

export default function UpgradeProScreen({ navigation }) {
  const { user, updateUser } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState("yearly");
  const [processing, setProcessing] = useState(false);
  const isPro = !!user?.is_pro;

  const handleUpgrade = async () => {
    setProcessing(true);
    try {
      // Demo/local: chưa nối cổng thanh toán thật, nên đánh dấu tài khoản là Pro ngay
      // để người dùng thấy được các quyền lợi mở khoá trong app.
      await updateUser({ is_pro: true, pro_plan: selectedPlan });
      Alert.alert("Chúc mừng! 🎉", "Tài khoản của bạn đã được nâng cấp lên Pro.", [
        { text: "Tuyệt vời", onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      Alert.alert("Lỗi", "Không thể nâng cấp lúc này, vui lòng thử lại.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={gradients.primary} style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.white} />
        </TouchableOpacity>
        <View style={styles.crownWrap}>
          <Ionicons name="rocket" size={30} color={colors.white} />
        </View>
        <Text style={styles.headerTitle}>EventHub Pro</Text>
        <Text style={styles.headerSubtitle}>
          {isPro ? "Bạn đang là thành viên Pro" : "Mở khoá toàn bộ trải nghiệm EventHub"}
        </Text>
      </LinearGradient>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        {FEATURES.map((f) => (
          <View key={f.title} style={styles.featureRow}>
            <View style={styles.featureIconWrap}>
              <Ionicons name={f.icon} size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.featureTitle}>{f.title}</Text>
              <Text style={styles.featureDesc}>{f.desc}</Text>
            </View>
          </View>
        ))}

        {!isPro && (
          <>
            <Text style={styles.sectionTitle}>Chọn gói</Text>
            <View style={{ marginTop: 10 }}>
              {PLANS.map((plan) => {
                const selected = selectedPlan === plan.id;
                return (
                  <TouchableOpacity
                    key={plan.id}
                    style={[styles.planCard, selected && styles.planCardSelected]}
                    onPress={() => setSelectedPlan(plan.id)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.radioOuter}>
                      {selected && <View style={styles.radioInner} />}
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <View style={{ flexDirection: "row", alignItems: "center" }}>
                        <Text style={styles.planLabel}>{plan.label}</Text>
                        {plan.badge && (
                          <View style={styles.saveBadge}>
                            <Text style={styles.saveBadgeText}>{plan.badge}</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.planPrice}>
                        {plan.price} <Text style={styles.planPer}>{plan.per}</Text>
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            <PrimaryButton
              title="NÂNG CẤP NGAY"
              icon="rocket-outline"
              loading={processing}
              onPress={handleUpgrade}
              style={{ marginTop: 24 }}
            />
            <Text style={styles.disclaimer}>
              Bạn có thể huỷ bất cứ lúc nào trong phần Cài đặt tài khoản.
            </Text>
          </>
        )}

        {isPro && (
          <View style={styles.proBanner}>
            <Ionicons name="checkmark-circle" size={22} color={colors.success} />
            <Text style={styles.proBannerText}>
              Cảm ơn bạn đã đồng hành cùng EventHub Pro! Mọi quyền lợi ở trên đã được kích hoạt cho tài khoản của bạn.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  header: { paddingTop: 55, paddingBottom: 28, paddingHorizontal: 20, alignItems: "center" },
  backBtn: { position: "absolute", top: 55, left: 20, width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  crownWrap: { width: 60, height: 60, borderRadius: 30, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center", marginTop: 10 },
  headerTitle: { color: colors.white, fontSize: 20, fontWeight: "800", marginTop: 12 },
  headerSubtitle: { color: "rgba(255,255,255,0.85)", fontSize: 12, marginTop: 4, textAlign: "center" },
  featureRow: { flexDirection: "row", alignItems: "flex-start", marginBottom: 18 },
  featureIconWrap: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#5669FF15", alignItems: "center", justifyContent: "center" },
  featureTitle: { fontSize: 14, fontWeight: "700", color: colors.text },
  featureDesc: { fontSize: 12, color: colors.textLight, marginTop: 2, lineHeight: 17 },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: colors.text, marginTop: 12 },
  planCard: {
    flexDirection: "row", alignItems: "center", borderWidth: 1.5, borderColor: colors.border,
    borderRadius: radius.md, padding: 14, marginBottom: 12,
  },
  planCardSelected: { borderColor: colors.primary, backgroundColor: "#5669FF08" },
  radioOuter: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.primary, alignItems: "center", justifyContent: "center" },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  planLabel: { fontSize: 14, fontWeight: "700", color: colors.text },
  planPrice: { fontSize: 15, fontWeight: "800", color: colors.primary, marginTop: 4 },
  planPer: { fontSize: 11, fontWeight: "500", color: colors.textLight },
  saveBadge: { backgroundColor: colors.success, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 2, marginLeft: 8 },
  saveBadgeText: { color: colors.white, fontSize: 9, fontWeight: "700" },
  disclaimer: { textAlign: "center", color: colors.textLight, fontSize: 11, marginTop: 14 },
  proBanner: { flexDirection: "row", alignItems: "center", backgroundColor: "#2ED47A15", borderRadius: radius.md, padding: 16, marginTop: 10 },
  proBannerText: { flex: 1, marginLeft: 10, fontSize: 12, color: colors.text, lineHeight: 18 },
});
