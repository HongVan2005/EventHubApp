import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Input from "../components/Input";
import { PrimaryButton } from "../components/Button";
import { colors, radius } from "../theme/theme";
import { eventsAPI } from "../api/events";
import { categories } from "../data/mockData";

function toInputDate(dt) {
  if (!dt) return "";
  return dt.replace(" ", "T").slice(0, 16); // yyyy-MM-ddTHH:mm cho gợi ý nhập tay
}

export default function CreateEditEventScreen({ navigation, route }) {
  const existing = route?.params?.event;
  const organizerId = route?.params?.organizerId;
  const isEdit = !!existing;

  const [title, setTitle] = useState(existing?.title || "");
  const [description, setDescription] = useState(existing?.description || "");
  const [category, setCategory] = useState(existing?.category || "music");
  const [price, setPrice] = useState(existing?.price ? String(existing.price) : "0");
  const [startTime, setStartTime] = useState(toInputDate(existing?.start_time));
  const [endTime, setEndTime] = useState(toInputDate(existing?.end_time));
  const [location, setLocation] = useState(existing?.location_name || "");
  const [imageUrl, setImageUrl] = useState(existing?.cover_image_url || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim() || !startTime || !endTime || !location.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng điền Tiêu đề, Thời gian bắt đầu/kết thúc, Địa điểm.");
      return;
    }
    const payload = {
      host_id: organizerId,
      title: title.trim(),
      description: description.trim(),
      category,
      price: Number(price) || 0,
      start_time: startTime.replace("T", " ") + (startTime.length === 16 ? ":00" : ""),
      end_time: endTime.replace("T", " ") + (endTime.length === 16 ? ":00" : ""),
      location_name: location.trim(),
      cover_image_url: imageUrl.trim() || null,
    };

    setSaving(true);
    try {
      if (isEdit) {
        await eventsAPI.update(existing.id, payload);
        Alert.alert("Thành công", "Đã cập nhật sự kiện.", [{ text: "OK", onPress: () => navigation.goBack() }]);
      } else {
        await eventsAPI.create(payload);
        Alert.alert("Thành công", "Đã tạo sự kiện mới.", [{ text: "OK", onPress: () => navigation.goBack() }]);
      }
    } catch (err) {
      Alert.alert("Lỗi", err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 24, paddingTop: 55, paddingBottom: 40 }}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 20 }}>
        <Ionicons name="arrow-back" size={22} color={colors.text} />
      </TouchableOpacity>

      <Text style={styles.h1}>{isEdit ? "Sửa sự kiện" : "Tạo sự kiện mới"}</Text>

      <Text style={styles.label}>Tiêu đề</Text>
      <Input icon="text-outline" placeholder="Tên sự kiện" value={title} onChangeText={setTitle} />

      <Text style={styles.label}>Mô tả</Text>
      <Input icon="document-text-outline" placeholder="Mô tả sự kiện..." value={description} onChangeText={setDescription} />

      <Text style={styles.label}>Danh mục</Text>
      <View style={styles.catRow}>
        {categories.map((c) => (
          <TouchableOpacity
            key={c.id}
            style={[styles.catChip, category === c.id && { backgroundColor: c.color }]}
            onPress={() => setCategory(c.id)}
          >
            <Text style={[styles.catChipText, category === c.id && { color: colors.white }]}>{c.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Giá vé ($)</Text>
      <Input icon="pricetag-outline" placeholder="0" value={price} onChangeText={setPrice} keyboardType="numeric" />

      <Text style={styles.label}>Bắt đầu (YYYY-MM-DD HH:mm)</Text>
      <Input icon="calendar-outline" placeholder="2026-12-25 18:00" value={startTime} onChangeText={setStartTime} />

      <Text style={styles.label}>Kết thúc (YYYY-MM-DD HH:mm)</Text>
      <Input icon="calendar-outline" placeholder="2026-12-25 22:00" value={endTime} onChangeText={setEndTime} />

      <Text style={styles.label}>Địa điểm</Text>
      <Input icon="location-outline" placeholder="Địa chỉ tổ chức" value={location} onChangeText={setLocation} />

      <Text style={styles.label}>URL ảnh bìa</Text>
      <Input icon="image-outline" placeholder="https://..." value={imageUrl} onChangeText={setImageUrl} />

      <PrimaryButton
        title={isEdit ? "LƯU THAY ĐỔI" : "TẠO SỰ KIỆN"}
        onPress={handleSave}
        loading={saving}
        style={{ marginTop: 20 }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  h1: { fontSize: 22, fontWeight: "700", color: colors.text, marginBottom: 20 },
  label: { fontSize: 12, fontWeight: "700", color: colors.text, marginBottom: 8, marginTop: 4 },
  catRow: { flexDirection: "row", flexWrap: "wrap", marginBottom: 14 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, backgroundColor: colors.bg, marginRight: 8, marginBottom: 8 },
  catChipText: { fontSize: 12, fontWeight: "600", color: colors.text },
});
