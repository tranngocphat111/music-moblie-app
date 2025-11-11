import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  Alert,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AddToPlaylistModal } from "../playlist/AddToPlaylistModal";
import { API_URL } from "@/constants/Api";
import type { Song } from "@/types";

interface SongOptionsMenuProps {
  song: Song;
  userEmail: string;
  visible: boolean;
  onClose: () => void;
  onAddToQueue?: () => void;
  onPlayNext?: () => void;
}

export const SongOptionsMenu: React.FC<SongOptionsMenuProps> = ({
  song,
  userEmail,
  visible,
  onClose,
  onAddToQueue,
  onPlayNext,
}) => {
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const slideAnim = useRef(new Animated.Value(300)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      // Animate in
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 120,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Animate out
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 120,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 300,
          duration: 120,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const handleAddToPlaylist = () => {
    onClose();
    setShowPlaylistModal(true);
  };

  const handleAddToFavorites = async () => {
    try {
      const songData = {
        song_id: song.song_id,
        title: song.title,
        image_url: song.image_url,
        artist: song.artist.name,
        duration: song.duration,
        audio_url: song.audio_url,
      };

      const response = await fetch(`${API_URL}/users/${encodeURIComponent(userEmail)}/favorites`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(songData),
      });

      if (response.ok) {
        Alert.alert("Success", "Added to favorites!");
        onClose();
      } else {
        const error = await response.json();
        Alert.alert("Error", error.message || "Failed to add to favorites");
      }
    } catch (error) {
      console.error("Error adding to favorites:", error);
      Alert.alert("Error", "Failed to add to favorites");
    }
  };

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="none"
        onRequestClose={onClose}
      >
        <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
          <Pressable style={styles.overlayPressable} onPress={onClose} />
          <Animated.View 
            style={[
              styles.menuContainer,
              { transform: [{ translateY: slideAnim }] }
            ]}
          >
            {/* Song Info */}
            <View style={styles.songInfo}>
              <Text style={styles.songTitle} numberOfLines={1}>
                {song.title}
              </Text>
              <Text style={styles.songArtist} numberOfLines={1}>
                {song.artist?.name ?? "Unknown Artist"}
              </Text>
            </View>

            {/* Menu Options */}
            <View style={styles.menuOptions}>
              {onPlayNext && (
                <TouchableOpacity
                  style={styles.menuOption}
                  onPress={() => {
                    onPlayNext();
                    onClose();
                  }}
                >
                  <Ionicons name="play-skip-forward" size={24} color="#fff" />
                  <Text style={styles.menuOptionText}>Play Next</Text>
                </TouchableOpacity>
              )}

              {onAddToQueue && (
                <TouchableOpacity
                  style={styles.menuOption}
                  onPress={() => {
                    onAddToQueue();
                    onClose();
                  }}
                >
                  <Ionicons name="list" size={24} color="#fff" />
                  <Text style={styles.menuOptionText}>Add to Queue</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.menuOption}
                onPress={handleAddToFavorites}
              >
                <Ionicons name="heart-outline" size={24} color="#fff" />
                <Text style={styles.menuOptionText}>Add to Favorites</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuOption}
                onPress={handleAddToPlaylist}
              >
                <Ionicons name="add-circle-outline" size={24} color="#fff" />
                <Text style={styles.menuOptionText}>Add to Playlist</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.menuOption} onPress={onClose}>
                <Ionicons name="share-outline" size={24} color="#fff" />
                <Text style={styles.menuOptionText}>Share</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>

      {/* Playlist Modal */}
      <AddToPlaylistModal
        visible={showPlaylistModal}
        onClose={() => setShowPlaylistModal(false)}
        song={song}
        userEmail={userEmail}
      />
    </>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    justifyContent: "flex-end",
  },
  overlayPressable: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  menuContainer: {
    backgroundColor: "#282828",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 30,
  },
  songInfo: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#404040",
  },
  songTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 4,
  },
  songArtist: {
    fontSize: 14,
    color: "#b3b3b3",
  },
  menuOptions: {
    paddingVertical: 8,
  },
  menuOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  menuOptionText: {
    fontSize: 16,
    color: "#fff",
    marginLeft: 16,
  },
});
