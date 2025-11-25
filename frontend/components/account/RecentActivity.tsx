import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../contexts/AuthContext";
import { API_URL } from "../../constants/Api";

const { width } = Dimensions.get("window");
const ITEM_SIZE = (width - 60) / 3;

interface Song {
  song_id: string;
  title: string;
  artist: string;
  image_url?: string;
  listened_at?: string;
}

interface SongItemProps {
  item: Song;
  onPress?: (song: Song) => void;
}

const SongItem = ({ item, onPress }: SongItemProps) => (
  <TouchableOpacity
    style={styles.songItem}
    activeOpacity={0.8}
    onPress={() => onPress?.(item)}
  >
    <View style={styles.imageContainer}>
      <Image
        source={{
          uri:
            item.image_url ||
            "https://via.placeholder.com/200x200/1a1a1a/ffffff?text=No+Image",
        }}
        style={styles.songImage}
      />
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.7)"]}
        style={styles.imageGradient}
      />

      {/* Play button overlay */}
      <View style={styles.playOverlay}>
        <Ionicons name="play-circle" size={32} color="#1DB954" />
      </View>
    </View>

    <Text style={styles.songTitle} numberOfLines={1}>
      {item.title || "Unknown Title"}
    </Text>
    <Text style={styles.artistName} numberOfLines={1}>
      {item.artist || "Unknown Artist"}
    </Text>
  </TouchableOpacity>
);

export default function RecentActivity() {
  const { user } = useAuth();
  const [recentSongs, setRecentSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    console.log("🎵 RecentActivity - User:", user ? user.email : "No user");
    fetchRecentSongs();
  }, [user]);

  const fetchRecentSongs = async (isRefreshing = false) => {
    console.log("🎵 fetchRecentSongs - User email for fetch:", user?.email);
    if (!user?.email) {
      console.log("🎵 fetchRecentSongs - No user email, skipping fetch.");
      setLoading(false);
      return;
    }

    try {
      if (isRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await fetch(
        `${API_URL}/users/${encodeURIComponent(user.email)}/history?limit=6`
      );

      if (response.ok) {
        const data = await response.json();
        setRecentSongs(Array.isArray(data) ? data : []);
      } else {
        console.error("Failed to fetch recent songs:", response.status);
        setRecentSongs([]);
      }
    } catch (error) {
      console.error("Error fetching recent songs:", error);
      setRecentSongs([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    fetchRecentSongs(true);
  };

  const handleSongPress = (song: Song) => {
    // TODO: Navigate to song player or add to queue
    console.log("Play song:", song.title);
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#1DB954" />
        <Text style={styles.loadingText}>Loading history...</Text>
      </View>
    );
  }

  if (recentSongs.length === 0) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Ionicons
          name="musical-notes-outline"
          size={48}
          color="rgba(255,255,255,0.3)"
        />
        <Text style={styles.emptyText}>No listening history yet</Text>
        <Text style={styles.emptySubtext}>Start playing some music!</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.sectionTitle}>Recently Played</Text>
          <Text style={styles.sectionSubtitle}>
            {recentSongs.length} {recentSongs.length === 1 ? "song" : "songs"}
          </Text>
        </View>
        <TouchableOpacity style={styles.seeAllButton}>
          <Text style={styles.seeAllText}>See All</Text>
          <Ionicons name="chevron-forward" size={16} color="#1DB954" />
        </TouchableOpacity>
      </View>

      {/* Songs Grid */}
      <FlatList
        data={recentSongs}
        renderItem={({ item }) => (
          <SongItem item={item} onPress={handleSongPress} />
        )}
        keyExtractor={(item, index) => item.song_id || `song-${index}`}
        numColumns={3}
        scrollEnabled={false}
        columnWrapperStyle={styles.row}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#1DB954"
            colors={["#1DB954"]}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    marginTop: 24,
    marginBottom: 20,
  },
  centerContent: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.6)",
    fontWeight: "500",
  },
  emptyText: {
    marginTop: 12,
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.7)",
    fontWeight: "600",
  },
  emptySubtext: {
    marginTop: 4,
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.4)",
    fontWeight: "500",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.5)",
    fontWeight: "500",
  },
  seeAllButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  seeAllText: {
    fontSize: 14,
    color: "#1DB954",
    fontWeight: "600",
  },
  row: {
    justifyContent: "flex-start",
    marginBottom: 16,
    gap: 12, // Khoảng cách giữa các bài hát
  },
  songItem: {
    width: ITEM_SIZE,
  },
  imageContainer: {
    position: "relative",
    marginBottom: 8,
  },
  songImage: {
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    borderRadius: 10,
    backgroundColor: "rgba(30, 30, 30, 0.9)",
  },
  imageGradient: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "50%",
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
  },
  playOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    opacity: 0.9,
  },
  songTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 2,
  },
  artistName: {
    fontSize: 11,
    color: "rgba(255, 255, 255, 0.6)",
    fontWeight: "500",
  },
});
