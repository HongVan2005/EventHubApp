import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Input from "../components/Input";
import { PrimaryButton, SocialButton } from "../components/Button";
import { colors, spacing } from "../theme/theme";
import { authAPI } from "../api/auth";
import { useAuth } from "../context/AuthContext";
import { useGoogleAuth, useFacebookAuth } from "../hooks/useSocialAuth";

export default function SignUpScreen({ navigation }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(false);
  const { login } = useAuth();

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

  const handleSignUp = async () => {
    if (!fullName || !email || !password || !confirmPassword) {
      Alert.alert("Thiếu thông tin", "Vui lòng điền đầy đủ các trường.");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Mật khẩu không khớp", "Vui lòng kiểm tra lại mật khẩu xác nhận.");
      return;
    }
    setLoading(true);
    try {
      const res = await authAPI.signUp(fullName.trim(), email.trim(), password);
      await login(res.accessToken, res.refreshToken, res.user);
      navigation.replace("Main");
    } catch (err) {
      Alert.alert("Đăng ký thất bại", err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 24, paddingTop: 20 }}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 24 }}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </TouchableOpacity>

      <Text style={styles.h1}>Sign up</Text>

      <Input icon="person-outline" placeholder="Full name" value={fullName} onChangeText={setFullName} />
      <Input icon="mail-outline" placeholder="abc@email.com" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <Input icon="lock-closed-outline" placeholder="Your password" secure value={password} onChangeText={setPassword} />
      <Input icon="lock-closed-outline" placeholder="Confirm password" secure value={confirmPassword} onChangeText={setConfirmPassword} />

      <PrimaryButton title="SIGN UP" onPress={handleSignUp} loading={loading} style={{ marginTop: 8 }} />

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
      {socialLoading && <Text style={styles.or}>Đang xử lý đăng nhập...</Text>}

      <View style={styles.bottomRow}>
        <Text style={{ color: colors.textLight }}>Already have an account? </Text>
        <TouchableOpacity onPress={() => navigation.navigate("SignIn")}>
          <Text style={styles.link}>Signin</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  h1: { fontSize: 22, fontWeight: "700", color: colors.text, marginBottom: 20 },
  or: { textAlign: "center", color: colors.textLight, marginVertical: spacing.lg, fontSize: 12 },
  bottomRow: { flexDirection: "row", justifyContent: "center", marginTop: spacing.lg, marginBottom: 20 },
  link: { color: colors.primary, fontWeight: "700" },
});

