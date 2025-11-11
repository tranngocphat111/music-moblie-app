import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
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
  const [isFavorite, setIsFavorite] = useState(false);
  const slideAnim = useRef(new Animated.Value(300)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Load favorite status when the small modal opens
  useEffect(() => {
    let mounted = true;
    const loadFavorite = async () => {
      if (!visible || !userEmail || !song) return;
      try {
        const res = await fetch(`${API_URL}/users/${encodeURIComponent(userEmail)}/favorites`);
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted) return;
        const exists = Array.isArray(data) && data.some((s: any) => s.song_id === song.song_id);
        setIsFavorite(Boolean(exists));
      } catch (err) {
        console.error("Failed to load favorite status", err);
      }
    };

    loadFavorite();
    return () => { mounted = false; };
  }, [visible, userEmail, song]);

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

  const handleToggleFavorite = async () => {
    if (!userEmail || !song) return;
    try {
      // Check current status via API (optimistic would be possible but keep sync)
      const favRes = await fetch(`${API_URL}/users/${encodeURIComponent(userEmail)}/favorites`);
      if (!favRes.ok) {
        // If we can't fetch, try to toggle by attempting POST then DELETE fallback
        // Build song payload
        const songData = {
          song_id: song.song_id,
          title: song.title,
          image_url: song.image_url,
          artist: song.artist?.name ?? (song.artist ?? "Unknown"),
          duration: song.duration,
          audio_url: song.audio_url,
        };
        const post = await fetch(`${API_URL}/users/${encodeURIComponent(userEmail)}/favorites`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(songData),
        });
        if (post.ok) {
          setIsFavorite(true);
          return;
        }
        // try delete
        await fetch(`${API_URL}/users/${encodeURIComponent(userEmail)}/favorites/${song.song_id}`, { method: "DELETE" });
        setIsFavorite(false);
        return;
      }

      const favData = await favRes.json();
      const exists = Array.isArray(favData) && favData.some((s: any) => s.song_id === song.song_id);

      if (exists) {
        // remove
        const del = await fetch(`${API_URL}/users/${encodeURIComponent(userEmail)}/favorites/${song.song_id}`, { method: "DELETE" });
        if (del.ok) setIsFavorite(false);
      } else {
        // add
        const songData = {
          song_id: song.song_id,
          title: song.title,
          image_url: song.image_url,
          artist: song.artist?.name ?? (song.artist ?? "Unknown"),
          duration: song.duration,
          audio_url: song.audio_url,
        };
        const post = await fetch(`${API_URL}/users/${encodeURIComponent(userEmail)}/favorites`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(songData),
        });
        if (post.ok) setIsFavorite(true);
      }
    } catch (err) {
      console.error("Failed to toggle favorite", err);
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
                onPress={handleToggleFavorite}
              >
                <Ionicons name={isFavorite ? "heart" : "heart-outline"} size={24} color={isFavorite ? "#1DB954" : "#fff"} />
                <Text style={styles.menuOptionText}>{isFavorite ? "Remove from Favorites" : "Add to Favorites"}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuOption}
                onPress={handleAddToPlaylist}
              >
                <Ionicons name="folder-outline" size={24} color="#fff" />
                <Text style={styles.menuOptionText}>Save to Library</Text>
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
