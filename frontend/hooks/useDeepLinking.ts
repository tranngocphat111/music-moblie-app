import { useEffect } from "react";
import * as Linking from "expo-linking";
import { useRouter, useSegments } from "expo-router";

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
      const { hostname, path, queryParams } = Linking.parse(url);

      console.log("📝 Parsed deep link:", {
        hostname,
        path,
        queryParams,
      });

      // Handle different deep link paths
      if (hostname === "reset-password" || path === "reset-password") {
        const token = queryParams?.token as string;

        if (token) {
          console.log(
            "🔑 Reset password token received:",
            token.substring(0, 20) + "..."
          );

          // Navigate to forgot-password screen with token
          router.push({
            pathname: "/(auth)/forgot-password",
            params: { token },
          });
        } else {
          console.warn("⚠️ Reset password link missing token");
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
