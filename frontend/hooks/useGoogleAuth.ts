import { useState, useEffect } from "react";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { useAuth } from "@/contexts/AuthContext";
import { makeRedirectUri } from "expo-auth-session";

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_CLIENT_ID_IOS =
  "314532593412-0ebvade5vkc7o3veklf5d52osutc83qk.apps.googleusercontent.com";
const GOOGLE_CLIENT_ID_ANDROID =
  "314532593412-f92vj9itmdjabrui1on0hcr0t3doglu0.apps.googleusercontent.com";
const GOOGLE_CLIENT_ID_WEB =
  "314532593412-cvnmepi4fqsvigr76ecl8gdjt9lvaa09.apps.googleusercontent.com";

interface GoogleUser {
  id: string;
  email: string;
  name: string;
  displayName?: string;
  photoURL?: string;
  givenName?: string;
  familyName?: string;
}

export const useGoogleAuth = () => {
  const [user, setUser] = useState<GoogleUser | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { socialAuth } = useAuth();

  // Configure Google Auth Request
  const [request, response, promptAsync] = Google.useAuthRequest({
    iosClientId: GOOGLE_CLIENT_ID_IOS,
    androidClientId: GOOGLE_CLIENT_ID_ANDROID,
    webClientId: GOOGLE_CLIENT_ID_WEB,
    scopes: ["profile", "email"],
    redirectUri: makeRedirectUri({
      scheme: "music-moblie-app", 
    }),
  });

  useEffect(() => {
    if (response?.type === "success") {
      handleGoogleResponse(response);
    } else if (response?.type === "error") {
      console.error("❌ Google Auth Error:", response.error);
      setError(response.error?.message || "Đăng nhập Google thất bại");
      setLoading(false);
    } else if (response?.type === "dismiss" || response?.type === "cancel") {
      console.log("⚠️ User cancelled Google Sign-In");
      setLoading(false);
    }
  }, [response]);

  const handleGoogleResponse = async (response: any) => {
    try {
      setLoading(true);
      setError(null);

      console.log("🔑 Google Auth Response:", {
        type: response.type,
        hasAuthentication: !!response.authentication,
      });

      const { authentication } = response;

      if (!authentication?.accessToken) {
        throw new Error("No access token received from Google");
      }

      // Fetch user info from Google
      const userInfoResponse = await fetch(
        "https://www.googleapis.com/oauth2/v2/userinfo",
        {
          headers: { Authorization: `Bearer ${authentication.accessToken}` },
        }
      );

      if (!userInfoResponse.ok) {
        throw new Error("Failed to fetch user info from Google");
      }

      const googleUser = await userInfoResponse.json();
      console.log("👤 Google User Info:", {
        email: googleUser.email,
        name: googleUser.name,
      });

      // Authenticate with backend
      await socialAuth({
        provider: "google",
        providerId: googleUser.id,
        email: googleUser.email,
        name: googleUser.name,
        photoURL: googleUser.picture,
        accessToken: authentication.accessToken,
      });

      setUser({
        id: googleUser.id,
        email: googleUser.email,
        name: googleUser.name,
        displayName: googleUser.name,
        photoURL: googleUser.picture,
        givenName: googleUser.given_name,
        familyName: googleUser.family_name,
      });

      console.log("✅ Google Auth successful");
    } catch (err: any) {
      console.error("❌ Error in handleGoogleResponse:", err);
      setError(err.message || "Đăng nhập Google thất bại");
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log("🚀 Starting Google Sign-In...");

      if (!request) {
        throw new Error("Google Auth request not initialized");
      }

      await promptAsync();
    } catch (err: any) {
      console.error("❌ Error in signInWithGoogle:", err);
      setError(err.message || "Không thể khởi động đăng nhập Google");
      setLoading(false);
    }
  };

  const signOut = () => {
    setUser(null);
    setError(null);
  };

  return {
    user,
    loading,
    error,
    signInWithGoogle,
    signOut,
  };
};
