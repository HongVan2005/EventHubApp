import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Switch, ScrollView, Modal, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { colors, radius } from "../theme/theme";
import Input from "../components/Input";
import { PrimaryButton } from "../components/Button";
import { authAPI } from "../api/auth";

const SETTINGS_KEY = "eventhub_settings";
const DEFAULTS = { pushNotifications: true, emailUpdates: true, darkMode: false };

export default function SettingsScreen({ navigation }) {
  const [settings, setSettings] = useState(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changing, setChanging] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(SETTINGS_KEY)
      .then((raw) => {
        if (raw) setSettings(JSON.parse(raw));
      })
      .finally(() => setLoaded(true));
  }, []);

  const update = (key, value) => {
    const next = { ...settings, [key]: value };
    setSettings(next);
    AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert("Thiếu thông tin", "Vui lòng điền đầy đủ các trường.");
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Không khớp", "Mật khẩu xác nhận không khớp.");
      return;
    }
    setChanging(true);
    try {
      const res = await authAPI.changePassword(currentPassword, newPassword);
      Alert.alert("Thành công", res.message);
      setShowPasswordModal(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      Alert.alert("Lỗi", err.message);
    } finally {
      setChanging(false);
    }
  };

  if (!loaded) return null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 24, paddingTop: 55 }}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 20 }}>
        <Ionicons name="arrow-back" size={22} color={colors.text} />
      </TouchableOpacity>

      <Text style={styles.h1}>Settings</Text>

      <TouchableOpacity style={styles.row} onPress={() => setShowPasswordModal(true)}>
        <View>
          <Text style={styles.rowTitle}>Đổi mật khẩu</Text>
          <Text style={styles.rowDesc}>Cập nhật mật khẩu đăng nhập</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
      </TouchableOpacity>

      <View style={styles.row}>
        <View>
          <Text style={styles.rowTitle}>Thông báo đẩy</Text>
          <Text style={styles.rowDesc}>Nhận thông báo về lời mời, sự kiện mới</Text>
        </View>
        <Switch
          value={settings.pushNotifications}
          onValueChange={(v) => update("pushNotifications", v)}
          trackColor={{ true: colors.primary, false: colors.border }}
        />
      </View>

      <View style={styles.row}>
        <View>
          <Text style={styles.rowTitle}>Email cập nhật</Text>
          <Text style={styles.rowDesc}>Nhận email về sự kiện sắp diễn ra</Text>
        </View>
        <Switch
          value={settings.emailUpdates}
          onValueChange={(v) => update("emailUpdates", v)}
          trackColor={{ true: colors.primary, false: colors.border }}
        />
      </View>

      <View style={styles.row}>
        <View>
          <Text style={styles.rowTitle}>Chế độ tối</Text>
          <Text style={styles.rowDesc}>Sắp ra mắt</Text>
        </View>
        <Switch
          value={settings.darkMode}
          onValueChange={(v) => update("darkMode", v)}
          trackColor={{ true: colors.primary, false: colors.border }}
          disabled
        />
      </View>

      <Modal visible={showPasswordModal} transparent animationType="slide" onRequestClose={() => setShowPasswordModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Đổi mật khẩu</Text>
              <TouchableOpacity onPress={() => setShowPasswordModal(false)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <Input icon="lock-closed-outline" placeholder="Mật khẩu hiện tại" secure value={currentPassword} onChangeText={setCurrentPassword} />
            <Input icon="lock-closed-outline" placeholder="Mật khẩu mới" secure value={newPassword} onChangeText={setNewPassword} />
            <Input icon="lock-closed-outline" placeholder="Xác nhận mật khẩu mới" secure value={confirmPassword} onChangeText={setConfirmPassword} />
            <PrimaryButton title="XÁC NHẬN" onPress={handleChangePassword} loading={changing} />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  h1: { fontSize: 22, fontWeight: "700", color: colors.text, marginBottom: 24 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowTitle: { fontSize: 14, fontWeight: "600", color: colors.text },
  rowDesc: { fontSize: 11, color: colors.textLight, marginTop: 3, maxWidth: 240 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: colors.white, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: 24 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { fontSize: 17, fontWeight: "700", color: colors.text },
});
