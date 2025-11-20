import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  TextInput,
  Animated,
  Easing,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { API_URL } from "@/constants/Api";
import { useAuth } from "@/contexts/AuthContext";
import { useAudio } from "@/contexts/AudioContext";
import { useSongsCatalog } from "@/contexts/SongsCatalogContext";
import type { Song } from "@/types";
import NowPlayingBar from "@/components/home/NowPlayingBar";
import TabBar from "@/components/home/TabBar";
import { COLORS } from "@/constants/Colors";

interface HistoryItem {
  song_id: number;
  title: string;
  artist: string;
  image_url: string;
  audio_url: string;
  duration: number;
  lyric: Array<{ time: number; text: string }>;
  listened_at: Date;
}

export default function HistoryScreen() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [filteredHistory, setFilteredHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const { user } = useAuth();
  const audio = useAudio();
  const { songsMap } = useSongsCatalog();
  
  const loadingRotation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (user?.email && Object.keys(songsMap).length > 0) {
      loadHistory();
    }
  }, [user?.email, songsMap]);

  // Loading rotation animation
  useEffect(() => {
    if (loading) {
      Animated.loop(
        Animated.timing(loadingRotation, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    } else {
      loadingRotation.setValue(0);
    }
  }, [loading]);

  useEffect(() => {
    // Filter history when search query changes
    if (searchQuery.trim() === "") {
      setFilteredHistory(history);
    } else {
      const filtered = history.filter((item) => {
        const query = searchQuery.toLowerCase();
        return (
          item.title.toLowerCase().includes(query) ||
          item.artist.toLowerCase().includes(query)
        );
      });
      setFilteredHistory(filtered);
    }
  }, [searchQuery, history]);

  const loadHistory = async () => {
    try {
      const response = await fetch(
        `${API_URL}/users/${encodeURIComponent(user!.email)}/history`
      );
      if (response.ok) {
        const data = await response.json();
        setHistory(data);
        setFilteredHistory(data);
      }
    } catch (error) {
      console.error("Error loading history:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = () => {
    Alert.alert(
      "Clear History",
      "Are you sure you want to clear all listening history?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            try {
              const response = await fetch(
                `${API_URL}/users/${encodeURIComponent(user!.email)}/history`,
                { method: "DELETE" }
              );
              if (response.ok) {
                setHistory([]);
                setFilteredHistory([]);
                setSearchQuery("");
                Alert.alert("Success", "History cleared!");
              }
            } catch (error) {
              console.error("Error clearing history:", error);
              Alert.alert("Error", "Failed to clear history");
            }
          },
        },
      ]
    );
  };

  const handlePlaySong = async (item: HistoryItem, index: number) => {
    const song: Song = {
      _id: String(item.song_id),
      song_id: item.song_id,
      title: item.title,
      image_url: item.image_url,
      artist: { artist_id: 0, name: item.artist },
      duration: item.duration,
      audio_url: item.audio_url,
      album: { album_id: 0, title: "", release_date: "" },
      lyric: item.lyric || [],
    };

    const allSongs: Song[] = history.map((h) => ({
      _id: String(h.song_id),
      song_id: h.song_id,
      title: h.title,
      image_url: h.image_url,
      artist: { artist_id: 0, name: h.artist },
      duration: h.duration,
      audio_url: h.audio_url,
      album: { album_id: 0, title: "", release_date: "" },
      lyric: h.lyric || [],
    }));

    await audio.playSong(song, index, allSongs);
  };

  const formatDate = (date: Date) => {
    const now = new Date();
    const listened = new Date(date);
    const diffMs = now.getTime() - listened.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return listened.toLocaleDateString();
  };

  const renderHistoryItem = ({ item, index }: { item: HistoryItem; index: number }) => {
    const isCurrentSong = audio.currentSong?.song_id === item.song_id;
    const imageUri = item.image_url?.trim() ? item.image_url : null;

    return (
      <TouchableOpacity
        style={[styles.historyItem, isCurrentSong && styles.selectedHistoryItem]}
        onPress={() => handlePlaySong(item, index)}
      >
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.songImage} />
        ) : (
          <View style={[styles.songImage, styles.songImagePlaceholder]}>
            <Ionicons name="musical-note" size={28} color="#666" />
          </View>
        )}

        <View style={styles.songInfo}>
          <Text style={styles.songTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <View style={styles.artistRow}>
            <Text style={styles.songArtist} numberOfLines={1}>
              {item.artist || "Unknown Artist"}
            </Text>
            <Text style={styles.dotSeparator}>•</Text>
            <Text style={styles.timeText}>{formatDate(item.listened_at)}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.moreButton}>
          <Feather name="more-horizontal" size={24} color={COLORS.primaryText} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const spin = loadingRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={['#1a1a1a', '#121212', '#0a0a0a']}
          style={styles.loadingContainer}
        >
          <Animated.View
            style={{
              transform: [{ rotate: spin }],
            }}
          >
            <View style={styles.loadingSpinner}>
              <Ionicons name="disc" size={60} color="#1DB954" />
            </View>
          </Animated.View>
          <Text style={styles.loadingText}>
            Loading history...
          </Text>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Listen History</Text>
          {history.length > 0 && (
            <TouchableOpacity onPress={handleClearHistory} style={styles.clearButton}>
              <Ionicons name="trash-outline" size={24} color="#ff4444" />
            </TouchableOpacity>
          )}
        </View>

        {/* Search Bar */}
        {history.length > 0 && (
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color="#888" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search in history..."
              placeholderTextColor="#888"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")} style={styles.clearSearchButton}>
                <Ionicons name="close-circle" size={20} color="#888" />
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Stats */}
        {filteredHistory.length > 0 && (
          <View style={styles.statsContainer}>
            <Ionicons name="time-outline" size={20} color="#1DB954" />
            <Text style={styles.statsText}>
              {searchQuery ? `${filteredHistory.length} result${filteredHistory.length !== 1 ? "s" : ""}` : `${history.length} song${history.length !== 1 ? "s" : ""} played`}
            </Text>
          </View>
        )}

        {/* History List */}
        {history.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="headset-outline" size={80} color="#444" />
            <Text style={styles.emptyTitle}>No History Yet</Text>
            <Text style={styles.emptySubtitle}>
              Songs you play will appear here
            </Text>
          </View>
        ) : filteredHistory.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={80} color="#444" />
            <Text style={styles.emptyTitle}>No Results Found</Text>
            <Text style={styles.emptySubtitle}>
              Try a different search term
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredHistory}
            renderItem={renderHistoryItem}
            keyExtractor={(item, index) => `history-${item.song_id}-${index}`}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}

        <View style={{ position: "absolute", bottom: 0, left: 0, right: 0 }}>
          <NowPlayingBar />
          <TabBar />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingSpinner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(29, 185, 84, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 10,
  },
  loadingText: {
    fontSize: 16,
    color: "#b3b3b3",
    fontWeight: "600",
    marginTop: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#282828",
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    flex: 1,
    textAlign: "center",
    marginRight: 28,
  },
  clearButton: {
    padding: 4,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#282828",
    borderRadius: 12,
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 12,
    height: 48,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#fff",
    paddingVertical: 8,
  },
  clearSearchButton: {
    padding: 4,
  },
  statsContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#1a1a1a",
  },
  statsText: {
    fontSize: 14,
    color: "#b3b3b3",
    fontWeight: "500",
  },
  listContent: {
    paddingBottom: 160,
  },
  historyItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#1a1a1a",
  },
  selectedHistoryItem: {
    backgroundColor: "rgba(29, 185, 84, 0.15)",
    borderLeftWidth: 3,
    borderLeftColor: "#1DB954",
  },
  songImage: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: "#282828",
    marginRight: 12,
  },
  songImagePlaceholder: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
  },
  songInfo: {
    flex: 1,
  },
  songTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 4,
  },
  artistRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  songArtist: {
    fontSize: 14,
    color: "#b3b3b3",
    flexShrink: 1,
  },
  dotSeparator: {
    fontSize: 14,
    color: "#666",
  },
  timeText: {
    fontSize: 12,
    color: "#888",
  },
  moreButton: {
    padding: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
    marginTop: 24,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: "#888",
    textAlign: "center",
  },
});
