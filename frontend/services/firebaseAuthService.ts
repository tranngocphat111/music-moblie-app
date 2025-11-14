/**
 * 🔥 FIREBASE AUTHENTICATION SERVICE
 *
 * ⚠️ CHỈ dùng cho STANDALONE BUILD, KHÔNG dùng với Expo Go
 *
 * 📌 File này là BACKUP/REFERENCE cho tương lai khi build app
 * ❌ HIỆN TẠI không được sử dụng (dùng useFirebaseSocialAuth.ts thay thế)
 *
 * 🔧 Khi nào dùng:
 * - Khi bạn muốn tách logic Firebase ra service riêng
 * - Khi muốn customize authentication flow
 * - Khi cần thêm nhiều providers (Facebook, Apple, etc.)
 *
 * 💡 Hiện tại: Logic đã được integrate vào useFirebaseSocialAuth.ts
 */

import {
  signInWithPopup,
  GoogleAuthProvider,
  signInWithCredential,
  UserCredential,
} from "firebase/auth";
import { auth } from "../config/firebaseConfig";
import * as Google from "expo-auth-session/providers/google";
import { makeRedirectUri } from "expo-auth-session";
import { Platform } from "react-native";

const GOOGLE_CONFIG = {
  webClientId:
    "314532593412-f92vj9itmdjabrui1on0hcr0t3doglu0.apps.googleusercontent.com",
  iosClientId:
    "314532593412-0ebvade5vkc7o3veklf5d52osutc83qk.apps.googleusercontent.com",
  androidClientId:
    "314532593412-cvnmepi4fqsvigr76ecl8gdjt9lvaa09.apps.googleusercontent.com",
};

export interface SocialAuthResult {
  user: {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
    providerId: string;
  };
  credential: UserCredential;
}

/**
 * ⚠️ DEPRECATED - Không dùng nữa
 * Sử dụng useGoogleAuth hook trong useFirebaseSocialAuth.ts thay thế
 *
 * Sign in with Google - Mobile/Expo Go
 * ❌ Không hoạt động vì hooks không thể gọi trong function thường
 */
export const signInWithGoogle = async (): Promise<SocialAuthResult> => {
  try {
    const redirectUri = makeRedirectUri({
      scheme: "musicmoblieapp",
      path: "redirect",
    });

    const [request, response, promptAsync] = Google.useAuthRequest({
      clientId: GOOGLE_CONFIG.webClientId,
      iosClientId: GOOGLE_CONFIG.iosClientId,
      androidClientId: GOOGLE_CONFIG.androidClientId,
      redirectUri,
    });

    const result = await promptAsync();

    if (result.type !== "success") {
      throw new Error("Google sign-in was cancelled or failed");
    }

    // Get the ID token from the result
    const { id_token } = result.params;

    // Create a Google credential with the token
    const credential = GoogleAuthProvider.credential(id_token);

    // Sign in to Firebase with the credential
    const userCredential = await signInWithCredential(auth, credential);

    return {
      user: {
        uid: userCredential.user.uid,
        email: userCredential.user.email,
        displayName: userCredential.user.displayName,
        photoURL: userCredential.user.photoURL,
        providerId: "google.com",
      },
      credential: userCredential,
    };
  } catch (error: any) {
    console.error("Google sign-in error:", error);
    throw new Error(error.message || "Failed to sign in with Google");
  }
};

/**
 * Sign in with Google - Web Platform
 *
 * ⚠️ CHỈ hoạt động trên WEB BROWSER
 * ❌ KHÔNG hoạt động trên mobile (Expo Go hoặc standalone)
 *
 * 💡 Dùng signInWithPopup - chỉ có trên web
 */
export const signInWithGoogleWeb = async (): Promise<SocialAuthResult> => {
  try {
    const provider = new GoogleAuthProvider();
    provider.addScope("profile");
    provider.addScope("email");

    // signInWithPopup chỉ hoạt động trên web
    const result = await signInWithPopup(auth, provider);

    return {
      user: {
        uid: result.user.uid,
        email: result.user.email,
        displayName: result.user.displayName,
        photoURL: result.user.photoURL,
        providerId: "google.com",
      },
      credential: result,
    };
  } catch (error: any) {
    console.error("Google web sign-in error:", error);
    throw new Error(error.message || "Failed to sign in with Google");
  }
};

/**
 * Sign out from Firebase
 *
 * ✅ Hoạt động cả web và mobile (khi dùng Firebase)
 * 💡 Nhớ xóa AsyncStorage token khi sign out
 */
export const firebaseSignOut = async (): Promise<void> => {
  try {
    await auth.signOut();
  } catch (error: any) {
    console.error("Sign out error:", error);
    throw new Error(error.message || "Failed to sign out");
  }
};
