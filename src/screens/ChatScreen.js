import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
  Alert,
  ActionSheetIOS,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Clipboard from "expo-clipboard";
import { colors } from "../theme/theme";
import { useAuth } from "../context/AuthContext";
import { messagesAPI } from "../api/messages";
import { useSocket } from "../context/SocketContext";

const EMOJIS = [
  "😀", "😂", "🥰", "😍", "😘", "😭",
  "😢", "😡", "😎", "🤔", "👍", "👎",
  "👏", "🙏", "❤️", "💕", "🔥", "🎉",
  "💯", "😊", "🤣", "🥳", "😴", "🤗",
];

export default function ChatScreen({ route, navigation }) {
  const { otherUserId, otherName, otherAvatar } = route.params || {};
  const { user } = useAuth();
  const {
    lastMessage,
    lastRead,
    refreshUnreadMessages,
  } = useSocket();

  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showEmojis, setShowEmojis] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);

  const listRef = useRef(null);

  const loadConversation = useCallback(async () => {
    if (!otherUserId) return;

    try {
      const rows = await messagesAPI.conversation(otherUserId);
      setMessages(rows);
    } catch (err) {
      console.warn("Không tải được cuộc trò chuyện:", err.message);
    } finally {
      setLoading(false);
    }
  }, [otherUserId]);

  const markConversationRead = useCallback(async () => {
    if (!otherUserId) return;

    try {
      await messagesAPI.markRead(otherUserId);
      await refreshUnreadMessages();
    } catch (err) {
      console.warn("Không đánh dấu đã đọc được:", err.message);
    }
  }, [otherUserId, refreshUnreadMessages]);

  useEffect(() => {
    let active = true;

    const initialize = async () => {
      if (!otherUserId) {
        setLoading(false);
        return;
      }

      try {
        const rows = await messagesAPI.conversation(otherUserId);
        if (active) setMessages(rows);

        await messagesAPI.markRead(otherUserId);
        await refreshUnreadMessages();
      } catch (err) {
        console.warn("Không tải được tin nhắn:", err.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    initialize();

    return () => {
      active = false;
    };
  }, [otherUserId, refreshUnreadMessages]);

  useEffect(() => {
    if (!lastMessage || !otherUserId) return;

    if (String(lastMessage.senderId) === String(otherUserId)) {
      loadConversation().then(() => markConversationRead());
    }
  }, [lastMessage, otherUserId, loadConversation, markConversationRead]);

  useEffect(() => {
    if (!lastRead || !otherUserId) return;

    if (String(lastRead.readerId) === String(otherUserId)) {
      loadConversation();
    }
  }, [lastRead, otherUserId, loadConversation]);

  useEffect(() => {
    if (messages.length > 0) {
      const timer = setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [messages]);

  const parseMessageDate = (value) => {
    if (!value) return null;

    let raw = String(value).trim();

    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(raw)) {
      raw = raw.replace(" ", "T") + "Z";
    } else if (
      /^\d{4}-\d{2}-\d{2}T/.test(raw) &&
      !/(Z|[+-]\d{2}:\d{2})$/i.test(raw)
    ) {
      raw += "Z";
    }

    const date = new Date(raw);
    return Number.isNaN(date.getTime()) ? null : date;
  };

  const getVNDateKey = (date) => {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);

    const values = {};
    parts.forEach((part) => {
      values[part.type] = part.value;
    });

    return `${values.year}-${values.month}-${values.day}`;
  };

  const formatTime = (value) => {
    const date = parseMessageDate(value);
    if (!date) return "";

    return new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(date);
  };

  const formatDateLabel = (value) => {
    const date = parseMessageDate(value);
    if (!date) return "";

    const messageDay = getVNDateKey(date);
    const today = getVNDateKey(new Date());

    const [year, month, day] = today.split("-").map(Number);
    const yesterdayDate = new Date(Date.UTC(year, month - 1, day - 1));
    const yesterday = yesterdayDate.toISOString().slice(0, 10);

    if (messageDay === today) return "Hôm nay";
    if (messageDay === yesterday) return "Hôm qua";

    return new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  };

  const refreshMessages = async () => {
    await loadConversation();
    await refreshUnreadMessages();
  };

  const handleSend = async () => {
    const text = content.trim();

    if (!text || sending || !otherUserId) return;

    setSending(true);
    setContent("");
    setShowEmojis(false);

    try {
      await messagesAPI.send(
        otherUserId,
        text,
        replyingTo?.id || null
      );

      setReplyingTo(null);
      await refreshMessages();
    } catch (err) {
      setContent(text);
      console.warn("Gửi tin nhắn thất bại:", err.message);
      Alert.alert("Không gửi được", err.response?.data?.message || err.message);
    } finally {
      setSending(false);
    }
  };

  const chooseImageFromLibrary = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Cần quyền truy cập",
          "Vui lòng cho phép ứng dụng truy cập thư viện ảnh."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        await uploadImage(result.assets[0].uri);
      }
    } catch (err) {
      Alert.alert("Lỗi", "Không thể mở thư viện ảnh: " + err.message);
    }
  };

  const takePhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Cần quyền camera",
          "Vui lòng cho phép ứng dụng sử dụng camera."
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        await uploadImage(result.assets[0].uri);
      }
    } catch (err) {
      Alert.alert("Lỗi", "Không thể mở camera: " + err.message);
    }
  };

  const uploadImage = async (uri) => {
    if (sending) return;

    setSending(true);

    try {
      await messagesAPI.sendImage(
        otherUserId,
        uri,
        replyingTo?.id || null
      );

      setReplyingTo(null);
      await refreshMessages();
    } catch (err) {
      console.warn("Gửi ảnh thất bại:", err.message);
      Alert.alert(
        "Không gửi được ảnh",
        err.response?.data?.message || err.message
      );
    } finally {
      setSending(false);
    }
  };

  const openAttachmentMenu = () => {
    if (sending) return;

    Alert.alert("Gửi hình ảnh", "Chọn cách gửi ảnh", [
      {
        text: "Chọn từ thư viện",
        onPress: chooseImageFromLibrary,
      },
      {
        text: "Chụp ảnh",
        onPress: takePhoto,
      },
      {
        text: "Hủy",
        style: "cancel",
      },
    ]);
  };

  const handleCopy = async (item) => {
    if (!item.content) {
      Alert.alert("Thông báo", "Tin nhắn này không có nội dung văn bản.");
      return;
    }

    try {
      await Clipboard.setStringAsync(item.content);
      Alert.alert("Đã sao chép", "Đã sao chép nội dung tin nhắn.");
    } catch (err) {
      Alert.alert("Lỗi", "Không thể sao chép tin nhắn.");
    }
  };

  const handleRevoke = (item) => {
    Alert.alert(
      "Thu hồi tin nhắn",
      "Bạn có chắc muốn thu hồi tin nhắn này không?",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Thu hồi",
          style: "destructive",
          onPress: async () => {
            try {
              await messagesAPI.revoke(item.id);
              await refreshMessages();
            } catch (err) {
              Alert.alert(
                "Không thể thu hồi",
                err.response?.data?.message || err.message
              );
            }
          },
        },
      ]
    );
  };

  const handleDelete = (item) => {
    Alert.alert(
      "Xóa tin nhắn",
      "Tin nhắn sẽ bị xóa ở phía bạn. Người nhận vẫn có thể xem tin nhắn này.",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa ở phía tôi",
          style: "destructive",
          onPress: async () => {
            try {
              await messagesAPI.deleteMessage(item.id);
              await refreshMessages();
            } catch (err) {
              Alert.alert(
                "Không thể xóa",
                err.response?.data?.message || err.message
              );
            }
          },
        },
      ]
    );
  };

  const handleReply = (item) => {
    setReplyingTo(item);
    setShowEmojis(false);
  };

  const openMessageActions = (item) => {
    const isMine = String(item.sender_id) === String(user?.id);
    const isRevoked = Number(item.is_revoked) === 1;

    const actions = [
      {
        text: "Trả lời",
        onPress: () => handleReply(item),
      },
    ];

    if (item.content && !isRevoked) {
      actions.push({
        text: "Sao chép nội dung",
        onPress: () => handleCopy(item),
      });
    }

    if (isMine && !isRevoked) {
      actions.push({
        text: "Thu hồi tin nhắn",
        style: "destructive",
        onPress: () => handleRevoke(item),
      });
    }

    if (!isRevoked) {
      actions.push({
        text: "Xóa ở phía tôi",
        style: "destructive",
        onPress: () => handleDelete(item),
      });
    }

    actions.push({ text: "Hủy", style: "cancel" });

    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: actions.map((action) => action.text),
          cancelButtonIndex: actions.length - 1,
          destructiveButtonIndex: actions
            .map((action, index) =>
              action.style === "destructive" ? index : -1
            )
            .filter((index) => index >= 0),
        },
        (buttonIndex) => {
          if (buttonIndex !== actions.length - 1) {
            actions[buttonIndex]?.onPress?.();
          }
        }
      );
    } else {
      Alert.alert(
        "Tùy chọn tin nhắn",
        "Chọn thao tác bạn muốn thực hiện",
        actions
      );
    }
  };

  const renderMessage = ({ item, index }) => {
    const isMine = String(item.sender_id) === String(user?.id);
    const previousMessage = index > 0 ? messages[index - 1] : null;

    const currentDay = parseMessageDate(item.created_at);
    const previousDay = previousMessage
      ? parseMessageDate(previousMessage.created_at)
      : null;

    const showDate =
      !previousDay ||
      !currentDay ||
      getVNDateKey(currentDay) !== getVNDateKey(previousDay);

    const isRevoked = Number(item.is_revoked) === 1;
    const isImage = item.message_type === "image" && item.image_url;

    return (
      <View>
        {showDate && (
          <View style={styles.dateSeparator}>
            <Text style={styles.dateSeparatorText}>
              {formatDateLabel(item.created_at)}
            </Text>
          </View>
        )}

        <TouchableOpacity
          activeOpacity={0.9}
          onLongPress={() => openMessageActions(item)}
          delayLongPress={300}
          style={[
            styles.messageLine,
            isMine ? styles.myMessageLine : styles.theirMessageLine,
          ]}
        >
          <View
            style={[
              styles.bubble,
              isMine ? styles.myBubble : styles.theirBubble,
              isRevoked && styles.revokedBubble,
            ]}
          >
            {item.reply_to_id && (
              <View style={styles.replyQuote}>
                <Text style={styles.replyQuoteName} numberOfLines={1}>
                  {String(item.reply_sender_id) === String(user?.id)
                    ? "Bạn"
                    : otherName || "Người dùng"}
                </Text>
                <Text style={styles.replyQuoteText} numberOfLines={2}>
                  {Number(item.reply_is_revoked) === 1
                    ? "Tin nhắn đã được thu hồi"
                    : item.reply_content ||
                      (item.reply_message_type === "image"
                        ? "Hình ảnh"
                        : "Tin nhắn")}
                </Text>
              </View>
            )}

            {isRevoked ? (
              <Text style={styles.revokedText}>
                <Ionicons name="ban-outline" size={13} /> Tin nhắn đã được thu hồi
              </Text>
            ) : (
              <>
                {isImage && (
                  <Image
                    source={{ uri: item.image_url }}
                    style={styles.messageImage}
                    resizeMode="cover"
                  />
                )}

                {!!item.content && (
                  <Text
                    style={[
                      styles.messageText,
                      isMine && styles.myMessageText,
                    ]}
                  >
                    {item.content}
                  </Text>
                )}
              </>
            )}

            <View style={styles.messageMeta}>
              <Text
                style={[
                  styles.messageTime,
                  isMine && styles.myMessageTime,
                ]}
              >
                {formatTime(item.created_at)}
              </Text>

              {isMine && !isRevoked && (
                <Ionicons
                  name={
                    Number(item.is_read) === 1
                      ? "checkmark-done"
                      : "checkmark"
                  }
                  size={14}
                  color={
                    Number(item.is_read) === 1
                      ? "#D8F4FF"
                      : "#FFFFFF"
                  }
                  style={{ marginLeft: 4 }}
                />
              )}
            </View>
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 85 : 0}
    >
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={23} color={colors.text} />
        </TouchableOpacity>

        {otherAvatar ? (
          <Image source={{ uri: otherAvatar }} style={styles.headerAvatar} />
        ) : (
          <View style={styles.headerAvatarFallback}>
            <Ionicons name="person" size={22} color={colors.white} />
          </View>
        )}

        <View style={styles.headerInfo}>
          <Text style={styles.headerName} numberOfLines={1}>
            {otherName || "Người dùng"}
          </Text>
          <Text style={styles.headerStatus}>
            {loading ? "Đang tải..." : "Trò chuyện"}
          </Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ flex: 1 }} />
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item, index) => String(item.id || index)}
          renderItem={renderMessage}
          contentContainerStyle={styles.messageList}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={45}
                color={colors.textLight}
              />
              <Text style={styles.emptyText}>
                Hãy gửi lời chào đầu tiên!
              </Text>
            </View>
          }
        />
      )}

      {replyingTo && (
        <View style={styles.replyBar}>
          <View style={styles.replyBarContent}>
            <Text style={styles.replyBarTitle}>
              Đang trả lời {String(replyingTo.sender_id) === String(user?.id)
                ? "chính bạn"
                : otherName || "người dùng"}
            </Text>
            <Text style={styles.replyBarText} numberOfLines={1}>
              {Number(replyingTo.is_revoked) === 1
                ? "Tin nhắn đã được thu hồi"
                : replyingTo.content ||
                  (replyingTo.message_type === "image"
                    ? "Hình ảnh"
                    : "Tin nhắn")}
            </Text>
          </View>

          <TouchableOpacity onPress={() => setReplyingTo(null)}>
            <Ionicons name="close-circle" size={23} color={colors.textLight} />
          </TouchableOpacity>
        </View>
      )}

      {showEmojis && (
        <View style={styles.emojiPanel}>
          {EMOJIS.map((emoji) => (
            <TouchableOpacity
              key={emoji}
              style={styles.emojiButton}
              onPress={() => setContent((old) => old + emoji)}
            >
              <Text style={styles.emojiText}>{emoji}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.inputArea}>
        <TouchableOpacity
          onPress={openAttachmentMenu}
          disabled={sending}
          style={styles.toolButton}
        >
          <Ionicons name="image-outline" size={23} color={colors.primary} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setShowEmojis((value) => !value)}
          style={styles.toolButton}
        >
          <Ionicons
            name="happy-outline"
            size={23}
            color={showEmojis ? colors.primary : colors.textLight}
          />
        </TouchableOpacity>

        <View style={styles.inputBox}>
          <TextInput
            style={styles.input}
            value={content}
            onChangeText={setContent}
            onFocus={() => setShowEmojis(false)}
            placeholder="Nhập tin nhắn..."
            placeholderTextColor={colors.textLight}
            multiline
            maxLength={3000}
          />

          <TouchableOpacity
            onPress={handleSend}
            disabled={!content.trim() || sending}
            style={[
              styles.sendButton,
              (!content.trim() || sending) && styles.sendButtonDisabled,
            ]}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="send" size={18} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 17,
    paddingTop: 53,
    paddingBottom: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.white,
  },
  backButton: {
    marginRight: 13,
  },
  headerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.bg,
  },
  headerAvatarFallback: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  headerInfo: {
    flex: 1,
    marginLeft: 11,
  },
  headerName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
  },
  headerStatus: {
    color: colors.textLight,
    fontSize: 11,
    marginTop: 3,
  },
  messageList: {
    paddingHorizontal: 15,
    paddingVertical: 18,
    flexGrow: 1,
  },
  dateSeparator: {
    alignSelf: "center",
    backgroundColor: colors.bg,
    borderRadius: 15,
    paddingHorizontal: 13,
    paddingVertical: 5,
    marginVertical: 12,
  },
  dateSeparatorText: {
    color: colors.textLight,
    fontSize: 11,
    fontWeight: "600",
  },
  messageLine: {
    width: "100%",
    marginBottom: 10,
    flexDirection: "row",
  },
  myMessageLine: {
    justifyContent: "flex-end",
  },
  theirMessageLine: {
    justifyContent: "flex-start",
  },
  bubble: {
    maxWidth: "82%",
    borderRadius: 17,
    paddingHorizontal: 13,
    paddingTop: 10,
    paddingBottom: 7,
  },
  myBubble: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 5,
  },
  theirBubble: {
    backgroundColor: colors.bg,
    borderBottomLeftRadius: 5,
  },
  revokedBubble: {
    opacity: 0.8,
  },
  messageText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
  myMessageText: {
    color: "#FFFFFF",
  },
  revokedText: {
    color: colors.textLight,
    fontSize: 12,
    fontStyle: "italic",
  },
  messageImage: {
    width: 220,
    height: 220,
    borderRadius: 11,
    marginBottom: 5,
    backgroundColor: "#E5E5E5",
  },
  replyQuote: {
    borderLeftWidth: 3,
    borderLeftColor: "#8A9CF5",
    paddingLeft: 8,
    paddingVertical: 4,
    marginBottom: 7,
    backgroundColor: "rgba(0,0,0,0.06)",
    borderRadius: 5,
  },
  replyQuoteName: {
    fontSize: 11,
    fontWeight: "800",
    color: "#6475D8",
    marginBottom: 2,
  },
  replyQuoteText: {
    fontSize: 11,
    color: colors.textLight,
  },
  messageMeta: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginTop: 4,
  },
  messageTime: {
    color: colors.textLight,
    fontSize: 9,
  },
  myMessageTime: {
    color: "#E1E7FF",
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 100,
  },
  emptyText: {
    color: colors.textLight,
    fontSize: 13,
    marginTop: 12,
  },
  replyBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.white,
  },
  replyBarContent: {
    flex: 1,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    paddingLeft: 9,
  },
  replyBarTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primary,
  },
  replyBarText: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: 2,
  },
  emojiPanel: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-around",
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.white,
  },
  emojiButton: {
    width: "12%",
    alignItems: "center",
    paddingVertical: 7,
  },
  emojiText: {
    fontSize: 25,
  },
  inputArea: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 9,
    paddingTop: 10,
    paddingBottom: Platform.OS === "ios" ? 22 : 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.white,
  },
  toolButton: {
    width: 34,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  inputBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bg,
    borderRadius: 25,
    paddingLeft: 13,
    paddingRight: 6,
    minHeight: 47,
    marginLeft: 4,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    maxHeight: 110,
    paddingTop: 10,
    paddingBottom: 10,
  },
  sendButton: {
    width: 37,
    height: 37,
    borderRadius: 19,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  sendButtonDisabled: {
    opacity: 0.45,
  },
});
