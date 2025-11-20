import { useEffect } from "react";
import * as Linking from "expo-linking";
import { useRouter, useSegments } from "expo-router";
import { Alert } from "react-native";

export const useDeepLinking = () => {
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    // Handle initial URL when app is opened from closed state
    const getInitialURL = async () => {
      const initialUrl = await Linking.getInitialURL();
      if (initialUrl) {
        console.log("🔗 Initial URL:", initialUrl);
        handleDeepLink(initialUrl);
      }
    };

    getInitialURL();

    // Handle URL when app is in background/foreground
    const subscription = Linking.addEventListener("url", ({ url }) => {
      console.log("🔗 Deep link received:", url);
      handleDeepLink(url);
    });

    return () => {
      subscription.remove();
    };
  }, []);

  const handleDeepLink = (url: string) => {
    try {
      console.log("🔗 RAW URL:", url);

      const { hostname, path, queryParams } = Linking.parse(url);

      console.log("📝 Parsed deep link:", {
        hostname,
        path,
        queryParams,
        fullUrl: url,
      });

      // Handle different deep link paths
      if (hostname === "reset-password" || path === "reset-password") {
        const token = queryParams?.token as string;

        console.log("🎯 Reset password handler triggered");
        console.log("🔑 Token value:", token);

        if (token) {
          console.log(
            "✅ Token found, navigating to forgot-password screen..."
          );

          // Use setTimeout to ensure navigation happens after current render
          setTimeout(() => {
            router.push({
              pathname: "/(auth)/forgot-password",
              params: { token },
            });
          }, 100);
        } else {
          console.warn("⚠️ Reset password link missing token");
          Alert.alert("Lỗi", "Link reset password không hợp lệ (thiếu token)");
        }
      }
      // Add more deep link handlers here
      // Example: notifications, playlists, songs, etc.
      else if (hostname === "playlist" || path === "playlist") {
        const playlistId = queryParams?.id as string;
        if (playlistId) {
          router.push(`/playlists/${playlistId}` as any);
        }
      } else if (hostname === "song" || path === "song") {
        const songId = queryParams?.id as string;
        if (songId) {
          router.push(`/songs/${songId}` as any);
        }
      } else {
        console.log("ℹ️ Unhandled deep link:", url);
      }
    } catch (error) {
      console.error("❌ Error parsing deep link:", error);
    }
  };

  return {
    handleDeepLink,
  };
};
