import React, { useState } from "react";
import { View, TextInput, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, spacing } from "../theme/theme";

export default function Input({
  icon,
  placeholder,
  secure = false,
  value,
  onChangeText,
  keyboardType = "default",
  focused = false,
}) {
  const [hidden, setHidden] = useState(secure);
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View
      style={[
        styles.wrap,
        (isFocused || focused) && { borderColor: colors.primary, borderWidth: 1.5 },
      ]}
    >
      {icon && <Ionicons name={icon} size={18} color={colors.textLight} style={{ marginRight: 10 }} />}
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={colors.textLight}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={hidden}
        keyboardType={keyboardType}
        autoCapitalize="none"
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
      />
      {secure && (
        <TouchableOpacity onPress={() => setHidden(!hidden)}>
          <Ionicons name={hidden ? "eye-off-outline" : "eye-outline"} size={18} color={colors.textLight} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 52,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.bg,
  },
  input: { flex: 1, fontSize: 14, color: colors.text },
});
