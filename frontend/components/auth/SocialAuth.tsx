//components/auth/SocialAuth
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { FontAwesome } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "../../contexts/AuthContext";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";

// Complete auth session
WebBrowser.maybeCompleteAuthSession();

// Google OAuth Client IDs từ Google Cloud Console
const GOOGLE_CONFIG = {
  webClientId:
    "314532593412-n7bt5cdns58k6e7hh03chj5sv2p5k4mf.apps.googleusercontent.com",
  iosClientId:
    "314532593412-hhouj9paarf6v4qf4n8vt6i55697rksj.apps.googleusercontent.com",
  androidClientId:
    "314532593412-hhouj9paarf6v4qf4n8vt6i55697rksj.apps.googleusercontent.com",
};

export default function SocialAuth() {
  const { socialAuth, isLoading } = useAuth();
  const router = useRouter();
  const [googleLoading, setGoogleLoading] = useState(false);

  // Google Auth Setup - CHỈ dùng Web Client ID
  const [googleRequest, googleResponse, googlePromptAsync] =
    Google.useAuthRequest({
      clientId: GOOGLE_CONFIG.webClientId,
      scopes: ["profile", "email", "openid"],
      redirectUri: "https://auth.expo.io/@anonymous/music-moblie-app",
    });

  // Handle Google Response
  useEffect(() => {
    if (googleResponse?.type === "success") {
      const { authentication } = googleResponse;
      console.log("✅ Google OAuth success:", googleResponse);
      handleGoogleSignIn(authentication?.accessToken);
    } else if (googleResponse?.type === "error") {
      console.error("❌ Google OAuth error:", googleResponse.error);
      Alert.alert(
        "Lỗi OAuth",
        `Google OAuth thất bại: ${
          googleResponse.error?.message || "Unknown error"
        }`
      );
    } else if (googleResponse?.type === "cancel") {
      console.log("⚠️ User cancelled Google login");
    }
  }, [googleResponse]);

  const handleGoogleSignIn = async (accessToken: string | undefined) => {
    if (!accessToken) {
      Alert.alert("Lỗi", "Không thể lấy access token từ Google");
      return;
    }

    try {
      setGoogleLoading(true);
      console.log("🔑 Access token:", accessToken.substring(0, 20) + "...");

      // Fetch user info from Google
      console.log("📡 Fetching user info from Google...");
      const userInfoResponse = await fetch(
        "https://www.googleapis.com/userinfo/v2/me",
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );

      if (!userInfoResponse.ok) {
        const errorText = await userInfoResponse.text();
        console.error("❌ Google API error:", errorText);
        throw new Error(
          `Google API error: ${userInfoResponse.status} - ${errorText}`
        );
      }

      const userInfo = await userInfoResponse.json();
      console.log("👤 User info:", userInfo);

      // Call backend API
      console.log("📡 Calling backend API...");
      await socialAuth({
        provider: "google",
        providerId: userInfo.id,
        email: userInfo.email,
        name: userInfo.name,
        photoURL: userInfo.picture,
        accessToken,
      });

      console.log("✅ Login successful!");
      Alert.alert("Thành công", "Đăng nhập Google thành công!", [
        { text: "OK", onPress: () => router.replace("/" as any) },
      ]);
    } catch (error: any) {
      console.error("❌ Login error:", error);
      Alert.alert(
        "Lỗi đăng nhập",
        error.message || "Đăng nhập Google thất bại. Vui lòng thử lại."
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGooglePress = () => {
    if (googleRequest) {
      googlePromptAsync();
    } else {
      Alert.alert("Lỗi", "Google Sign In chưa sẵn sàng. Vui lòng thử lại.");
    }
  };

  return (
    <View style={styles.socialContainer}>
      {/* Divider with text */}
      <View style={styles.dividerContainer}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>Hoặc đăng nhập với</Text>
        <View style={styles.dividerLine} />
      </View>

      {/* Google button */}
      <View style={styles.socialIcons}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleGooglePress}
          disabled={googleLoading || isLoading}
          style={{ width: "100%" }}
        >
          <LinearGradient
            colors={["#DB4437", "#C23321"]}
            style={styles.googleBtn}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            {googleLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <FontAwesome name="google" size={20} color="#fff" />
                <Text style={styles.googleBtnText}>Đăng nhập với Google</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  socialContainer: {
    width: "100%",
    marginTop: 8,
    marginBottom: 24,
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  dividerText: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 13,
    marginHorizontal: 16,
    fontWeight: "500",
  },
  socialIcons: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
  },
  googleBtn: {
    width: "100%",
    height: 56,
    borderRadius: 28,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    shadowColor: "#DB4437",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  googleBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
