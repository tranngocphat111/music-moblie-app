// hooks/useGoogleAuth.ts
/**
 * 🔄 HYBRID APPROACH - Hoạt động cả Expo Go & Standalone Build
 *
 * - Expo Go: Dùng Backend API (vì Firebase không tương thích)
 * - Standalone Build: Dùng Firebase Authentication (recommended)
 *
 * 📌 Khi build app với EAS, uncomment phần Firebase và comment phần Backend
 */

import { useEffect, useState } from "react";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { makeRedirectUri } from "expo-auth-session";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";

// 🔧 OPTION 1: Backend API (cho Expo Go - ĐANG DÙNG)
import { API_URL } from "@/constants/Api";

// 🔧 OPTION 2: Firebase (cho Standalone Build - UNCOMMENT KHI BUILD)
// import { GoogleAuthProvider, signInWithCredential } from "firebase/auth";
// import { auth } from "../config/firebaseConfig";

WebBrowser.maybeCompleteAuthSession();

export interface GoogleUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  providerId: string;
}

// 🔍 Detect environment: Expo Go hay Standalone App
const isExpoGo = Constants.appOwnership === "expo";

export const useGoogleAuth = () => {
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<GoogleUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  const GOOGLE_CLIENT_IDS = {
    web: "314532593412-f92vj9itmdjabrui1on0hcr0t3doglu0.apps.googleusercontent.com",
    ios: "314532593412-0ebvade5vkc7o3veklf5d52osutc83qk.apps.googleusercontent.com",
    android:
      "314532593412-cvnmepi4fqsvigr76ecl8gdjt9lvaa09.apps.googleusercontent.com",
  };

  const redirectUri = makeRedirectUri({
    scheme: "musicmoblieapp",
  });

  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId:
      Platform.OS === "web"
        ? GOOGLE_CLIENT_IDS.web
        : Platform.OS === "ios"
        ? GOOGLE_CLIENT_IDS.ios
        : GOOGLE_CLIENT_IDS.android,
    redirectUri,
    scopes: ["profile", "email"],
  });

  useEffect(() => {
    const handleResponse = async () => {
      if (response?.type === "success") {
        setLoading(true);
        setError(null);
        try {
          // ========================================
          // 🟢 APPROACH 1: BACKEND API (EXPO GO)
          // ========================================
          // ✅ Đang dùng cho Expo Go
          // ⚠️ Comment lại khi build standalone và dùng Firebase

          const { access_token } = response.params;

          // Lấy thông tin user từ Google API
          const userInfoResponse = await fetch(
            "https://www.googleapis.com/userinfo/v2/me",
            {
              headers: { Authorization: `Bearer ${access_token}` },
            }
          );
          const userInfo = await userInfoResponse.json();

          // Gửi lên backend để lấy JWT token
          const backendResponse = await fetch(`${API_URL}/users/social-auth`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              provider: "google",
              providerId: userInfo.id,
              email: userInfo.email,
              name: userInfo.name,
              photoURL: userInfo.picture,
              accessToken: access_token,
            }),
          });

          if (!backendResponse.ok) {
            throw new Error("Backend authentication failed");
          }

          const backendData = await backendResponse.json();

          // Lưu token vào AsyncStorage
          await AsyncStorage.setItem("userToken", backendData.token);
          await AsyncStorage.setItem(
            "userData",
            JSON.stringify(backendData.user)
          );

          setUser({
            uid: userInfo.id,
            email: userInfo.email,
            displayName: userInfo.name,
            photoURL: userInfo.picture,
            providerId: "google.com",
          });

          // ========================================
          // 🔵 APPROACH 2: FIREBASE (STANDALONE BUILD)
          // ========================================
          // ⚠️ UNCOMMENT phần này khi build standalone app
          // ⚠️ Nhớ COMMENT phần Backend API ở trên

          /*
          const { id_token, access_token } = response.params;

          // Tạo Firebase credential
          const credential = GoogleAuthProvider.credential(id_token, access_token);
          
          // Sign in với Firebase
          const userCredential = await signInWithCredential(auth, credential);
          
          // Lấy Firebase ID Token để gửi lên backend
          const firebaseToken = await userCredential.user.getIdToken();
          
          // Lưu token
          await AsyncStorage.setItem("userToken", firebaseToken);
          await AsyncStorage.setItem(
            "userData",
            JSON.stringify({
              uid: userCredential.user.uid,
              email: userCredential.user.email,
              displayName: userCredential.user.displayName,
              photoURL: userCredential.user.photoURL,
            })
          );

          setUser({
            uid: userCredential.user.uid,
            email: userCredential.user.email,
            displayName: userCredential.user.displayName,
            photoURL: userCredential.user.photoURL,
            providerId: "google.com",
          });
          */
        } catch (err: any) {
          console.error("❌ Google sign-in error:", err);
          setError(err.message || "Google sign-in failed");
        } finally {
          setLoading(false);
        }
      } else if (response?.type === "error") {
        console.error("❌ Google OAuth error:", response.error);
        setError(response.error?.message || "Google sign-in failed");
      }
    };
    handleResponse();
  }, [response]);

  return { promptAsync, loading, user, error, request };
};
