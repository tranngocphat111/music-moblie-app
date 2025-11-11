import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AddToPlaylistModal } from "../playlist/AddToPlaylistModal";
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

  const handleAddToPlaylist = () => {
    onClose();
    setShowPlaylistModal(true);
  };

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={onClose}
      >
        <Pressable style={styles.overlay} onPress={onClose}>
          <View style={styles.menuContainer}>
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

            {/* Cancel Button */}
            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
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
  cancelButton: {
    marginTop: 8,
    marginHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: "#404040",
    borderRadius: 8,
    alignItems: "center",
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
});
