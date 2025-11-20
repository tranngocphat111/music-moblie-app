import React, { useRef, useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "../../contexts/AuthContext";
import { API_URL } from "../../constants/Api";

interface StatItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  label: string;
  color: string;
  delay?: number;
  isLoading?: boolean;
  onPress?: () => void;
}

const StatItem = ({
  icon,
  value,
  label,
  color,
  delay = 0,
  isLoading = false,
  onPress,
}: StatItemProps) => {
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        delay,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        delay,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.statItem,
        { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPress}
        disabled={!onPress}
      >
        <View style={styles.statCard}>
          <View
            style={[styles.iconContainer, { backgroundColor: color + "20" }]}
          >
            <Ionicons name={icon} size={24} color={color} />
          </View>
          {isLoading ? (
            <ActivityIndicator
              size="small"
              color={color}
              style={{ marginVertical: 8 }}
            />
          ) : (
            <Text style={styles.statValue}>{value}</Text>
          )}
          <Text style={styles.statLabel}>{label}</Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

export default function ProfileStats() {
  const router = useRouter();
  const { user } = useAuth();
  const [stats, setStats] = useState({
    playlists: 0,
    favorites: 0,
    history: 0,
    albums: 0,
    downloads: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserStats();
  }, [user]);

  const fetchUserStats = async () => {
    if (!user?.email) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      console.log("=== ProfileStats Debug ===");
      console.log("User email:", user.email);
      console.log(
        "Fetching URL:",
        `${API_URL}/users/${encodeURIComponent(user.email)}/playlists`
      );

      // Fetch data from all endpoints in parallel
      // Note: Backend uses email as user identifier for these endpoints
      const [playlistsRes, favoritesRes, historyRes] = await Promise.all([
        fetch(
          `${API_URL}/users/${encodeURIComponent(user.email)}/playlists`
        ).catch(() => null),
        fetch(
          `${API_URL}/users/${encodeURIComponent(user.email)}/favorites`
        ).catch(() => null),
        fetch(
          `${API_URL}/users/${encodeURIComponent(user.email)}/history`
        ).catch(() => null),
      ]);

      const playlists = playlistsRes?.ok ? await playlistsRes.json() : [];
      const favorites = favoritesRes?.ok ? await favoritesRes.json() : [];
      const history = historyRes?.ok ? await historyRes.json() : [];

      console.log("Playlists response:", playlists);
      console.log("Playlists status:", playlistsRes?.status);
      console.log("Favorites response:", favorites);
      console.log("History response:", history);

      setStats({
        playlists: Array.isArray(playlists) ? playlists.length : 0,
        favorites: Array.isArray(favorites) ? favorites.length : 0,
        history: Array.isArray(history) ? history.length : 0,
        albums: 0, // TODO: Implement albums endpoint
        downloads: 0, // TODO: Implement downloads endpoint
      });
    } catch (error) {
      console.error("Error fetching user stats:", error);
      setStats({
        playlists: 0,
        favorites: 0,
        history: 0,
        albums: 0,
        downloads: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1).replace(/\.0$/, "") + "K";
    }
    return num.toString();
  };

  return (
    <View style={styles.container}>
      {/* Row 1 */}
      <View style={styles.statsGrid}>
        <StatItem
          icon="time"
          value={formatNumber(stats.history)}
          label="History"
          color="#4FC3F7"
          delay={0}
          isLoading={loading}
          onPress={() => router.push("/history" as any)}
        />
        <StatItem
          icon="list"
          value={formatNumber(stats.playlists)}
          label="Playlists"
          color="#1DB954"
          delay={50}
          isLoading={loading}
          onPress={() => router.push("/playlists" as any)}
        />
        <StatItem
          icon="albums"
          value={formatNumber(stats.albums)}
          label="Albums"
          color="#FF6B6B"
          delay={100}
          isLoading={loading}
        />
      </View>

      {/* Row 2 */}
      <View style={styles.statsGrid}>
        <StatItem
          icon="heart"
          value={formatNumber(stats.favorites)}
          label="Liked"
          color="#F06292"
          delay={150}
          isLoading={loading}
          onPress={() => router.push("/playlists?tab=favorites" as any)}
        />
        <StatItem
          icon="download"
          value={formatNumber(stats.downloads)}
          label="Downloads"
          color="#9575CD"
          delay={200}
          isLoading={loading}
        />
        <View style={styles.statItem} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 30,
  },
  statsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 10,
  },
  statItem: {
    flex: 1,
  },
  statCard: {
    backgroundColor: "rgba(30, 30, 30, 0.95)",
    borderRadius: 16,
    padding: 18,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  statValue: {
    fontSize: 22,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.7)",
    fontWeight: "500",
  },
});
