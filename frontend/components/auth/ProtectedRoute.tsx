/**
 * Protected Route Component
 *
 * Wrapper component that protects routes requiring authentication
 * Redirects to sign-in if user is not authenticated
 */

import React, { useEffect } from "react";
import { useRouter, useSegments } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { View, ActivityIndicator, StyleSheet } from "react-native";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    console.log("🛡️ ProtectedRoute - isAuthenticated:", isAuthenticated, "isLoading:", isLoading, "segments:", segments);
    if (isLoading) {
      console.log("🛡️ ProtectedRoute - Still loading, returning.");
      return;
    }

    const inAuthGroup = segments[0] === "(auth)";
    console.log("🛡️ ProtectedRoute - inAuthGroup:", inAuthGroup);

    if (!isAuthenticated && !inAuthGroup) {
      // User is not authenticated and trying to access protected route
      console.log("🔒 Protected route - redirecting to sign-in");
      router.replace("/(auth)/sign-in");
    } else if (isAuthenticated && inAuthGroup) {
      // User is authenticated but in auth routes, redirect to home
      console.log("✅ Authenticated - redirecting to home");
      router.replace("/home/home-screen");
    }
  }, [isAuthenticated, isLoading, segments]);

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#1DB954" />
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0a0a0a",
  },
});
