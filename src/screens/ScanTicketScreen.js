import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, Image, Linking } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";
import { useIsFocused } from "@react-navigation/native";
import { colors, radius } from "../theme/theme";
import { ticketsAPI } from "../api/tickets";
import { PrimaryButton } from "../components/Button";

export default function ScanTicketScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [lookupResult, setLookupResult] = useState(null);
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);
  // CameraView chỉ thực sự bật khi màn hình đang focus.
  const isFocused = useIsFocused();
  const [cameraReady, setCameraReady] = useState(false);
  const [mountError, setMountError] = useState(null);
  const [cameraKey, setCameraKey] = useState(0);
  // Chỉ tự động xin quyền 1 LẦN duy nhất khi vừa vào màn hình.
  const askedRef = useRef(false);

  useEffect(() => {
    if (permission && !permission.granted && !askedRef.current) {
      askedRef.current = true;
      requestPermission();
    }
  }, [permission]);

  // Rời màn hình -> reset trạng thái để lần sau quay lại tạo phiên camera mới.
  useEffect(() => {
    if (!isFocused) {
      setCameraReady(false);
      setMountError(null);
    }
  }, [isFocused]);

  // onCameraReady không phải lúc nào cũng bắn ra trên một số máy Android,
  // nên sau 1.5s coi như camera đã sẵn sàng.
  useEffect(() => {
    if (!isFocused) return;
    setCameraReady(false);
    const t = setTimeout(() => setCameraReady(true), 1500);
    return () => clearTimeout(t);
  }, [isFocused, cameraKey]);

  const handleRetryCamera = () => {
    setMountError(null);
    setCameraReady(false);
    setCameraKey((k) => k + 1);
  };

  const handleBarcodeScanned = async ({ data }) => {
    if (scanned) return;
    setScanned(true);
    setError(null);
    setProcessing(true);
    try {
      const ticket = await ticketsAPI.lookup(data);
      setLookupResult(ticket);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmCheckin = async () => {
    setProcessing(true);
    try {
      await ticketsAPI.checkin(lookupResult.ticket_code);
      Alert.alert("Thành công", "Đã check-in vé thành công!", [
        {
          text: "Quét tiếp",
          onPress: () => {
            setScanned(false);
            setLookupResult(null);
          },
        },
      ]);
    } catch (err) {
      Alert.alert("Lỗi", err.message);
    } finally {
      setProcessing(false);
    }
  };

  const resetScan = () => {
    setScanned(false);
    setLookupResult(null);
    setError(null);
  };
if (!permission) {
    return (
      <View style={[styles.container, { alignItems: "center", justifyContent: "center" }]}>
        <ActivityIndicator color={colors.white} />
      </View>
    );
  }

  if (!permission.granted) {
    // canAskAgain === false: đã từ chối vĩnh viễn -> phải vào Cài đặt máy để bật lại.
    if (!permission.canAskAgain) {
      return (
        <View style={[styles.container, styles.centerWrap]}>
          <Ionicons name="camera-outline" size={54} color={colors.white} />
          <Text style={styles.permText}>
            Bạn đã từ chối quyền camera trước đó. Vào Cài đặt máy để bật lại quyền Camera cho ứng dụng
            (Settings/Cài đặt {'>'} Apps/Ứng dụng {'>'} Expo Go {'>'} Permissions/Quyền {'>'} Camera).
          </Text>
          <PrimaryButton title="MỞ CÀI ĐẶT" onPress={() => Linking.openSettings()} style={{ marginTop: 20 }} />
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 16 }}>
            <Text style={styles.backLink}>Quay lại</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={[styles.container, styles.centerWrap]}>
        <Ionicons name="camera-outline" size={54} color={colors.white} />
        <Text style={styles.permText}>Cần quyền truy cập camera để quét mã QR vé.</Text>
        <PrimaryButton title="CẤP QUYỀN CAMERA" onPress={requestPermission} style={{ marginTop: 20 }} />
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 16 }}>
          <Text style={styles.backLink}>Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {isFocused && (
        <CameraView
          // key đổi mỗi lần bấm "Thử lại" hoặc quay lại màn hình -> tạo phiên camera mới.
          key={`camera-${cameraKey}`}
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
          onCameraReady={() => setCameraReady(true)}
          onMountError={(e) => setMountError(e?.message || "Không thể khởi động camera.")}
        />
      )}

      {isFocused && !cameraReady && !mountError && (
        <View style={styles.cameraLoadingPill}>
          <ActivityIndicator size="small" color={colors.white} />
          <Text style={styles.cameraLoadingText}>Đang khởi động camera...</Text>
        </View>
      )}

      {mountError && (
        <View style={[StyleSheet.absoluteFill, styles.cameraLoading]}>
          <Ionicons name="warning-outline" size={40} color={colors.white} />
          <Text style={[styles.cameraLoadingText, { textAlign: "center", paddingHorizontal: 30, marginTop: 10 }]}>
            {mountError}
          </Text>
          <Text style={styles.mountHint}>
Thử: đóng hẳn Expo Go rồi mở lại, kiểm tra không có app nào khác đang dùng camera, hoặc bấm Thử lại.
          </Text>
          <TouchableOpacity style={styles.retryCameraBtn} onPress={handleRetryCamera}>
            <Text style={styles.retryText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.white} />
        </TouchableOpacity>
        <Text style={styles.overlayTitle}>Quét mã QR vé</Text>
        <View style={{ width: 22 }} />
      </View>

      <View style={styles.frameWrap}>
        <View style={styles.frame} />
      </View>

      {processing && !lookupResult && (
        <View style={styles.resultCard}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.resultHint}>Đang tra cứu vé...</Text>
        </View>
      )}

      {error && (
        <View style={styles.resultCard}>
          <Ionicons name="close-circle" size={40} color={colors.danger} />
          <Text style={styles.resultError}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={resetScan}>
            <Text style={styles.retryText}>Quét lại</Text>
          </TouchableOpacity>
        </View>
      )}

      {lookupResult && (
        <View style={styles.resultCard}>
          <Image source={{ uri: lookupResult.attendee_avatar }} style={styles.avatar} />
          <Text style={styles.attendeeName}>{lookupResult.attendee_name}</Text>
          <Text style={styles.eventTitle}>{lookupResult.title}</Text>
          <Text style={styles.ticketCode}>Mã vé: {lookupResult.ticket_code}</Text>

          {lookupResult.checked_in_at ? (
            <View style={styles.alreadyBadge}>
              <Ionicons name="checkmark-circle" size={16} color={colors.white} />
              <Text style={styles.alreadyText}>Đã check-in lúc {new Date(lookupResult.checked_in_at).toLocaleString()}</Text>
            </View>
          ) : (
            <PrimaryButton title="XÁC NHẬN CHECK-IN" onPress={handleConfirmCheckin} loading={processing} style={{ width: "100%", marginTop: 10 }} />
          )}
          <TouchableOpacity onPress={resetScan} style={{ marginTop: 12 }}>
            <Text style={styles.retryText}>Quét vé khác</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  cameraLoading: { alignItems: "center", justifyContent: "center", backgroundColor: "#000" },
  cameraLoadingPill: {
    position: "absolute", top: 110, alignSelf: "center", flexDirection: "row", alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.55)", paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full,
  },
  cameraLoadingText: { color: colors.white, marginLeft: 8, fontSize: 12 },
mountHint: { color: "rgba(255,255,255,0.7)", fontSize: 11, textAlign: "center", paddingHorizontal: 30, marginTop: 10, lineHeight: 16 },
  retryCameraBtn: { marginTop: 18, backgroundColor: colors.white, paddingHorizontal: 24, paddingVertical: 10, borderRadius: radius.full },
  centerWrap: { alignItems: "center", justifyContent: "center", padding: 30 },
  permText: { color: colors.white, textAlign: "center", marginTop: 16, fontSize: 13, lineHeight: 20 },
  backLink: { color: "rgba(255,255,255,0.7)", fontSize: 13 },
  overlay: {
    position: "absolute", top: 0, left: 0, right: 0, paddingTop: 50, paddingHorizontal: 20,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
  },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center" },
  overlayTitle: { color: colors.white, fontWeight: "700", fontSize: 15 },
  frameWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  frame: { width: 240, height: 240, borderRadius: 20, borderWidth: 3, borderColor: colors.white },
  resultCard: {
    position: "absolute", bottom: 30, left: 20, right: 20, backgroundColor: colors.white,
    borderRadius: radius.lg, padding: 22, alignItems: "center",
  },
  resultHint: { color: colors.textLight, marginTop: 10, fontSize: 13 },
  resultError: { color: colors.danger, marginTop: 10, fontSize: 13, textAlign: "center", marginBottom: 12 },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 10 },
  retryText: { color: colors.primary, fontWeight: "700", fontSize: 13 },
  avatar: { width: 56, height: 56, borderRadius: 28, marginBottom: 10 },
  attendeeName: { fontSize: 15, fontWeight: "700", color: colors.text },
  eventTitle: { fontSize: 12, color: colors.textLight, marginTop: 2, marginBottom: 6, textAlign: "center" },
  ticketCode: { fontSize: 12, fontWeight: "700", color: colors.primary, marginBottom: 10 },
  alreadyBadge: { flexDirection: "row", alignItems: "center", backgroundColor: colors.success, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.full, marginTop: 6 },
  alreadyText: { color: colors.white, fontSize: 12, fontWeight: "700", marginLeft: 6 },
});
