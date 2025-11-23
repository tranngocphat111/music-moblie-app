// components/SocialAuth.tsx
import React from "react";
import {
  View,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { FontAwesome } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useGoogleAuth } from "@/hooks/useGoogleAuth";

export default function SocialAuth() {
  const router = useRouter();
  const { user, loading, error, signInWithGoogle } = useGoogleAuth();

  console.log("🎨 SocialAuth Component State:", {
    loading,
    hasUser: !!user,
    hasError: !!error,
  });

  React.useEffect(() => {
    if (user) {
      console.log("✅ User authenticated successfully:", user.email);

      // Small delay to ensure browser is dismissed
      setTimeout(() => {
        Alert.alert(
          "Đăng nhập thành công! ✅",
          `Xin chào ${user.displayName || user.email}`,
          [
            {
              text: "OK",
              onPress: () => {
                // Điều hướng về trang chính
                router.replace("/");
              },
            },
          ]
        );
      }, 300);
    }
    if (error) {
      console.error("❌ Authentication error:", error);

      // Small delay before showing error
      setTimeout(() => {
        Alert.alert("Lỗi đăng nhập", error);
      }, 300);
    }
  }, [user, error]);

  return (
    <View style={styles.container}>
      {/* Divider */}
      <View style={styles.dividerContainer}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>hoặc</Text>
        <View style={styles.dividerLine} />
      </View>

      {/* Google Sign In Button */}
      <TouchableOpacity
        onPress={async () => {
          console.log("\n🔘 ===== GOOGLE SIGN-IN BUTTON CLICKED =====\n");
          try {
            await signInWithGoogle();
          } catch (err) {
            console.error("❌ Sign-in failed:", err);
          }
        }}
        disabled={loading}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={["#DB4437", "#C23321"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.googleButton}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <FontAwesome name="google" size={20} color="#fff" />
              <Text style={styles.googleButtonText}>Đăng nhập với Google</Text>
            </>
          )}
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    marginTop: 20,
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  dividerText: {
    color: "rgba(255, 255, 255, 0.6)",
    paddingHorizontal: 16,
    fontSize: 14,
    fontWeight: "500",
  },
  googleButton: {
    height: 56,
    borderRadius: 28,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#DB4437",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  googleButtonText: {
    color: "#fff",
    fontWeight: "bold",
    marginLeft: 12,
    fontSize: 16,
  },
});
