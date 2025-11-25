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
import { useAuth } from "@/contexts/AuthContext";

export default function SocialAuth() {
  const router = useRouter();
  const { loading, error, signInWithGoogle } = useGoogleAuth();
  const { user: authUser } = useAuth(); // Get user from AuthContext
  const hasShownSuccessRef = React.useRef(false); // Use ref instead of state
  const previousAuthUser = React.useRef(authUser);

  console.log("🎨 SocialAuth Component State:", {
    loading,
    hasAuthUser: !!authUser,
    hasError: !!error,
    hasShownSuccess: hasShownSuccessRef.current,
  });

  React.useEffect(() => {
    // Only show success when:
    // 1. AuthContext user is set (authUser exists)
    // 2. We haven't shown success yet (hasShownSuccessRef.current is false)
    // 3. Previous user was null (to ensure this is a new login, not an update)
    if (
      authUser &&
      !hasShownSuccessRef.current &&
      previousAuthUser.current === null
    ) {
      console.log("✅ User authenticated successfully:", authUser.email);
      hasShownSuccessRef.current = true; // Mark as shown

      // Small delay to ensure token is saved
      setTimeout(() => {
        Alert.alert(
          "Sign in successful! ✅",
          `Welcome ${authUser.username || authUser.email}`,
          [
            {
              text: "OK",
              onPress: () => {
                // Điều hướng về trang chính
                router.replace("/home/home-screen");
              },
            },
          ]
        );
      }, 500); // Increase delay to 500ms
    }

    // Update previous user reference
    previousAuthUser.current = authUser;
  }, [authUser]);

  React.useEffect(() => {
    if (error) {
      console.error("❌ Authentication error:", error);
      hasShownSuccessRef.current = false; // Reset flag on error

      // Small delay before showing error
      setTimeout(() => {
        Alert.alert("Sign-in Error", error);
      }, 300);
    }
  }, [error]);

  return (
    <View style={styles.container}>
      {/* Divider */}
      <View style={styles.dividerContainer}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>or</Text>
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
              <Text style={styles.googleButtonText}>Sign in with Google</Text>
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
