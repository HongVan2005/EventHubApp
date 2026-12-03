import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, ActivityIndicator, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "../theme/theme";
import { organizersAPI, usersAPI } from "../api/users";
import { useAuth } from "../context/AuthContext";
import { normalizeEvents } from "../utils/format";

export default function OrganizerProfileScreen({ navigation, route }) {
  const organizerId = route?.params?.organizerId || "org-2"; // fallback demo organizer
  const [tab, setTab] = useState("about");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const { user } = useAuth();

  useEffect(() => {
    organizersAPI
      .get(organizerId)
      .then((res) => {
        setData(res);
        setFollowing(res.is_following);
        setFollowersCount(res.organizer.followers_count);
      })
      .catch((err) => console.warn("Không tải được organizer:", err.message))
      .finally(() => setLoading(false));
  }, [organizerId]);

  const toggleFollow = async () => {
    if (!user) {
      Alert.alert("Cần đăng nhập", "Vui lòng đăng nhập để theo dõi.");
      return;
    }
    // Không cho tự follow chính trang tổ chức của mình — trước đây thiếu chặn này nên
    // có thể vô tình bấm Follow trên trang của chính mình, khiến nút hiện "Following"
    // dù cùng lúc nút bên cạnh lại ghi "Trang của bạn", rất mâu thuẫn.
    if (organizer.user_id === user.id) {
      Alert.alert("Đây là trang của bạn", "Bạn không thể tự theo dõi chính mình.");
      return;
    }
    // Optimistic update: đổi UI ngay, không chờ server
    const wasFollowing = following;
    setFollowing(!wasFollowing);
    setFollowersCount((c) => (wasFollowing ? Math.max(c - 1, 0) : c + 1));
    try {
      const res = wasFollowing
        ? await usersAPI.unfollow(user.id, organizerId)
        : await usersAPI.follow(user.id, organizerId);
      if (typeof res.followers_count === "number") setFollowersCount(res.followers_count);
    } catch (err) {
      // rollback nếu lỗi
      setFollowing(wasFollowing);
      setFollowersCount((c) => (wasFollowing ? c + 1 : Math.max(c - 1, 0)));
      Alert.alert("Lỗi", err.message);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { alignItems: "center", justifyContent: "center" }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Profile</Text>
          <View style={{ width: 22 }} />
        </View>
        <Text style={{ textAlign: "center", marginTop: 40, color: colors.textLight }}>Không tìm thấy nhà tổ chức.</Text>
      </View>
    );
  }

  const { organizer, events, reviews, avg_rating } = data;
  const normalizedEvents = normalizeEvents(events);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <Ionicons name="ellipsis-vertical" size={20} color={colors.text} />
      </View>

      <View style={{ alignItems: "center", marginTop: 10 }}>
        <Image source={{ uri: organizer.avatar || "https://i.pravatar.cc/150" }} style={styles.avatar} />
        <Text style={styles.name}>{organizer.organizer_name}</Text>
        <View style={styles.statsRow}>
          <View style={{ alignItems: "center", marginRight: 24 }}>
            <Text style={styles.statNum}>{organizer.events_count}</Text>
            <Text style={styles.statLabel}>Events</Text>
          </View>
          <View style={{ alignItems: "center", marginRight: 24 }}>
            <Text style={styles.statNum}>{followersCount}</Text>
            <Text style={styles.statLabel}>Followers</Text>
          </View>
          <View style={{ alignItems: "center" }}>
            <Text style={styles.statNum}>{avg_rating ? avg_rating.toFixed(1) : "—"}</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
        </View>
        <View style={styles.actionRow}>
          <TouchableOpacity style={[styles.followBtn, following && styles.followingBtn]} onPress={toggleFollow}>
            <Ionicons
              name={following ? "checkmark" : "person-add-outline"}
              size={14}
              color={following ? colors.primary : colors.white}
            />
            <Text style={[styles.followBtnText, following && { color: colors.primary }]}>
              {following ? "Following" : "Follow"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.msgBtn}
            onPress={() => {
              if (!user) {
                Alert.alert("Cần đăng nhập", "Vui lòng đăng nhập để nhắn tin.");
                return;
              }
              if (organizer.user_id === user.id) {
                Alert.alert("Đây là trang của bạn", "Bạn không thể tự nhắn tin cho chính mình.");
                return;
              }
              navigation.navigate("Chat", {
                otherUserId: organizer.user_id,
                otherName: organizer.organizer_name,
                otherAvatar: organizer.avatar,
              });
            }}
          >
            <Ionicons name="chatbubble-outline" size={14} color={colors.primary} />
            <Text style={styles.msgBtnText}>
              {organizer.user_id === user?.id ? "Trang của bạn" : "Massages"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabRow}>
        {["about", "event", "reviews"].map((t) => (
          <TouchableOpacity key={t} onPress={() => setTab(t)} style={styles.tabItem}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t.toUpperCase()}</Text>
            {tab === t && <View style={styles.tabIndicator} />}
          </TouchableOpacity>
        ))}
      </View>

      <View style={{ padding: 20 }}>
        {tab === "about" && <Text style={styles.aboutText}>{organizer.bio}</Text>}

        {tab === "event" &&
          (normalizedEvents.length ? (
            normalizedEvents.map((e) => (
              <TouchableOpacity key={e.id} style={styles.eventRow} onPress={() => navigation.navigate("EventDetails", { event: e })}>
                <Image source={{ uri: e.image }} style={styles.eventImg} />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <Text style={styles.eventDate}>{e.date}</Text>
                  <Text style={styles.eventTitle}>{e.title}</Text>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <Text style={{ color: colors.textLight, fontSize: 12 }}>Chưa có sự kiện nào.</Text>
          ))}

        {tab === "reviews" &&
          (reviews.length ? (
            reviews.map((r) => (
              <View key={r.id} style={styles.reviewRow}>
                <Image source={{ uri: r.profile_pic_url }} style={styles.reviewAvatar} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={styles.reviewName}>{r.full_name}</Text>
                    <Text style={styles.reviewDate}>{new Date(r.created_at).toLocaleDateString()}</Text>
                  </View>
                  <View style={{ flexDirection: "row", marginVertical: 4 }}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Ionicons key={i} name="star" size={12} color={i < r.rating ? colors.star : colors.border} />
                    ))}
                  </View>
                  <Text style={styles.reviewText}>{r.comment}</Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={{ color: colors.textLight, fontSize: 12 }}>Chưa có đánh giá nào.</Text>
          ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 55, paddingBottom: 16 },
  headerTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  avatar: { width: 90, height: 90, borderRadius: 45, marginBottom: 12 },
  name: { fontSize: 18, fontWeight: "700", color: colors.text, marginBottom: 12 },
  statsRow: { flexDirection: "row", marginBottom: 16 },
  statNum: { fontSize: 16, fontWeight: "700", color: colors.text },
  statLabel: { fontSize: 11, color: colors.textLight, marginTop: 2 },
  actionRow: { flexDirection: "row", marginBottom: 10 },
  followBtn: { flexDirection: "row", alignItems: "center", backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.md, marginRight: 10 },
  followingBtn: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.primary },
  followBtnText: { color: colors.white, fontWeight: "700", fontSize: 12, marginLeft: 6 },
  msgBtn: { flexDirection: "row", alignItems: "center", borderWidth: 1.5, borderColor: colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.md },
  msgBtnText: { color: colors.primary, fontWeight: "700", fontSize: 12, marginLeft: 6 },
  tabRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.border, marginTop: 20 },
  tabItem: { flex: 1, alignItems: "center", paddingBottom: 12 },
  tabText: { fontSize: 12, color: colors.textLight, fontWeight: "700" },
  tabTextActive: { color: colors.primary },
  tabIndicator: { height: 2, backgroundColor: colors.primary, width: "60%", marginTop: 8, borderRadius: 1 },
  aboutText: { fontSize: 13, color: colors.textLight, lineHeight: 21 },
  eventRow: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  eventImg: { width: 56, height: 56, borderRadius: radius.md },
  eventDate: { fontSize: 11, color: colors.primary, fontWeight: "700", marginBottom: 4 },
  eventTitle: { fontSize: 13, fontWeight: "600", color: colors.text },
  reviewRow: { flexDirection: "row", marginBottom: 18 },
  reviewAvatar: { width: 40, height: 40, borderRadius: 20 },
  reviewName: { fontSize: 13, fontWeight: "700", color: colors.text },
  reviewDate: { fontSize: 11, color: colors.textLight },
  reviewText: { fontSize: 12, color: colors.textLight, marginTop: 4, lineHeight: 18 },
});
