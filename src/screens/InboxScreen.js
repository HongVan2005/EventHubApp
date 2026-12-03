import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  TextInput,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { colors } from "../theme/theme";
import { useAuth } from "../context/AuthContext";
import { messagesAPI } from "../api/messages";
import { useSocket } from "../context/SocketContext";

export default function InboxScreen({ navigation }) {
  const { user } = useAuth();
  const { lastMessage } = useSocket();

  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");

  const loadInbox = useCallback(async (showLoading = false) => {
    if (!user) {
      setLoading(false);
      return;
    }

    if (showLoading) setLoading(true);

    try {
      const rows = await messagesAPI.inbox();
      setConversations(rows);
    } catch (err) {
      console.warn("Không tải được tin nhắn:", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadInbox(true);
    }, [loadInbox])
  );

  React.useEffect(() => {
    if (lastMessage) loadInbox(false);
  }, [lastMessage, loadInbox]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadInbox(false);
  }, [loadInbox]);

  const filteredConversations = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return conversations;

    return conversations.filter((item) =>
      String(item.other_name || "").toLowerCase().includes(keyword) ||
      String(item.content || "").toLowerCase().includes(keyword)
    );
  }, [conversations, search]);

  const totalUnread = conversations.reduce(
    (sum, item) => sum + Number(item.unread_count || 0),
    0
  );

  const formatTime = (value) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    const now = new Date();
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    return date.toLocaleDateString("vi-VN");
  };

  const openChat = (item) => {
    const otherUserId =
      String(item.sender_id) === String(user.id)
        ? item.recipient_id
        : item.sender_id;

    navigation.navigate("Chat", {
      otherUserId,
      otherName: item.other_name || "Người dùng",
      otherAvatar: item.other_avatar,
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={23} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.titleWrap}>
          <Text style={styles.title}>Tin nhắn</Text>
          <Text style={styles.subtitle}>
            {totalUnread > 0 ? `${totalUnread} tin chưa đọc` : "Các cuộc trò chuyện của bạn"}
          </Text>
        </View>

        {totalUnread > 0 ? (
          <View style={styles.totalBadge}>
            <Text style={styles.totalBadgeText}>
              {totalUnread > 99 ? "99+" : totalUnread}
            </Text>
          </View>
        ) : (
          <Ionicons name="chatbubbles-outline" size={23} color={colors.primary} />
        )}
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={19} color={colors.textLight} />
        <TextInput
          style={styles.searchInput}
          placeholder="Tìm kiếm cuộc trò chuyện..."
          placeholderTextColor={colors.textLight}
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={19} color={colors.textLight} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filteredConversations}
          keyExtractor={(item) => String(item.conversation_id || item.id)}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Ionicons name="chatbubbles-outline" size={55} color={colors.textLight} />
              <Text style={styles.emptyTitle}>
                {search ? "Không tìm thấy cuộc trò chuyện" : "Chưa có tin nhắn"}
              </Text>
              <Text style={styles.emptyText}>
                {search
                  ? "Thử tìm bằng tên người dùng hoặc nội dung tin nhắn khác."
                  : "Hãy vào trang nhà tổ chức và nhấn Tin nhắn để bắt đầu trò chuyện."}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const unread = Number(item.unread_count || 0) > 0;

            return (
              <TouchableOpacity
                style={[styles.row, unread && styles.unreadRow]}
                activeOpacity={0.75}
                onPress={() => openChat(item)}
              >
                {item.other_avatar ? (
                  <Image source={{ uri: item.other_avatar }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Ionicons name="person" size={25} color={colors.white} />
                  </View>
                )}

                <View style={styles.messageInfo}>
                  <Text style={[styles.name, unread && styles.unreadName]} numberOfLines={1}>
                    {item.other_name || "Người dùng"}
                  </Text>

                  <Text
                    style={[styles.preview, unread && styles.unreadPreview]}
                    numberOfLines={1}
                  >
                    {String(item.content || "")}
                  </Text>
                </View>

                <View style={styles.rightInfo}>
                  <Text style={[styles.time, unread && styles.unreadTime]}>
                    {formatTime(item.created_at)}
                  </Text>

                  {unread && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadBadgeText}>
                        {Number(item.unread_count) > 99 ? "99+" : item.unread_count}
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: { marginRight: 15 },
  titleWrap: { flex: 1 },
  title: { fontSize: 21, fontWeight: "800", color: colors.text },
  subtitle: { fontSize: 11, color: colors.textLight, marginTop: 3 },
  totalBadge: {
    minWidth: 25,
    height: 25,
    paddingHorizontal: 7,
    borderRadius: 13,
    backgroundColor: "#E9445A",
    alignItems: "center",
    justifyContent: "center",
  },
  totalBadgeText: { color: "#FFFFFF", fontSize: 11, fontWeight: "800" },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bg,
    borderRadius: 13,
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 8,
    paddingHorizontal: 13,
    height: 45,
  },
  searchInput: { flex: 1, marginLeft: 9, color: colors.text, fontSize: 13 },
  list: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 30, flexGrow: 1 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    paddingHorizontal: 5,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  unreadRow: { backgroundColor: "#F8FAFF", borderRadius: 12, paddingHorizontal: 9 },
  avatar: { width: 53, height: 53, borderRadius: 27, backgroundColor: colors.bg },
  avatarFallback: {
    width: 53,
    height: 53,
    borderRadius: 27,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  messageInfo: { flex: 1, marginLeft: 12, marginRight: 8 },
  name: { fontSize: 14, fontWeight: "600", color: colors.text },
  unreadName: { fontWeight: "800" },
  preview: { fontSize: 12, color: colors.textLight, marginTop: 5 },
  unreadPreview: { color: colors.text, fontWeight: "700" },
  rightInfo: { alignItems: "flex-end", justifyContent: "center", minWidth: 38 },
  time: { fontSize: 10, color: colors.textLight },
  unreadTime: { color: colors.primary, fontWeight: "700" },
  unreadBadge: {
    minWidth: 21,
    height: 21,
    borderRadius: 11,
    backgroundColor: "#E9445A",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
    marginTop: 7,
  },
  unreadBadgeText: { color: "#FFFFFF", fontSize: 10, fontWeight: "800" },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "700", marginTop: 15 },
  emptyText: { color: colors.textLight, marginTop: 8, fontSize: 12, textAlign: "center", lineHeight: 19 },
});
