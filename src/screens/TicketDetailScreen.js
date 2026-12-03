import React, { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import QRCode from "react-native-qrcode-svg";
import * as Print from "expo-print";
import { colors, radius } from "../theme/theme";

export default function TicketDetailScreen({ navigation, route }) {
  const ticket = route?.params?.ticket;
  const qrRef = useRef(null);
  const [downloading, setDownloading] = useState(false);

  if (!ticket) return null;

  const checkedIn = !!ticket.checked_in_at;

  const escapeHtml = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[char]);

  const getQrBase64 = () =>
    new Promise((resolve, reject) => {
      if (!qrRef.current?.toDataURL) {
        reject(new Error("Không thể tạo mã QR."));
        return;
      }
      qrRef.current.toDataURL((data) => {
        if (data) resolve(data);
        else reject(new Error("Không thể tạo mã QR."));
      });
    });

  const handleDownloadTicket = async () => {
    try {
      setDownloading(true);

      const qrBase64 = await getQrBase64();
      const eventTitle = escapeHtml(ticket.title || "Vé sự kiện");
      const organizer = escapeHtml(ticket.organizer_name || "");
      const ticketCode = escapeHtml(ticket.ticket_code || "");
      const status = checkedIn
        ? `Đã check-in lúc ${escapeHtml(new Date(ticket.checked_in_at).toLocaleString("vi-VN"))}`
        : "Chưa check-in";

      const coverHtml = ticket.cover_image_url
        ? `<img class="cover" src="${escapeHtml(ticket.cover_image_url)}" />`
        : "";

      const html = `
        <!DOCTYPE html>
        <html lang="vi">
        <head>
          <meta charset="UTF-8" />
          <style>
            body {
              font-family: Arial, sans-serif;
              color: #242333;
              padding: 24px;
              text-align: center;
            }
            .card {
              border: 1px solid #e7e5ef;
              border-radius: 22px;
              overflow: hidden;
              padding-bottom: 28px;
            }
            .cover {
              width: 100%;
              height: 190px;
              object-fit: cover;
            }
            h1 {
              font-size: 24px;
              margin: 28px 20px 10px;
            }
            .organizer {
              color: #888;
              font-size: 15px;
            }
            .qr {
              width: 230px;
              height: 230px;
              margin: 24px auto 12px;
            }
            .code {
              color: #6858c8;
              font-size: 22px;
              font-weight: bold;
              letter-spacing: 2px;
              margin: 12px;
            }
            .hint {
              color: #888;
              font-size: 13px;
            }
            .status {
              display: inline-block;
              margin-top: 20px;
              padding: 12px 24px;
              border-radius: 30px;
              background: #6858c8;
              color: white;
              font-weight: bold;
            }
          </style>
        </head>
        <body>
          <div class="card">
            ${coverHtml}
            <h1>${eventTitle}</h1>
            <div class="organizer">Tổ chức bởi ${organizer}</div>
            <img class="qr" src="data:image/png;base64,${qrBase64}" />
            <div class="code">${ticketCode}</div>
            <div class="hint">Đưa mã QR này cho nhân viên tại cổng để check-in</div>
            <div class="status">${status}</div>
          </div>
        </body>
        </html>
      `;

      await Print.printAsync({ html });
    } catch (error) {
      Alert.alert("Không thể tải vé", error?.message || "Vui lòng thử lại.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Vé điện tử</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.ticketCard}>
        {!!ticket.cover_image_url && (
          <Image source={{ uri: ticket.cover_image_url }} style={styles.cover} />
        )}

        <View style={styles.body}>
          <Text style={styles.title}>{ticket.title}</Text>
          <Text style={styles.organizer}>
            Tổ chức bởi {ticket.organizer_name}
          </Text>

          <View style={styles.dashLine} />

          <View style={styles.qrWrap}>
            <QRCode
              value={String(ticket.ticket_code || "NO-CODE")}
              size={190}
              color={colors.text}
              backgroundColor={colors.white}
              getRef={(ref) => {
                qrRef.current = ref;
              }}
            />
          </View>

          <Text style={styles.code}>{ticket.ticket_code}</Text>
          <Text style={styles.hint}>
            Đưa mã QR này cho nhân viên tại cổng để check-in
          </Text>

          <View style={[
            styles.statusBadge,
            checkedIn ? styles.statusIn : styles.statusActive,
          ]}>
            <Ionicons
              name={checkedIn ? "checkmark-circle" : "time-outline"}
              size={16}
              color={colors.white}
            />
            <Text style={styles.statusText}>
              {checkedIn
                ? `Đã check-in lúc ${new Date(ticket.checked_in_at).toLocaleString("vi-VN")}`
                : "Chưa check-in"}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.downloadButton}
            onPress={handleDownloadTicket}
            disabled={downloading}
            activeOpacity={0.8}
          >
            {downloading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="download-outline" size={20} color="#FFFFFF" />
                <Text style={styles.downloadText}>Tải vé PDF</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: 30 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 20, fontWeight: "700", color: colors.text },
  ticketCard: {
    backgroundColor: colors.white,
    marginHorizontal: 20,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  cover: { width: "100%", height: 180 },
  body: { padding: 20, alignItems: "center" },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
    marginBottom: 6,
  },
  organizer: { fontSize: 14, color: colors.textLight, marginBottom: 18 },
  dashLine: {
    width: "100%",
    borderStyle: "dashed",
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 22,
  },
  qrWrap: {
    padding: 12,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  code: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.primary,
    letterSpacing: 1,
    marginBottom: 8,
  },
  hint: {
    fontSize: 13,
    color: colors.textLight,
    textAlign: "center",
    marginBottom: 18,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: radius.full,
  },
  statusActive: { backgroundColor: colors.primary },
  statusIn: { backgroundColor: colors.success },
  statusText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "700",
    marginLeft: 7,
  },
  downloadButton: {
    width: "100%",
    minHeight: 50,
    marginTop: 22,
    borderRadius: 14,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  downloadText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
});

