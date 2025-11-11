// app/(auths)/sign-in.tsx
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";

import SignInForm from "../../components/auth/SignInForm";
import SocialAuth from "../../components/auth/SocialAuth";
import AuthFooter from "../../components/auth/AuthFooter";

export default function SignInScreen() {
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
        <SafeAreaView style={styles.container}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.title}>SIGN IN</Text>

            <SignInForm />
            <SocialAuth />

            <AuthFooter
              promptText="Don't have an account? "
              linkText="Sign Up"
              onLinkPress={() => router.push("/sign-up")}
            />
          </ScrollView>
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
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
    paddingVertical: 50,
  },
  title: {
    fontSize: 40,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 50,
  },
});
