import React from "react";
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, gradients, radius, spacing } from "../theme/theme";

export function PrimaryButton({ title, onPress, icon = "arrow-forward", loading, style }) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={style}>
      <LinearGradient
        colors={gradients.primary}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.primaryBtn}
      >
        {loading ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <>
            <Text style={styles.primaryText}>{title}</Text>
            {icon && <Ionicons name={icon} size={18} color={colors.white} style={{ marginLeft: 8 }} />}
          </>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
}

export function OutlineButton({ title, onPress, icon, style, color = colors.primary }) {
  return (
    <TouchableOpacity activeOpacity={0.7} onPress={onPress} style={[styles.outlineBtn, { borderColor: color }, style]}>
      {icon}
      <Text style={[styles.outlineText, { color }]}>{title}</Text>
    </TouchableOpacity>
  );
}

export function SocialButton({ title, icon, onPress }) {
  return (
    <TouchableOpacity activeOpacity={0.7} onPress={onPress} style={styles.socialBtn}>
      {icon}
      <Text style={styles.socialText}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  primaryBtn: {
    height: 52,
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: colors.white, fontSize: 15, fontWeight: "700", letterSpacing: 0.5 },
  outlineBtn: {
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  outlineText: { fontSize: 14, fontWeight: "700", marginLeft: 6 },
  socialBtn: {
    height: 50,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  socialText: { marginLeft: 10, fontWeight: "600", color: colors.text },
});
