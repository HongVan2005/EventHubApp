import React from "react";
import { View, Image, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, gradients } from "../theme/theme";

export default function Logo({ size = 40, showText = true, textSize = 30 }) {
  if (showText) {
    return (
      <Image
        source={require("../assets/images/eventhub-logo.png")}
        style={{
          width: size * (242 / 58),
          height: size,
          resizeMode: "contain",
        }}
      />
    );
  }

  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}
    >
      <LinearGradient
        colors={gradients.logo}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          StyleSheet.absoluteFillObject,
          { borderRadius: size / 2 },
        ]}
      />
      <View
        style={[
          styles.innerCut,
          {
            width: size * 0.42,
            height: size * 0.42,
            borderRadius: size * 0.21,
            right: -size * 0.06,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  innerCut: {
    backgroundColor: colors.white,
    position: "absolute",
  },
});
