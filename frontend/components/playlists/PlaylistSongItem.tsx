import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface PlaylistSong {
  song_id: string;
  title: string;
  image_url: string;
  artist: string;
  duration: number;
  audio_url: string;
}

interface PlaylistSongItemProps {
  song: PlaylistSong;
  index: number;
  isCurrentSong: boolean;
  onPress: () => void;
  onRemove: (songId: string) => void;
}

const PlaylistSongItem: React.FC<PlaylistSongItemProps> = ({
  song,
  index,
  isCurrentSong,
  onPress,
  onRemove,
}) => {
  const imageUri = song.image_url && song.image_url.trim() !== "" ? song.image_url : null;
  
  // Format duration properly
  const minutes = Math.floor((song.duration || 0) / 60);
  const seconds = Math.floor((song.duration || 0) % 60);
  const formattedDuration = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  return (
    <TouchableOpacity 
      style={[
        styles.songItem,
        isCurrentSong && styles.selectedSongItem
      ]}
      onPress={onPress}
    >
      {imageUri ? (
        <Image 
          source={{ uri: imageUri }} 
          style={styles.songImage}
        />
      ) : (
        <View style={[styles.songImage, styles.songImagePlaceholder]}>
          <Ionicons name="musical-note" size={28} color="#1DB954" />
        </View>
      )}
      <View style={styles.songInfo}>
        <Text style={styles.songTitle} numberOfLines={1}>
          {song.title || "Unknown Song"}
        </Text>
        <Text style={styles.songArtist} numberOfLines={1}>
          {song.artist || "Unknown Artist"}
        </Text>
      </View>
      <View style={styles.songDuration}>
        <Text style={styles.durationText}>
          {formattedDuration}
        </Text>
      </View>
      <TouchableOpacity
        style={styles.removeButton}
        onPress={(e) => {
          e.stopPropagation();
          onRemove(song.song_id);
        }}
      >
        <Ionicons name="remove-circle-outline" size={24} color="#888" />
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  songItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#1a1a1a",
  },
  selectedSongItem: {
    backgroundColor: "rgba(29, 185, 84, 0.15)",
    borderLeftWidth: 3,
    borderLeftColor: "#1DB954",
  },
  songImage: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: "#282828",
  },
  songImagePlaceholder: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
  },
  songInfo: {
    flex: 1,
    marginLeft: 14,
  },
  songTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 4,
  },
  songArtist: {
    fontSize: 14,
    color: "#b3b3b3",
  },
  songDuration: {
    marginRight: 12,
  },
  durationText: {
    fontSize: 14,
    color: "#888",
    fontWeight: "500",
  },
  removeButton: {
    padding: 8,
  },
});

export default PlaylistSongItem;
