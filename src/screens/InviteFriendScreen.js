import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image, TextInput, ActivityIndicator, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PrimaryButton } from "../components/Button";
import { colors, radius } from "../theme/theme";
import { usersAPI } from "../api/users";
import { eventsAPI } from "../api/events";
import { useAuth } from "../context/AuthContext";

export default function InviteFriendScreen({ navigation, route }) {
  const eventId = route?.params?.eventId;
  const [friends, setFriends] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [invitedIds, setInvitedIds] = useState(new Set());
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [inviting, setInviting] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    usersAPI
      .friends(search)
      .then(setFriends)
      .catch((err) => console.warn("Không tải được danh sách bạn bè:", err.message))
      .finally(() => setLoading(false));
  }, [user, search]);

  const toggle = (id) => {
    if (invitedIds.has(id)) return; // đã mời rồi thì không cho bỏ chọn
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleInvite = async () => {
    if (selected.size === 0) {
      Alert.alert("Chưa chọn ai", "Vui lòng chọn ít nhất một người bạn để mời.");
      return;
    }
    if (!eventId) {
      Alert.alert(
        "Chưa gắn sự kiện",
        "Màn hình này cần mở từ một sự kiện cụ thể (nhấn nút Invite trong Event Details) để gửi lời mời."
      );
      return;
    }
    setInviting(true);
    try {
      const idsToInvite = Array.from(selected);
      const res = await eventsAPI.invite(eventId, idsToInvite);
      // Đánh dấu ngay trên UI để bạn thấy rõ đã mời ai — không cần thoát màn hình
      setInvitedIds((prev) => new Set([...prev, ...idsToInvite]));
      setSelected(new Set());
      Alert.alert("Đã gửi lời mời!", res.message);
    } catch (err) {
      Alert.alert("Lỗi", err.message);
    } finally {
      setInviting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Invite Friend</Text>
        <View style={{ width: 22 }} />
      </View>

      <View style={styles.searchBar}>
        <TextInput
          style={styles.input}
          placeholder="Search"
          placeholderTextColor={colors.textLight}
          value={search}
          onChangeText={setSearch}
        />
        <Ionicons name="search" size={16} color={colors.textLight} />
      </View>

      {!user ? (
        <Text style={{ textAlign: "center", color: colors.textLight, marginTop: 30 }}>
          Vui lòng đăng nhập để mời bạn bè.
        </Text>
      ) : loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />
      ) : (
        <FlatList
          data={friends}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ paddingHorizontal: 20 }}
          renderItem={({ item }) => {
            const active = selected.has(item.id);
            const invited = invitedIds.has(item.id);
            return (
              <View style={styles.row}>
                <Image source={{ uri: item.profile_pic_url }} style={styles.avatar} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.name}>{item.full_name}</Text>
                  <Text style={styles.followers}>
                    {invited ? "✓ Đã gửi lời mời" : `${item.followers_count} Followers`}
                  </Text>
                </View>
                {invited ? (
                  <View style={styles.invitedBadge}>
                    <Ionicons name="checkmark-circle" size={22} color={colors.success} />
                  </View>
                ) : (
                  <TouchableOpacity onPress={() => toggle(item.id)} style={[styles.check, active && styles.checkActive]}>
                    {active && <Ionicons name="checkmark" size={14} color={colors.white} />}
                  </TouchableOpacity>
                )}
              </View>
            );
          }}
        />
      )}

      <View style={styles.footer}>
        <PrimaryButton title={`INVITE (${selected.size})`} icon="arrow-forward" onPress={handleInvite} loading={inviting} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 55, paddingBottom: 16 },
  headerTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  searchBar: { flexDirection: "row", alignItems: "center", backgroundColor: colors.bg, borderRadius: radius.md, height: 44, paddingHorizontal: 14, marginHorizontal: 20, marginBottom: 16 },
  input: { flex: 1, fontSize: 13, color: colors.text },
  row: { flexDirection: "row", alignItems: "center", marginBottom: 18 },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  name: { fontSize: 13, fontWeight: "700", color: colors.text },
  followers: { fontSize: 11, color: colors.textLight, marginTop: 2 },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  checkActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  invitedBadge: { width: 24, height: 24 },
  footer: { padding: 20 },
});
