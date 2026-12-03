import React from "react";
import { View, Text, StyleSheet, Modal, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "../theme/theme";

const shareOptions = [
    { id: "1", name: "Copy Link", icon: "link-outline", color: "#5669FF" },
    { id: "2", name: "WhatsApp", icon: "logo-whatsapp", color: "#25D366" },
    { id: "3", name: "Facebook", icon: "logo-facebook", color: "#1877F2" },
    { id: "4", name: "Messenger", icon: "chatbubble-ellipses-outline", color: "#0084FF" },
    { id: "5", name: "Twitter", icon: "logo-twitter", color: "#1DA1F2" },
    { id: "6", name: "Instagram", icon: "logo-instagram", color: "#E1306C" },
    { id: "7", name: "Email", icon: "mail-outline", color: "#EA4335" },
    { id: "8", name: "Message", icon: "chatbox-outline", color: "#34A853" },
];

export default function ShareSheetModal({ visible, onClose }) {
    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
                <TouchableOpacity activeOpacity={1} style={styles.sheetContainer}>
                    <View style={styles.handle} />
                    <Text style={styles.title}>Share with friends</Text>

                    <View style={styles.grid}>
                        {shareOptions.map((item) => (
                            <TouchableOpacity key={item.id} style={styles.gridItem} onPress={onClose}>
                                <View style={[styles.iconCircle, { backgroundColor: item.color + "15" }]}>
                                    <Ionicons name={item.icon} size={22} color={item.color} />
                                </View>
                                <Text style={styles.itemLabel}>{item.name}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                        <Text style={styles.cancelBtnText}>CANCEL</Text>
                    </TouchableOpacity>
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
    sheetContainer: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, alignItems: "center" },
    handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: 16 },
    title: { fontSize: 16, fontWeight: "700", color: colors.text, marginBottom: 20 },
    grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", width: "100%", marginBottom: 20 },
    gridItem: { width: "25%", alignItems: "center", marginBottom: 16 },
    iconCircle: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center", marginBottom: 6 },
    itemLabel: { fontSize: 11, color: colors.text, textAlign: "center" },
    cancelBtn: { width: "100%", height: 46, borderRadius: radius.md, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" },
    cancelBtnText: { fontSize: 13, fontWeight: "700", color: colors.textLight },
});
