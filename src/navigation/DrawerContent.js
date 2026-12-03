import React from "react";
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "../theme/theme";
import { useAuth } from "../context/AuthContext";

const menuItems = [
  { icon: "person-outline", label: "My Profile", screen: "Profile" },
  { icon: "chatbubbles-outline", label: "Massages", screen: "Inbox" },
  { icon: "calendar-outline", label: "Calender", screen: "CalendarScreen" },
  { icon: "bookmark-outline", label: "Bookmark", screen: "Bookmarks" },
  { icon: "mail-outline", label: "Contact Us", screen: "ContactUs" },
  { icon: "settings-outline", label: "Settings", screen: "Settings" },
  { icon: "help-circle-outline", label: "Helps & FAQs", screen: "HelpFAQs" },
];

export default function DrawerContent({ navigation }) {
  const { user, logout } = useAuth();

  const handleSignOut = () => {
    Alert.alert("Đăng xuất", "Bạn có chắc muốn đăng xuất?", [
      { text: "Huỷ", style: "cancel" },
      {
        text: "Đăng xuất",
        style: "destructive",
        onPress: async () => {
          await logout();
          navigation.getParent()?.replace("SignIn") ?? navigation.replace("SignIn");
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingTop: 60, paddingHorizontal: 20 }}>
        <View style={styles.profileRow}>
          <Image source={{ uri: user?.profile_pic_url || "https://i.pravatar.cc/100" }} style={styles.avatar} />
          <View>
            <Text style={styles.name}>{user?.full_name || "Khách"}</Text>
            <View style={{ flexDirection: "row" }}>
              {user?.is_admin ? (
                <View style={styles.adminTag}><Text style={styles.adminTagText}>ADMIN</Text></View>
              ) : null}
              {user?.is_pro ? (
                <View style={styles.proTag}><Text style={styles.proTagText}>PRO</Text></View>
              ) : null}
            </View>
          </View>
        </View>

        {!!user?.is_admin && (
          <TouchableOpacity style={styles.adminCard} onPress={() => navigation.navigate("AdminDashboard")}>
            <View style={styles.adminIconWrap}>
              <Ionicons name="shield-checkmark" size={20} color={colors.white} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.adminCardTitle}>Admin Panel</Text>
              <Text style={styles.adminCardDesc}>Quản lý sự kiện, người dùng, thông báo</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.primary} />
          </TouchableOpacity>
        )}

        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.label}
            style={styles.item}
            onPress={() => item.screen && navigation.navigate(item.screen)}
          >
            <Ionicons name={item.icon} size={20} color={colors.textLight} />
            <Text style={styles.itemLabel}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TouchableOpacity style={styles.signOut} onPress={handleSignOut}>
        <Ionicons name="log-out-outline" size={20} color={colors.danger} />
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.upgradeBanner} onPress={() => navigation.navigate("UpgradePro")} activeOpacity={0.85}>
        <Ionicons name={user?.is_pro ? "star" : "rocket-outline"} size={16} color={colors.white} />
        <Text style={styles.upgradeText}>{user?.is_pro ? "Bạn là thành viên Pro" : "Upgrade Pro"}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  profileRow: { flexDirection: "row", alignItems: "center", marginBottom: 20 },
  avatar: { width: 50, height: 50, borderRadius: 25 },
  name: { fontSize: 15, fontWeight: "700", color: colors.text, marginLeft: 12 },
  adminTag: { backgroundColor: "#5669FF22", paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full, marginLeft: 12, marginTop: 4, alignSelf: "flex-start" },
  adminTagText: { fontSize: 9, fontWeight: "700", color: colors.primary },
  proTag: { backgroundColor: "#FFB80022", paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full, marginLeft: 8, marginTop: 4, alignSelf: "flex-start" },
  proTagText: { fontSize: 9, fontWeight: "700", color: "#B8860B" },
  adminCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#5669FF10",
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#5669FF30",
  },
  adminIconWrap: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginRight: 10 },
  adminCardTitle: { fontSize: 13, fontWeight: "700", color: colors.primary },
  adminCardDesc: { fontSize: 10, color: colors.textLight, marginTop: 2 },
  item: { flexDirection: "row", alignItems: "center", paddingVertical: 14 },
  itemLabel: { fontSize: 14, color: colors.text, marginLeft: 16, fontWeight: "500" },
  signOut: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingVertical: 16 },
  signOutText: { fontSize: 14, color: colors.danger, marginLeft: 16, fontWeight: "600" },
  upgradeBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    margin: 20,
    padding: 12,
    borderRadius: 12,
  },
  upgradeText: { color: colors.white, fontWeight: "700", marginLeft: 8, fontSize: 12 },
});
