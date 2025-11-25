import { useState, useEffect } from "react";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { useAuth } from "@/contexts/AuthContext";
import { makeRedirectUri } from "expo-auth-session";

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_CLIENT_ID_IOS =
  "314532593412-0ebvade5vkc7o3veklf5d52osutc83qk.apps.googleusercontent.com";
const GOOGLE_CLIENT_ID_ANDROID =
  "314532593412-cvnmepi4fqsvigr76ecl8gdjt9lvaa09.apps.googleusercontent.com";
const GOOGLE_CLIENT_ID_WEB =
  "314532593412-f92vj9itmdjabrui1on0hcr0t3doglu0.apps.googleusercontent.com";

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
  const redirectUri = makeRedirectUri({ useProxy: true });
  console.log(
    "Generated Redirect URI (for Google Cloud Console):",
    redirectUri
  );
  const [request, response, promptAsync] = Google.useAuthRequest({
    iosClientId: GOOGLE_CLIENT_ID_IOS,
    androidClientId: GOOGLE_CLIENT_ID_ANDROID,
    webClientId: GOOGLE_CLIENT_ID_WEB, // Add Web Client ID for ID token
    scopes: ["profile", "email"],
    redirectUri: redirectUri,
  });

  console.log("🔍 useGoogleAuth render: Current response object:", response);

  useEffect(() => {
    if (response) {
      console.log("🔍 useEffect: Google Auth response detected.", {
        responseType: response.type,
        response: response,
      });
      console.log(
        "🔄 useEffect detected Google Auth response. Type:",
        response.type
      );
      if (response.type === "success") {
        console.log(
          "✅ Google Auth success response. Dismissing browser and handling response."
        );
        WebBrowser.dismissBrowser();
        handleGoogleResponse(response);
      } else if (response.type === "error") {
        console.error("❌ Google Auth Error:", response.error);
        WebBrowser.dismissBrowser();
        setError(response.error?.message || "Google Sign-in failed");
        setLoading(false);
      } else if (response.type === "dismiss" || response.type === "cancel") {
        console.log("⚠️ User cancelled or dismissed Google Sign-In.");
        WebBrowser.dismissBrowser();
        setLoading(false);
      }
    }
  }, [response]);

  const handleGoogleResponse = async (response: any) => {
    console.log("🚀 handleGoogleResponse started.");
    try {
      setLoading(true);
      setError(null);

      console.log("🔑 Google Auth Response:", {
        type: response.type,
        hasAuthentication: !!response.authentication,
      });

      const { authentication } = response;

      if (!authentication?.accessToken) {
        console.error("🚫 No access token received from Google.");
        throw new Error("No access token received from Google");
      }

      console.log("📡 Fetching user info from Google with accessToken.");

      // Fetch user info from Google with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        console.warn("⏰ Google user info fetch timed out.");
        controller.abort();
      }, 10000); // 10s timeout

      const userInfoResponse = await fetch(
        "https://www.googleapis.com/oauth2/v2/userinfo",
        {
          headers: { Authorization: `Bearer ${authentication.accessToken}` },
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      if (!userInfoResponse.ok) {
        console.error(
          "❌ Failed to fetch user info from Google. Status:",
          userInfoResponse.status
        );
        throw new Error("Failed to fetch user info from Google");
      }

      const googleUser = await userInfoResponse.json();
      console.log("👤 Google User Info fetched:", {
        email: googleUser.email,
        name: googleUser.name,
      });

      console.log("🔐 Authenticating with backend using socialAuth.");

      // Authenticate with backend
      await socialAuth({
        provider: "google",
        providerId: googleUser.id,
        email: googleUser.email,
        name: googleUser.name,
        photoURL: googleUser.picture,
        accessToken: authentication.accessToken,
      });

      console.log(
        "✅ handleGoogleResponse: socialAuth completed successfully."
      );

      setUser({
        id: googleUser.id,
        email: googleUser.email,
        name: googleUser.name,
        displayName: googleUser.name,
        photoURL: googleUser.picture,
        givenName: googleUser.given_name,
        familyName: googleUser.family_name,
      });

      console.log(
        "✅ Google Auth successful - User logged in and state updated."
      );
    } catch (err: any) {
      console.error("❌ Error in handleGoogleResponse:", err);

      // Dismiss browser on error
      WebBrowser.dismissBrowser();

      // Better error messages
      let errorMessage = "Google Sign-in failed";
      if (err.name === "AbortError") {
        errorMessage = "Timeout: Cannot connect to Google";
      } else if (err.message.includes("network")) {
        errorMessage = "Network connection error";
      } else if (err.message) {
        errorMessage = err.message;
      }

      setError(errorMessage);
      setUser(null);
      console.log(
        "🚫 handleGoogleResponse finished with error. Loading set to false."
      );
    } finally {
      setLoading(false);
      console.log("🏁 handleGoogleResponse finished. Loading set to false.");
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

      console.log("🚀 Calling promptAsync() for Google Sign-In...");
      await promptAsync();
      console.log("🔍 signInWithGoogle: Response from promptAsync:", response);

      // Fallback: Force dismiss browser after 15 seconds if still open
      setTimeout(() => {
        console.log("⏰ Auto-dismissing browser (timeout)");
        WebBrowser.dismissBrowser();
      }, 15000);
    } catch (err: any) {
      console.error("❌ Error in signInWithGoogle:", err);
      WebBrowser.dismissBrowser();
      setError(err.message || "Cannot start Google Sign-in");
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
