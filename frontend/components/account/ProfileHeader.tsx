import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "expo-router";

// Avatar mặc định đẹp hơn với gradient và icon
const DEFAULT_AVATAR_URI =
  "https://api.dicebear.com/7.x/personas/svg?seed=MusicLover&backgroundColor=1db954&clothingColor=ffffff&hairColor=000000";

const { width } = Dimensions.get("window");

export default function ProfileHeader() {
  const { user } = useAuth();
  const router = useRouter();
  const [imageError, setImageError] = useState(false);

  // Reset imageError when avatar_url changes
  useEffect(() => {
    setImageError(false);
  }, [user?.avatar_url]);

  // Avatar mặc định: ảnh đẹp với gradient background
  const avatarUrl =
    !imageError && user?.avatar_url ? user.avatar_url : DEFAULT_AVATAR_URI;
  const username = user?.username || "Music Lover";
  const email = user?.email || "user@musicapp.com";

  const handleSettingsPress = () => {
    router.push("/(account)/settings");
  };

  return (
    <View style={styles.headerContainer}>
      {/* Settings Icon */}
      <View style={styles.topBar}>
        <Text style={styles.title}>Profile</Text>
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={handleSettingsPress}
        >
          <Ionicons name="settings-outline" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Profile Card with Glassmorphism */}
      <View style={styles.profileCard}>
        {/* Background gradient for card */}
        <LinearGradient
          colors={["rgba(30, 215, 96, 0.15)", "rgba(29, 185, 84, 0.05)"]}
          style={styles.cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />

        {/* Avatar with glow effect */}
        <View style={styles.avatarContainer}>
          <LinearGradient
            colors={["#1DB954", "#1ed760"]}
            style={styles.avatarGlow}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />
          {!imageError && avatarUrl ? (
            <Image
              source={{ uri: avatarUrl }}
              style={styles.avatar}
              onError={() => setImageError(true)}
            />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={50} color="#1DB954" />
            </View>
          )}
        </View>

        {/* User Info */}
        <Text style={styles.username}>{username}</Text>
        <Text style={styles.email}>{email}</Text>

        {/* Member Since */}
        <View style={styles.memberSince}>
          <Ionicons
            name="calendar-outline"
            size={14}
            color="rgba(255,255,255,0.5)"
          />
          <Text style={styles.memberText}>Member since 2024</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    marginBottom: 20,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#fff",
  },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    justifyContent: "center",
    alignItems: "center",
  },
  profileCard: {
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    backgroundColor: "rgba(30, 30, 30, 0.9)",
    overflow: "hidden",
  },
  cardGradient: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  avatarContainer: {
    position: "relative",
    marginBottom: 14,
  },
  avatarGlow: {
    position: "absolute",
    width: 100,
    height: 100,
    borderRadius: 50,
    top: -5,
    left: -5,
    opacity: 0.2,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2.5,
    borderColor: "#1DB954",
    backgroundColor: "rgba(29, 185, 84, 0.1)", // Fallback background
  },
  avatarPlaceholder: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2.5,
    borderColor: "#1DB954",
    backgroundColor: "rgba(29, 185, 84, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  username: {
    fontSize: 24,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.6)",
    marginBottom: 10,
  },
  memberSince: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 10,
  },
  memberText: {
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.6)",
    fontWeight: "500",
  },
});
