/**
 * Custom hook for Google Authentication with Expo
 * Compatible with Expo Go
 * Uses expo-auth-session for OAuth flow
 */

import { useEffect, useState } from "react";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { makeRedirectUri } from "expo-auth-session";
import {
  GoogleAuthProvider,
  signInWithCredential,
  UserCredential,
  Auth,
} from "firebase/auth";
import { auth } from "../config/firebaseConfig";

// Complete the auth session
WebBrowser.maybeCompleteAuthSession();

// Types
export interface FirebaseSocialAuthResult {
  user: {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
    providerId: string;
  };
  credential: UserCredential;
}

export interface AuthError {
  message: string;
  code?: string;
}

const GOOGLE_CONFIG = {
  webClientId:
    "314532593412-f92vj9itmdjabrui1on0hcr0t3doglu0.apps.googleusercontent.com",
  iosClientId:
    "314532593412-0ebvade5vkc7o3veklf5d52osutc83qk.apps.googleusercontent.com",
  androidClientId:
    "314532593412-cvnmepi4fqsvigr76ecl8gdjt9lvaa09.apps.googleusercontent.com",
};

export const useGoogleLogin = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);
  const [user, setUser] = useState<FirebaseSocialAuthResult | null>(null);

  const redirectUri = makeRedirectUri({
    scheme: "musicmoblieapp",
  });

  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId: GOOGLE_CONFIG.webClientId, // chỉ Expo Go
    iosClientId: GOOGLE_CONFIG.iosClientId,
    androidClientId: GOOGLE_CONFIG.androidClientId,
    scopes: ["profile", "email"],
    redirectUri,
  });

  // Handle authentication response
  useEffect(() => {
    const handleResponse = async () => {
      if (response?.type === "success") {
        setLoading(true);
        setError(null);

        try {
          const { id_token } = response.params;

          // Create Firebase credential from Google token
          const credential = GoogleAuthProvider.credential(id_token);

          // Sign in to Firebase
          const userCredential = await signInWithCredential(auth, credential);

          // Extract user information
          const result: FirebaseSocialAuthResult = {
            user: {
              uid: userCredential.user.uid,
              email: userCredential.user.email,
              displayName: userCredential.user.displayName,
              photoURL: userCredential.user.photoURL,
              providerId: "google.com",
            },
            credential: userCredential,
          };

          setUser(result);
          console.log("✅ Google login successful:", result.user);
        } catch (err: any) {
          console.error("❌ Google login error:", err);
          setError({
            message: err.message || "Failed to sign in with Google",
            code: err.code,
          });
        } finally {
          setLoading(false);
        }
      } else if (response?.type === "error") {
        console.error("❌ Google OAuth error:", response.error);
        setError({
          message: response.error?.message || "Google sign-in failed",
          code: response.error?.code,
        });
        setLoading(false);
      } else if (response?.type === "cancel") {
        console.log("ℹ️ Google login cancelled by user");
        setError({
          message: "Login cancelled",
          code: "auth/cancelled",
        });
        setLoading(false);
      }
    };

    handleResponse();
  }, [response]);

  return {
    promptAsync: () => {
      setLoading(true);
      setError(null);
      setUser(null);
      promptAsync();
    },
    loading,
    error,
    user,
    request,
  };
};
