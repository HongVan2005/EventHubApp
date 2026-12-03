import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image, ActivityIndicator, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { colors, radius } from "../theme/theme";
import { adminAPI } from "../api/admin";
import { useAuth } from "../context/AuthContext";

export default function AdminUsersScreen({ navigation }) {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await adminAPI.users();
      setUsers(data);
    } catch (err) {
      Alert.alert("Lỗi", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleToggleAdmin = async (id) => {
    setBusyId(id);
    try {
      await adminAPI.toggleAdmin(id);
      load();
    } catch (err) {
      Alert.alert("Lỗi", err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = (item) => {
    if (item.id === currentUser.id) {
      Alert.alert("Không thể xoá", "Bạn không thể tự xoá tài khoản của chính mình.");
      return;
    }
    Alert.alert("Xoá người dùng", `Xoá tài khoản "${item.full_name}"? Không thể hoàn tác.`, [
      { text: "Huỷ", style: "cancel" },
      {
        text: "Xoá",
        style: "destructive",
        onPress: async () => {
          try {
            await adminAPI.deleteUser(item.id);
            setUsers((prev) => prev.filter((u) => u.id !== item.id));
          } catch (err) {
            Alert.alert("Lỗi", err.message);
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Người dùng ({users.length})</Text>
        <View style={{ width: 22 }} />
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={users}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 20 }}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <Image source={{ uri: item.profile_pic_url }} style={styles.avatar} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Text style={styles.name}>{item.full_name}</Text>
                  {item.is_admin ? (
                    <View style={styles.adminBadge}><Text style={styles.adminBadgeText}>ADMIN</Text></View>
                  ) : null}
                </View>
                <Text style={styles.email}>{item.email}</Text>
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    disabled={busyId === item.id}
                    onPress={() => handleToggleAdmin(item.id)}
                  >
                    {busyId === item.id ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <>
                        <Ionicons name={item.is_admin ? "arrow-down-circle-outline" : "arrow-up-circle-outline"} size={14} color={colors.primary} />
                        <Text style={styles.actionText}>{item.is_admin ? "Thu quyền" : "Cấp admin"}</Text>
                      </>
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item)}>
                    <Ionicons name="trash-outline" size={14} color={colors.danger} />
                    <Text style={[styles.actionText, { color: colors.danger }]}>Xoá</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 55, paddingBottom: 16 },
  headerTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  row: { flexDirection: "row", marginBottom: 20 },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  name: { fontSize: 13, fontWeight: "700", color: colors.text },
  adminBadge: { backgroundColor: "#5669FF22", paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full, marginLeft: 6 },
  adminBadgeText: { fontSize: 9, fontWeight: "700", color: colors.primary },
  email: { fontSize: 11, color: colors.textLight, marginTop: 2 },
  actionRow: { flexDirection: "row", marginTop: 8 },
  actionBtn: { flexDirection: "row", alignItems: "center", marginRight: 18 },
  actionText: { fontSize: 12, fontWeight: "600", color: colors.primary, marginLeft: 4 },
});
