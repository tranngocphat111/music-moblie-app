import React from "react";
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";

// Import các component con
import SignUpForm from "../../components/auth/SignUpForm";
import AuthFooter from "../../components/auth/AuthFooter";

export default function SignUpScreen() {
  const router = useRouter();

  return (
    <LinearGradient
      colors={["#1DB954", "#0d5c2f", "#0a3d1f", "#121212"]}
      locations={[0, 0.3, 0.6, 1]}
      style={styles.gradient}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <SafeAreaView style={styles.content}>
          <Text style={styles.title}>SIGN UP</Text>

          {/* 1. Form Đăng ký */}
          <SignUpForm />

          {/* 2. Footer Link */}
          <AuthFooter
            promptText="Already have an account? "
            linkText="Sign In"
            onLinkPress={() => router.back()}
          />
        </SafeAreaView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gradient: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 30,
    justifyContent: "center",
  },
  title: {
    fontSize: 40,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 50,
  },
});
