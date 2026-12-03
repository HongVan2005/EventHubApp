import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, ActivityIndicator, Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import Input from "../components/Input";
import { PrimaryButton } from "../components/Button";
import { colors, radius } from "../theme/theme";
import { useAuth } from "../context/AuthContext";
import { usersAPI } from "../api/users";
import { uploadImage } from "../api/upload";

const ALL_INTERESTS = ["Games Online", "Concert", "Music", "Art", "Movie", "Others", "Sports", "Food"];

export default function EditProfileScreen({ navigation }) {
  const { user, token, refreshToken, updateUser, updateAccessToken } = useAuth();
  const [avatarUri, setAvatarUri] = useState(user?.profile_pic_url);
  const [pickedLocalUri, setPickedLocalUri] = useState(null);
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [aboutMe, setAboutMe] = useState(user?.about_me || "");
  const [selectedInterests, setSelectedInterests] = useState(
    (user?.interests || "").split(",").map((s) => s.trim()).filter(Boolean)
  );
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Cần quyền truy cập", "Vui lòng cho phép EventHub truy cập ảnh để đổi avatar.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets?.[0]) {
      setPickedLocalUri(result.assets[0].uri);
      setAvatarUri(result.assets[0].uri);
    }
  };

  const toggleInterest = (tag) => {
    setSelectedInterests((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      let finalAvatarUrl = user.profile_pic_url;

      if (pickedLocalUri) {
        setUploadingImg(true);
        finalAvatarUrl = await uploadImage(pickedLocalUri, token, refreshToken, updateAccessToken);
        setUploadingImg(false);
      }

      const res = await usersAPI.updateProfile(user.id, {
        full_name: fullName,
        about_me: aboutMe,
        interests: selectedInterests.join(", "),
        profile_pic_url: finalAvatarUrl,
      });

      await updateUser(res.user);
      Alert.alert("Thành công", "Đã cập nhật hồ sơ.", [{ text: "OK", onPress: () => navigation.goBack() }]);
    } catch (err) {
      Alert.alert("Lỗi", err.message);
    } finally {
      setSaving(false);
      setUploadingImg(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <View style={{ width: 22 }} />
      </View>

      <View style={{ alignItems: "center", marginTop: 10 }}>
        <TouchableOpacity onPress={pickImage} style={styles.avatarWrap}>
          <Image source={{ uri: avatarUri || "https://i.pravatar.cc/150" }} style={styles.avatar} />
          <View style={styles.editBadge}>
            {uploadingImg ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Ionicons name="camera" size={14} color={colors.white} />
            )}
          </View>
        </TouchableOpacity>
        <Text style={styles.avatarHint}>Chạm để đổi ảnh đại diện</Text>
      </View>

      <View style={{ padding: 24 }}>
        <Text style={styles.label}>Họ tên</Text>
        <Input icon="person-outline" placeholder="Họ tên" value={fullName} onChangeText={setFullName} />

        <Text style={styles.label}>Giới thiệu bản thân</Text>
        <View style={styles.textAreaWrap}>
          <Input icon="document-text-outline" placeholder="Giới thiệu về bạn..." value={aboutMe} onChangeText={setAboutMe} />
        </View>

        <Text style={styles.label}>Sở thích</Text>
        <View style={styles.tagsRow}>
          {ALL_INTERESTS.map((tag) => {
            const active = selectedInterests.includes(tag);
            return (
              <TouchableOpacity
                key={tag}
                onPress={() => toggleInterest(tag)}
                style={[styles.tag, active && styles.tagActive]}
              >
                <Text style={[styles.tagText, active && styles.tagTextActive]}>{tag}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <PrimaryButton title="LƯU THAY ĐỔI" onPress={handleSave} loading={saving} style={{ marginTop: 30 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 55, paddingBottom: 16 },
  headerTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  avatarWrap: { position: "relative" },
  avatar: { width: 100, height: 100, borderRadius: 50 },
  editBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.white,
  },
  avatarHint: { fontSize: 12, color: colors.textLight, marginTop: 10 },
  label: { fontSize: 13, fontWeight: "700", color: colors.text, marginTop: 16, marginBottom: 8 },
  textAreaWrap: {},
  tagsRow: { flexDirection: "row", flexWrap: "wrap" },
  tag: { backgroundColor: colors.bg, borderRadius: radius.full, paddingHorizontal: 14, paddingVertical: 8, marginRight: 8, marginBottom: 8 },
  tagActive: { backgroundColor: colors.primary },
  tagText: { fontSize: 12, color: colors.text, fontWeight: "600" },
  tagTextActive: { color: colors.white },
});
