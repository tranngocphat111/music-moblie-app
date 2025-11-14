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
 * Sign in with Google - Mobile/Expo Go
 * Sử dụng expo-auth-session cho mobile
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
 * Sử dụng signInWithPopup cho web
 * CHỈ dùng khi chạy trên web browser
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
 */
export const firebaseSignOut = async (): Promise<void> => {
  try {
    await auth.signOut();
  } catch (error: any) {
    console.error("Sign out error:", error);
    throw new Error(error.message || "Failed to sign out");
  }
};
