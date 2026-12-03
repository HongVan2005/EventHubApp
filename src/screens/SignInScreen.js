import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Logo from "../components/Logo";
import Input from "../components/Input";
import { PrimaryButton, SocialButton } from "../components/Button";
import { colors, spacing } from "../theme/theme";
import { authAPI } from "../api/auth";
import { useAuth } from "../context/AuthContext";
import { useGoogleAuth, useFacebookAuth } from "../hooks/useSocialAuth";

export default function SignInScreen({ navigation }) {
  const [remember, setRemember] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(false);
  const { login } = useAuth();

  const handleSignIn = async () => {
    if (!email || !password) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập email và mật khẩu.");
      return;
    }
    setLoading(true);
    try {
      const res = await authAPI.signIn(email.trim(), password);
      await login(res.accessToken, res.refreshToken, res.user);
      navigation.replace("Main");
    } catch (err) {
      Alert.alert("Đăng nhập thất bại", err.message);
    } finally {
      setLoading(false);
    }
  };

  const onSocialSuccess = async (data) => {
    setSocialLoading(false);
    await login(data.accessToken, data.refreshToken, data.user);
    navigation.replace("Main");
  };
  const onSocialError = (err) => {
    setSocialLoading(false);
    Alert.alert("Đăng nhập thất bại", err.message);
  };

  const { promptGoogleSignIn } = useGoogleAuth(onSocialSuccess, onSocialError);
  const { promptFacebookSignIn } = useFacebookAuth(onSocialSuccess, onSocialError);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 24, paddingTop: 60 }}>
      <View style={{ alignItems: "center", marginBottom: 30 }}>
        <Logo size={44} textSize={32} />
      </View>
      <Text style={styles.h1}>Sign in</Text>
      <Input icon="mail-outline" placeholder="abc@email.com" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <Input icon="lock-closed-outline" placeholder="Your password" secure value={password} onChangeText={setPassword} />

      <View style={styles.row}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Switch
            value={remember}
            onValueChange={setRemember}
            trackColor={{ true: colors.primary, false: colors.border }}
          />
          <Text style={styles.rememberText}>Remember Me</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate("ResetPassword")}>
          <Text style={styles.forgot}>Forgot Password?</Text>
        </TouchableOpacity>
      </View>

      <PrimaryButton title="SIGN IN" onPress={handleSignIn} loading={loading} style={{ marginTop: 8 }} />

      

      <Text style={styles.or}>OR</Text>

      <SocialButton
        title="Login with Google"
        icon={<Ionicons name="logo-google" size={18} color="#EA4335" />}
        onPress={() => {
          setSocialLoading(true);
          promptGoogleSignIn();
        }}
      />
      <SocialButton
        title="Login with Facebook"
        icon={<Ionicons name="logo-facebook" size={18} color="#1877F2" />}
        onPress={() => {
          setSocialLoading(true);
          promptFacebookSignIn();
        }}
      />
      {socialLoading && <Text style={styles.hint}>Đang xử lý đăng nhập...</Text>}

      <View style={styles.bottomRow}>
        <Text style={{ color: colors.textLight }}>Don't have an account? </Text>
        <TouchableOpacity onPress={() => navigation.navigate("SignUp")}>
          <Text style={styles.link}>Sign up</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  h1: { fontSize: 22, fontWeight: "700", color: colors.text, marginBottom: 20 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.lg },
  rememberText: { marginLeft: 8, color: colors.text, fontSize: 13 },
  forgot: { color: colors.primary, fontSize: 13, fontWeight: "600" },
  hint: { textAlign: "center", color: colors.textLight, fontSize: 11, marginTop: 10 },
  or: { textAlign: "center", color: colors.textLight, marginVertical: spacing.lg, fontSize: 12 },
  bottomRow: { flexDirection: "row", justifyContent: "center", marginTop: spacing.lg, marginBottom: 20 },
  link: { color: colors.primary, fontWeight: "700" },
});


