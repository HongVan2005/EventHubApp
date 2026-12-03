import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { PrimaryButton } from "../components/Button";
import { colors, radius } from "../theme/theme";
import { eventsAPI } from "../api/events";
import { usersAPI, organizersAPI } from "../api/users";
import { useAuth } from "../context/AuthContext";
import { normalizeEvent, formatDateTime, formatTimeRange } from "../utils/format";

export default function EventDetailsScreen({ route, navigation }) {
  const initialEvent = route?.params?.event || {};
  const [event, setEvent] = useState(normalizeEvent(initialEvent));
  const [bookmarked, setBookmarked] = useState(!!initialEvent.is_bookmarked);
  const [buying, setBuying] = useState(false);
  // Trạng thái Follow nhà tổ chức của sự kiện này - trước đây nút "Follow" ở đây
  // chỉ điều hướng sang OrganizerProfile chứ không thực sự follow, nên bấm xong
  // quay lại vẫn thấy chữ "Follow" dù đã follow ở màn Organizer. Giờ nút này follow
  // trực tiếp và luôn phản ánh đúng trạng thái hiện tại.
  const [following, setFollowing] = useState(false);
  const { user } = useAuth();

  const organizerId = event.organizer_id || event.host_id;

  useEffect(() => {
    if (!initialEvent.id) return;
    eventsAPI
      .get(initialEvent.id)
      .then((full) => {
        setEvent(normalizeEvent(full));
        setBookmarked(!!full.is_bookmarked);
      })
      .catch((err) => console.warn("Không tải được chi tiết event:", err.message));
  }, [initialEvent.id]);

  // Mỗi lần màn này được focus (kể cả sau khi bấm sang OrganizerProfile follow rồi quay
  // lại), tải lại đúng trạng thái đang follow hay không -> nút luôn hiển thị đúng thực tế.
  useFocusEffect(
    useCallback(() => {
      if (!organizerId) return;
      organizersAPI
        .get(organizerId)
        .then((res) => setFollowing(!!res.is_following))
        .catch((err) => console.warn("Không tải được trạng thái follow:", err.message));
    }, [organizerId])
  );

  const toggleFollow = async () => {
    if (!user) {
      Alert.alert("Cần đăng nhập", "Vui lòng đăng nhập để theo dõi nhà tổ chức.");
      return;
    }
    if (!organizerId) return;
    const wasFollowing = following;
    setFollowing(!wasFollowing); // optimistic update
    try {
      if (wasFollowing) {
        await usersAPI.unfollow(user.id, organizerId);
      } else {
        await usersAPI.follow(user.id, organizerId);
      }
    } catch (err) {
      setFollowing(wasFollowing); // rollback nếu lỗi
      Alert.alert("Lỗi", err.message);
    }
  };

  const toggleBookmark = async () => {
    if (!user) {
      Alert.alert("Cần đăng nhập", "Vui lòng đăng nhập để lưu sự kiện.");
      return;
    }
    try {
      if (bookmarked) {
        await usersAPI.removeBookmark(user.id, event.id);
        setBookmarked(false);
      } else {
        await usersAPI.addBookmark(user.id, event.id);
        setBookmarked(true);
      }
    } catch (err) {
      Alert.alert("Lỗi", err.message);
    }
  };

  const handleBuyTicket = async () => {
    if (!user) {
      Alert.alert("Cần đăng nhập", "Vui lòng đăng nhập để mua vé.");
      return;
    }
    setBuying(true);
    try {
      const res = await eventsAPI.buyTicket(event.id, 1);
      Alert.alert(
        "Mua vé thành công!",
        `Mã vé của bạn: ${res.ticketCode}\n\nVé đã được lưu vào mục "Vé của tôi".`,
        [
          { text: "Xem vé ngay", onPress: () => navigation.navigate("MyTickets") },
          { text: "Đóng", style: "cancel" },
        ]
      );
    } catch (err) {
      Alert.alert("Không mua được vé", err.message);
    } finally {
      setBuying(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 110 }}>
        <View>
          <Image source={{ uri: event.image }} style={styles.cover} />
          <View style={styles.topBar}>
            <TouchableOpacity style={styles.circleBtn} onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={20} color={colors.white} />
            </TouchableOpacity>
            <Text style={styles.topTitle}>Event Details</Text>
            <TouchableOpacity style={styles.circleBtn} onPress={toggleBookmark}>
              <Ionicons name={bookmarked ? "bookmark" : "bookmark-outline"} size={20} color={colors.white} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.goingRow}>
            <View style={{ flexDirection: "row" }}>
              {[1, 2, 3].map((i) => (
                <Image
                  key={i}
                  source={{ uri: `https://i.pravatar.cc/60?img=${i + 20}` }}
                  style={[styles.avatarSmall, { marginLeft: i === 1 ? 0 : -10 }]}
                />
              ))}
            </View>
            <Text style={styles.goingText}>+{event.going || 0} Going</Text>
            <TouchableOpacity
              style={styles.inviteChip}
              onPress={() => navigation.navigate("InviteFriend", { eventId: event.id })}
            >
              <Text style={styles.inviteChipText}>Invite</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>{event.title}</Text>

          <View style={styles.infoRow}>
            <View style={styles.iconWrap}>
              <Ionicons name="calendar-outline" size={16} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.infoMain}>
                {event.start_time ? formatDateTime(event.start_time) : event.date}
              </Text>
              <Text style={styles.infoSub}>
                {event.start_time ? formatTimeRange(event.start_time, event.end_time) : event.time || ""}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.iconWrap}>
              <Ionicons name="location-outline" size={16} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoMain}>{event.location}</Text>
            </View>
          </View>

          <View style={styles.organizerRow}>
            <TouchableOpacity
              style={{ flexDirection: "row", alignItems: "center", flex: 1 }}
              onPress={() => navigation.navigate("OrganizerProfile", { organizerId })}
            >
              <Image source={{ uri: event.organizer_avatar || "https://i.pravatar.cc/100" }} style={styles.organizerAvatar} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.infoMain}>{event.organizer || "Organizer"}</Text>
                <Text style={styles.infoSub}>Organizer</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.followBtn, following && styles.followingBtn]}
              onPress={toggleFollow}
            >
              <Text style={[styles.followBtnText, following && { color: colors.primary }]}>
                {following ? "Following" : "Follow"}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.aboutTitle}>About Event</Text>
          <Text style={styles.aboutText}>
            {event.description || event.about ||
              "Enjoy your favorite dishe and a lovely your friends and family and have a great time. Food from local food trucks will be available for purchase."}
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          title={`BUY TICKET ${event.price || "$120"}`}
          onPress={handleBuyTicket}
          loading={buying}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  cover: { width: "100%", height: 280 },
  topBar: {
    position: "absolute",
    top: 50,
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  circleBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(0,0,0,0.35)", alignItems: "center", justifyContent: "center" },
  topTitle: { color: colors.white, fontWeight: "700", fontSize: 15 },
  body: { padding: 20, marginTop: -20, backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  goingRow: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  avatarSmall: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: colors.white },
  goingText: { marginLeft: 8, fontSize: 12, color: colors.textLight, flex: 1 },
  inviteChip: { backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.sm },
  inviteChipText: { color: colors.white, fontSize: 12, fontWeight: "700" },
  title: { fontSize: 20, fontWeight: "700", color: colors.text, marginBottom: 16, lineHeight: 26 },
  infoRow: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  iconWrap: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center", marginRight: 12 },
  infoMain: { fontSize: 13, fontWeight: "600", color: colors.text },
  infoSub: { fontSize: 11, color: colors.textLight, marginTop: 2 },
  organizerRow: { flexDirection: "row", alignItems: "center", marginTop: 8, marginBottom: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.border },
  organizerAvatar: { width: 44, height: 44, borderRadius: 22 },
  followBtn: { borderWidth: 1.5, borderColor: colors.primary, paddingHorizontal: 16, paddingVertical: 7, borderRadius: radius.sm },
  followingBtn: { backgroundColor: colors.primary + "15" },
  followBtnText: { color: colors.primary, fontWeight: "700", fontSize: 12 },
  aboutTitle: { fontSize: 15, fontWeight: "700", color: colors.text, marginBottom: 8 },
  aboutText: { fontSize: 13, color: colors.textLight, lineHeight: 21 },
  footer: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 20, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.border },
});

