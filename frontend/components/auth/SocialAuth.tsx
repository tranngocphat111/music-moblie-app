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

// ⚠️ BẮT BUỘC: Gọi trước hook
WebBrowser.maybeCompleteAuthSession();

// 🔑 GOOGLE CLIENT IDs
const GOOGLE_CONFIG = {
  webClientId:
    "314532593412-f92vj9itmdjabrui1on0hcr0t3doglu0.apps.googleusercontent.com",
  iosClientId:
    "314532593412-0ebvade5vkc7o3veklf5d52osutc83qk.apps.googleusercontent.com",
  androidClientId:
    "314532593412-cvnmepi4fqsvigr76ecl8gdjt9lvaa09.apps.googleusercontent.com",
};

export default function SocialAuth() {
  const { socialAuth, isLoading } = useAuth();
  const router = useRouter();
  const [googleLoading, setGoogleLoading] = useState(false);

  // ✅ CHỈ DÙNG EXPO PROXY URL - KHÔNG TẠO DYNAMIC URI
  const redirectUri = "https://auth.expo.io/@anonymous/music-moblie-app";

  console.log("🔗 Redirect URI:", redirectUri);

  // ✅ CẤU HÌNH GOOGLE AUTH
  const [googleRequest, googleResponse, googlePromptAsync] =
    Google.useAuthRequest({
      clientId: GOOGLE_CONFIG.webClientId,
      iosClientId: GOOGLE_CONFIG.iosClientId,
      androidClientId: GOOGLE_CONFIG.androidClientId,
      redirectUri: redirectUri,
      scopes: ["profile", "email"],
    });

  // Handle response
  useEffect(() => {
    if (googleResponse?.type === "success") {
      handleGoogleSignIn(googleResponse.authentication?.accessToken);
    } else if (googleResponse?.type === "error") {
      Alert.alert("Lỗi", "Google OAuth thất bại");
    }
  }, [googleResponse]);

  const handleGoogleSignIn = async (accessToken: string | undefined) => {
    if (!accessToken) {
      Alert.alert("Lỗi", "Không thể lấy access token");
      return;
    }

    try {
      setGoogleLoading(true);

      // Lấy user info từ Google
      const userInfoResponse = await fetch(
        "https://www.googleapis.com/userinfo/v2/me",
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const userInfo = await userInfoResponse.json();

      // Gọi backend API
      await socialAuth({
        provider: "google",
        providerId: userInfo.id,
        email: userInfo.email,
        name: userInfo.name,
        photoURL: userInfo.picture,
        accessToken,
      });

      Alert.alert("Thành công", "Đăng nhập Google thành công!", [
        { text: "OK", onPress: () => router.replace("/" as any) },
      ]);
    } catch (error: any) {
      Alert.alert("Lỗi", error.message || "Đăng nhập thất bại");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGooglePress = () => {
    if (googleRequest) {
      googlePromptAsync();
    } else {
      Alert.alert("Lỗi", "Google Sign In chưa sẵn sàng");
    }
  };

  return (
    <View style={styles.socialContainer}>
      <View style={styles.dividerContainer}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>Hoặc đăng nhập với</Text>
        <View style={styles.dividerLine} />
      </View>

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
              <View style={styles.googleBtnContent}>
                <FontAwesome name="google" size={20} color="#fff" />
                <Text style={styles.googleBtnText}>Đăng nhập với Google</Text>
              </View>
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
    marginLeft: 16,
    marginRight: 16,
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
    // Shadow for iOS
    shadowColor: "#DB4437",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    // Elevation for Android (not supported on web)
    elevation: 8,
  },
  googleBtnContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  googleBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 12,
  },
});
