/**
 * withAuth HOC (Higher-Order Component)
 *
 * HOC that wraps a component to protect it with authentication
 * Usage: export default withAuth(YourComponent);
 */

import React from "react";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { View, ActivityIndicator, StyleSheet, Text } from "react-native";

export function withAuth<P extends object>(
  Component: React.ComponentType<P>
): React.FC<P> {
  return function AuthenticatedComponent(props: P) {
    const { isAuthenticated, isLoading, user } = useAuth();
    const router = useRouter();

    React.useEffect(() => {
      if (!isLoading && !isAuthenticated) {
        console.log("🔒 Not authenticated - redirecting to sign-in");
        router.replace("/(auth)/sign-in");
      }
    }, [isAuthenticated, isLoading]);

    if (isLoading) {
      return (
        <View style={styles.container}>
          <ActivityIndicator size="large" color="#1DB954" />
          <Text style={styles.text}>Đang kiểm tra xác thực...</Text>
        </View>
      );
    }

    if (!isAuthenticated) {
      return (
        <View style={styles.container}>
          <ActivityIndicator size="large" color="#1DB954" />
          <Text style={styles.text}>Đang chuyển hướng...</Text>
        </View>
      );
    }

    return <Component {...props} />;
  };
}

/**
 * withOptionalAuth HOC
 *
 * Allows access to the component with or without authentication
 * But provides auth state if available
 */
export function withOptionalAuth<P extends object>(
  Component: React.ComponentType<P & { isAuthenticated: boolean; user: any }>
): React.FC<P> {
  return function OptionalAuthComponent(props: P) {
    const { isAuthenticated, user, isLoading } = useAuth();

    if (isLoading) {
      return (
        <View style={styles.container}>
          <ActivityIndicator size="large" color="#1DB954" />
        </View>
      );
    }

    return (
      <Component {...props} isAuthenticated={isAuthenticated} user={user} />
    );
  };
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0a0a0a",
  },
  text: {
    color: "#fff",
    marginTop: 16,
    fontSize: 16,
  },
});
