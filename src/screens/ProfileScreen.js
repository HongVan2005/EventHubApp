import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { OutlineButton } from "../components/Button";
import { colors, radius } from "../theme/theme";
import { useAuth } from "../context/AuthContext";
import { usersAPI } from "../api/users";
import { useSocket } from "../context/SocketContext";

export default function ProfileScreen({ navigation }) {
  const { user: authUser } = useAuth();
  const { unreadMessages, refreshUnreadMessages } = useSocket();

  const [profile, setProfile] = useState(authUser);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!authUser) {
        setLoading(false);
        return;
      }

      refreshUnreadMessages();

      usersAPI
        .profile(authUser.id)
        .then(setProfile)
        .catch((err) => console.warn("Không tải được profile:", err.message))
        .finally(() => setLoading(false));
    }, [authUser, refreshUnreadMessages])
  );

  if (!authUser) {
    return (
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Profile</Text>
          <View style={{ width: 22 }} />
        </View>
        <View style={{ alignItems: "center", marginTop: 60 }}>
          <Text style={{ color: colors.textLight }}>
            Vui lòng đăng nhập để xem hồ sơ.
          </Text>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={[styles.container, { alignItems: "center", justifyContent: "center" }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const interests = (profile.interests || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={{ width: 22 }} />
      </View>

      <View style={{ alignItems: "center", marginTop: 10 }}>
        <Image
          source={{ uri: profile.profile_pic_url || "https://i.pravatar.cc/150" }}
          style={styles.avatar}
        />
        <Text style={styles.name}>{profile.full_name}</Text>

        <View style={styles.statsRow}>
          <View style={{ alignItems: "center", marginRight: 30 }}>
            <Text style={styles.statNum}>{profile.following_count ?? 0}</Text>
            <Text style={styles.statLabel}>Following</Text>
          </View>
          <View style={{ alignItems: "center" }}>
            <Text style={styles.statNum}>{profile.followers_count ?? 0}</Text>
            <Text style={styles.statLabel}>Followers</Text>
          </View>
        </View>

        <OutlineButton
          title="Edit Profile"
          icon={<Ionicons name="create-outline" size={15} color={colors.primary} />}
          style={{ paddingHorizontal: 24 }}
          onPress={() => navigation.navigate("EditProfile")}
        />
      </View>

      <View style={styles.quickLinksRow}>
        <TouchableOpacity
          style={styles.quickLink}
          onPress={() => navigation.navigate("MyTickets")}
        >
          <Ionicons name="ticket-outline" size={20} color={colors.primary} />
          <Text style={styles.quickLinkText}>Vé của tôi</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickLink}
          onPress={() => navigation.navigate("Bookmarks")}
        >
          <Ionicons name="bookmark-outline" size={20} color={colors.primary} />
          <Text style={styles.quickLinkText}>Đã lưu</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickLink}
          onPress={() => navigation.navigate("Inbox")}
        >
          <View style={styles.messageIconWrap}>
            <Ionicons name="chatbubbles-outline" size={20} color={colors.primary} />
            {unreadMessages > 0 && (
              <View style={styles.profileUnreadBadge}>
                <Text style={styles.profileUnreadText}>
                  {unreadMessages > 99 ? "99+" : unreadMessages}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.quickLinkText}>Tin nhắn</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickLink}
          onPress={() => navigation.navigate("MyEvents")}
        >
          <Ionicons name="megaphone-outline" size={20} color={colors.primary} />
          <Text style={styles.quickLinkText}>Sự kiện</Text>
        </TouchableOpacity>
      </View>

      <View style={{ padding: 24 }}>
        <Text style={styles.sectionTitle}>About Me</Text>
        <Text style={styles.aboutText}>
          {profile.about_me?.trim()
            ? profile.about_me
            : "Chưa có giới thiệu bản thân. Nhấn Edit Profile để thêm."}
        </Text>

        <Text style={styles.sectionTitle}>Interest</Text>
        <View style={styles.tagsRow}>
          {interests.length > 0 ? (
            interests.map((t) => (
              <View key={t} style={styles.tag}>
                <Text style={styles.tagText}>{t}</Text>
              </View>
            ))
          ) : (
            <Text style={{ color: colors.textLight, fontSize: 12 }}>
              Chưa có sở thích nào
            </Text>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  avatar: { width: 90, height: 90, borderRadius: 45, marginBottom: 12 },
  name: { fontSize: 18, fontWeight: "700", color: colors.text, marginBottom: 12 },
  statsRow: { flexDirection: "row", marginBottom: 16 },
  statNum: { fontSize: 16, fontWeight: "700", color: colors.text },
  statLabel: { fontSize: 11, color: colors.textLight, marginTop: 2 },
  quickLinksRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingHorizontal: 20,
    marginTop: 24,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 20,
  },
  quickLink: { alignItems: "center" },
  messageIconWrap: { position: "relative" },
  profileUnreadBadge: {
    position: "absolute",
    top: -9,
    right: -13,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: "#E9445A",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.white,
  },
  profileUnreadText: { color: "#FFFFFF", fontSize: 9, fontWeight: "800" },
  quickLinkText: {
    fontSize: 11,
    color: colors.text,
    marginTop: 6,
    fontWeight: "600",
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
    marginTop: 20,
    marginBottom: 10,
  },
  aboutText: { fontSize: 13, color: colors.textLight, lineHeight: 21 },
  tagsRow: { flexDirection: "row", flexWrap: "wrap" },
  tag: {
    backgroundColor: colors.bg,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  tagText: { fontSize: 12, color: colors.text, fontWeight: "600" },
});
