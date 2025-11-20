import { COLORS } from "@/constants/Colors";
import { useAudio } from "@/contexts/AudioContext";
import { useAuth } from "@/contexts/AuthContext";
import { useSongsCatalog } from "@/contexts/SongsCatalogContext";
import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import type { Song } from "@/types";
import {
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SongOptionsMenu } from "./SongOptionsMenu";
import SectionHeader from "./SectionHeader";

const styles = StyleSheet.create({
  sectionContainer: {
    marginBottom: 10,
  },
  songItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    padding: 8,
    borderRadius: 8,
  },
  selectedSongItem: {
    backgroundColor: "rgba(29, 185, 84, 0.15)",
    borderLeftWidth: 3,
    borderLeftColor: "#1DB954",
  },
  trendingBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#1DB954",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  trendingNumber: {
    fontSize: 12,
    fontWeight: "800",
    color: "#fff",
  },
  songImage: {
    width: 56,
    height: 56,
    borderRadius: 8,
    marginRight: 12,
  },
  songTextContainer: {
    flex: 1,
  },
  songTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.primaryText,
    marginBottom: 4,
  },
  songArtist: {
    fontSize: 14,
    color: COLORS.secondaryText,
  },
});

const TopTrending: React.FC = () => {
  const { songs } = useSongsCatalog();
  const audio = useAudio();
  const { user } = useAuth();
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);

  // Get top 5 trending songs (first 5 from catalog)
  const trendingSongs = songs.slice(0, 5);

  const handleOptionsPress = (song: Song, e: any) => {
    e.stopPropagation();
    if (!user || !user.email) {
      return;
    }
    setSelectedSong(song);
    setShowOptionsMenu(true);
  };

  if (trendingSongs.length === 0) {
    return null;
  }

  return (
    <View style={styles.sectionContainer}>
      <SectionHeader title="Top Trending" />

      {trendingSongs.map((item, index) => (
        <TouchableOpacity
          key={`trending-${item.song_id}-${index}`}
          style={[
            styles.songItem,
            audio.currentSong?.song_id === item.song_id && styles.selectedSongItem,
          ]}
          onPress={async () => {
            try {
              await audio.playSong(item, index, trendingSongs);
            } catch (e) {
              console.error("Failed to play song from TopTrending", e);
            }
          }}
        >
          <View style={styles.trendingBadge}>
            <Text style={styles.trendingNumber}>{index + 1}</Text>
          </View>
          <Image source={{ uri: item.image_url }} style={styles.songImage} />
          <View style={styles.songTextContainer}>
            <Text style={styles.songTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.songArtist}>
              {item.artist?.name ?? "Unknown Artist"}
            </Text>
          </View>
          <TouchableOpacity onPress={(e) => handleOptionsPress(item, e)}>
            <Feather
              name="more-horizontal"
              size={24}
              color={COLORS.primaryText}
            />
          </TouchableOpacity>
        </TouchableOpacity>
      ))}

      {selectedSong && (
        <SongOptionsMenu
          song={selectedSong}
          userEmail={user?.email || ""}
          visible={showOptionsMenu}
          onClose={() => setShowOptionsMenu(false)}
          onFavoriteChange={(isFavorite) => {
            // If this song is currently playing, the NowPlayingBar will reload
            // favorite status automatically when currentSong changes
            // No need to do anything here as NowPlayingBar listens to currentSong changes
          }}
        />
      )}
    </View>
  );
};

export default TopTrending;
