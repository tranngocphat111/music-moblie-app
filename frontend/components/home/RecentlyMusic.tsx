import { COLORS } from "@/constants/Colors";
import { useAudio } from "@/contexts/AudioContext";
import { useAuth } from "@/contexts/AuthContext";
import { useSongsCatalog } from "@/contexts/SongsCatalogContext";
import { API_URL } from "@/constants/Api";
import { Feather } from "@expo/vector-icons";
import { useState, useEffect } from "react";
import { router } from "expo-router";
import type { Song } from "@/types";
import {
    ActivityIndicator,
    Alert,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SongOptionsMenu } from "./SongOptionsMenu";
import SectionHeader from "./SectionHeader";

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

const styles = StyleSheet.create({
  sectionContainer: {
    marginBottom: 10,
  },
  errorText: {
    color: COLORS.error,
    textAlign: "center",
    fontSize: 16,
    marginVertical: 20,
  },
  songItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    padding: 8,
    borderRadius: 8,
  },
  selectedSongItem: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  songIndex: {
    fontSize: 16,
    color: COLORS.secondaryText,
    width: 30,
  },
  songImage: {
    width: 40,
    height: 40,
    borderRadius: 8,
    marginRight: 12,
  },
  songTextContainer: {
    flex: 1,
    marginRight: 12,
  },
  songTitle: {
    fontSize: 16,
    color: COLORS.primaryText,
    fontWeight: "500",
  },
  songArtist: {
    fontSize: 14,
    color: COLORS.secondaryText,
  },
});

const RecentlyMusic: React.FC = () => {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const audio = useAudio();
  const { user } = useAuth();
  const { songsMap } = useSongsCatalog();
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);

  useEffect(() => {
    if (user?.email && Object.keys(songsMap).length > 0) {
      loadRecentHistory();
    }
  }, [user?.email, songsMap]);

  const loadRecentHistory = async () => {
    try {
      console.log("📚 Loading recent history for:", user!.email);
      const url = `${API_URL}/users/${encodeURIComponent(user!.email)}/history?limit=5`;
      console.log("📍 URL:", url);
      
      const response = await fetch(url);
      console.log("📡 Response status:", response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log("✅ History loaded:", data.length, "items");
        
        // Check if data is array and has items
        if (Array.isArray(data) && data.length > 0) {
          console.log("📝 First item:", JSON.stringify(data[0], null, 2));
          setHistory(data);
        } else {
          console.log("ℹ️ No history found for new user");
          setHistory([]);
        }
      } else {
        const errorText = await response.text();
        console.error("❌ Error response:", errorText);
        // Set empty history for new users
        setHistory([]);
      }
    } catch (error) {
      console.error("💥 Error loading recent history:", error);
      setHistory([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOptionsPress = (song: Song, e: any) => {
    e.stopPropagation();
    if (!user || !user.email) {
      Alert.alert("Login Required", "Please login to use playlist features");
      return;
    }
    setSelectedSong(song);
    setShowOptionsMenu(true);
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

  if (isLoading) {
    return (
      <View style={styles.sectionContainer}>
        <SectionHeader title="Recently Music" onViewAll={() => router.push("/history/index")} />
        <ActivityIndicator
          size="large"
          color={COLORS.accent}
          style={{ marginVertical: 20 }}
        />
      </View>
    );
  }

  if (history.length === 0) {
    return null; // Don't show section if no history
  }

  return (
    <View style={styles.sectionContainer}>
      <SectionHeader title="Recently Music" onViewAll={() => router.push("/history/index")} />

      {history.map((item, index) => {
        return (
          <TouchableOpacity
            key={`history-${item.song_id}-${index}`}
            style={[
              styles.songItem,
              audio.currentSong?.song_id === item.song_id && styles.selectedSongItem,
            ]}
            onPress={() => handlePlaySong(item, index)}
          >
            <Text style={styles.songIndex}>{`${index + 1}`}</Text>
            <Image source={{ uri: item.image_url }} style={styles.songImage} />
            <View style={styles.songTextContainer}>
              <Text style={styles.songTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.songArtist}>
                {item.artist || "Unknown Artist"}
              </Text>
            </View>
            <TouchableOpacity onPress={(e) => {
              e.stopPropagation();
              const catalogSong = songsMap[String(item.song_id)];
              if (catalogSong) {
                handleOptionsPress({
                  _id: String(item.song_id),
                  song_id: item.song_id,
                  title: item.title,
                  image_url: item.image_url,
                  artist: { artist_id: 0, name: item.artist },
                  duration: item.duration,
                  audio_url: item.audio_url,
                  album: { album_id: 0, title: "", release_date: "" },
                  lyric: catalogSong?.lyric || [],
                }, e);
              }
            }}>
              <Feather
                name="more-horizontal"
                size={24}
                color={COLORS.primaryText}
              />
            </TouchableOpacity>
          </TouchableOpacity>
        );
      })}

      {selectedSong && (
        <SongOptionsMenu
          song={selectedSong}
          userEmail={user?.email || ""}
          visible={showOptionsMenu}
          onClose={() => setShowOptionsMenu(false)}
        />
      )}
    </View>
  );
};

export default RecentlyMusic;
