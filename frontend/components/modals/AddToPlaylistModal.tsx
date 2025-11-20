import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { API_URL } from "@/constants/Api";
import type { Song } from "@/types";

interface Playlist {
  playlist_id: number;
  name: string;
  description?: string;
  image_url?: string;
  created_at: Date;
  songs: any[];
}

interface AddToPlaylistModalProps {
  visible: boolean;
  onClose: () => void;
  song: Song | null;
  userEmail: string;
}

export const AddToPlaylistModal: React.FC<AddToPlaylistModalProps> = ({
  visible,
  onClose,
  song,
  userEmail,
}) => {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [selectedPlaylists, setSelectedPlaylists] = useState<Set<number>>(new Set());
  const [initialPlaylists, setInitialPlaylists] = useState<Set<number>>(new Set());
  const [isFavorite, setIsFavorite] = useState(false);
  const [initialFavorite, setInitialFavorite] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    if (visible && song) {
      loadPlaylistsAndCheckStatus();
    }
  }, [visible, userEmail, song]);

  const loadPlaylistsAndCheckStatus = async () => {
    if (!userEmail || !song) {
      console.error("No userEmail or song provided");
      Alert.alert("Error", "Please login to manage playlists");
      return;
    }

    try {
      setLoading(true);
      const url = `${API_URL}/users/${encodeURIComponent(userEmail)}/playlists`;
      
      const response = await fetch(url);
      
      if (!response.ok) {
        const errorText = await response.text();
        
        // If getting HTML instead of JSON, show friendly message
        if (errorText.includes('<!DOCTYPE') || errorText.includes('<html')) {
          Alert.alert(
            "Feature Not Available", 
            "Playlist feature is being deployed. Please try again in a few minutes."
          );
          setPlaylists([]);
          return;
        }
        
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      const loadedPlaylists = Array.isArray(data) ? data : [];
      setPlaylists(loadedPlaylists);
      
      // Check which playlists already contain this song
      const playlistsWithSong = new Set<number>();
      loadedPlaylists.forEach((playlist) => {
        const hasSong = playlist.songs.some((s: any) => s.song_id === song.song_id);
        if (hasSong) {
          playlistsWithSong.add(playlist.playlist_id);
        }
      });
      setSelectedPlaylists(playlistsWithSong);
      setInitialPlaylists(playlistsWithSong);
      
      // Check if song is in favorites
      const favUrl = `${API_URL}/users/${encodeURIComponent(userEmail)}/favorites`;
      const favResponse = await fetch(favUrl);
      if (favResponse.ok) {
        const favorites = await favResponse.json();
        // Compare song_id as numbers to handle type mismatch
        const songIdNum = parseInt(String(song.song_id));
        const isInFavorites = Array.isArray(favorites) && favorites.some((s: any) => {
          if (!s || s.song_id === undefined || s.song_id === null) return false;
          const favSongId = s.song_id;
          const favSongIdNum = typeof favSongId === 'number' ? favSongId : parseInt(String(favSongId));
          if (isNaN(favSongIdNum)) return false;
          return favSongIdNum === songIdNum || String(favSongIdNum) === String(songIdNum);
        });
        setIsFavorite(isInFavorites);
        setInitialFavorite(isInFavorites);
      }
    } catch (error) {
      console.error("Error loading playlists:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      
      // Check if it's a JSON parse error
      if (errorMessage.includes('JSON Parse error')) {
        Alert.alert(
          "Feature Not Available",
          "Playlist feature is being deployed. Please check back soon!"
        );
      } else {
        Alert.alert("Error", `Failed to load playlists: ${errorMessage}`);
      }
      setPlaylists([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleFavorite = () => {
    // Only toggle state, don't call API yet
    setIsFavorite((prev) => !prev);
  };

  const togglePlaylistSelection = (playlistId: number) => {
    setSelectedPlaylists((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(playlistId)) {
        newSet.delete(playlistId);
      } else {
        newSet.add(playlistId);
      }
      return newSet;
    });
  };

  const addToSelectedPlaylists = async () => {
    if (!song) {
      return;
    }

    try {
      setIsAdding(true);
      const songData = {
        song_id: song.song_id,
        title: song.title,
        image_url: song.image_url,
        artist: song.artist.name,
        duration: song.duration,
        audio_url: song.audio_url,
      };

      // Find playlists to add (in selected but not in initial)
      const playlistsToAdd = Array.from(selectedPlaylists).filter(
        (id) => !initialPlaylists.has(id)
      );

      // Find playlists to remove (in initial but not in selected)
      const playlistsToRemove = Array.from(initialPlaylists).filter(
        (id) => !selectedPlaylists.has(id)
      );

      // Check if favorite status changed
      const favoriteChanged = isFavorite !== initialFavorite;

      // No changes at all
      if (playlistsToAdd.length === 0 && playlistsToRemove.length === 0 && !favoriteChanged) {
        onClose();
        return;
      }

      // Process favorite change first
      if (favoriteChanged) {
        try {
          if (isFavorite) {
            // Add to favorites
            await fetch(
              `${API_URL}/users/${encodeURIComponent(userEmail)}/favorites`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(songData),
              }
            );
          } else {
            // Remove from favorites
            await fetch(
              `${API_URL}/users/${encodeURIComponent(userEmail)}/favorites/${song.song_id}`,
              { method: "DELETE" }
            );
          }
        } catch (error) {
          console.error("Error updating favorite:", error);
        }
      }

      // Process removals first (sequentially to avoid race conditions)
      for (const playlistId of playlistsToRemove) {
        try {
          await fetch(
            `${API_URL}/users/${encodeURIComponent(userEmail)}/playlists/${playlistId}/songs/${song.song_id}`,
            {
              method: "DELETE",
            }
          );
        } catch (error) {
          console.error(`Error removing from playlist ${playlistId}:`, error);
        }
      }

      // Then process additions (sequentially to avoid race conditions)
      for (const playlistId of playlistsToAdd) {
        try {
          await fetch(`${API_URL}/users/${encodeURIComponent(userEmail)}/playlists/${playlistId}/songs`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(songData),
          });
        } catch (error) {
          console.error(`Error adding to playlist ${playlistId}:`, error);
        }
      }

      // Reload playlists to sync UI
      await loadPlaylistsAndCheckStatus();
      onClose();
    } catch (error) {
      console.error("Error updating playlists:", error);
    } finally {
      setIsAdding(false);
    }
  };

  const createPlaylist = async () => {
    const trimmedName = newPlaylistName.trim();
    if (!trimmedName) {
      Alert.alert("Error", "Please enter a playlist name");
      return;
    }

    // Check for duplicate name (case-insensitive) in current playlists
    const duplicate = playlists.find(
      (p) => p.name.toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      Alert.alert("Error", "Playlist name already exists");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/users/${encodeURIComponent(userEmail)}/playlists`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmedName, songs: [] }),
      });

      if (response.ok) {
        setNewPlaylistName("");
        setIsCreating(false);
        await loadPlaylistsAndCheckStatus();
      } else {
        const error = await response.json().catch(() => ({ message: "Failed to create playlist" }));
        Alert.alert("Error", error.message || "Failed to create playlist");
      }
    } catch (error) {
      console.error("Error creating playlist:", error);
      Alert.alert("Error", "Failed to create playlist");
    }
  };

  const filteredPlaylists = playlists.filter((playlist) =>
    playlist.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="chevron-down" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Save to Playlist</Text>
          <View style={styles.placeholder} />
        </View>

        {song && (
          <View style={styles.songInfo}>
            <Text style={styles.songTitle} numberOfLines={1}>
              {song.title}
            </Text>
            <Text style={styles.songArtist} numberOfLines={1}>
              {song.artist.name}
            </Text>
          </View>
        )}

        {song && (
          <TouchableOpacity 
            style={styles.favoriteButton} 
            onPress={toggleFavorite}
            activeOpacity={0.7}
          >
            <View style={[styles.favoriteIcon, isFavorite && styles.favoriteIconActive]}>
              <Ionicons 
                name={isFavorite ? "heart" : "heart-outline"} 
                size={24} 
                color={isFavorite ? "#fff" : "#1DB954"} 
              />
            </View>
            <Text style={styles.favoriteText}>
              {isFavorite ? "Remove from Favorites" : "Add to Favorites"}
            </Text>
          </TouchableOpacity>
        )}

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#888" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search playlists..."
            placeholderTextColor="#888"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        {/* Create Playlist */}

        {isCreating ? (
          <View style={styles.createForm}>
            <TextInput
              style={styles.createInput}
              placeholder="Playlist name"
              placeholderTextColor="#888"
              value={newPlaylistName}
              onChangeText={setNewPlaylistName}
              autoFocus
            />
            <View style={styles.createButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setIsCreating(false);
                  setNewPlaylistName("");
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.createButton} onPress={createPlaylist}>
                <Text style={styles.createButtonText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity style={styles.newPlaylistButton} onPress={() => setIsCreating(true)}>
            <View style={styles.newPlaylistIcon}>
              <Ionicons name="add" size={28} color="#1DB954" />
            </View>
            <Text style={styles.newPlaylistText}>Create New Playlist</Text>
          </TouchableOpacity>
        )}

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#1DB954" />
          </View>
        ) : (
          <FlatList
            data={filteredPlaylists}
            keyExtractor={(item) => item.playlist_id.toString()}
            renderItem={({ item }) => {
              const isSelected = selectedPlaylists.has(item.playlist_id);
              return (
                <TouchableOpacity
                  style={[styles.playlistItem, isSelected && styles.playlistItemSelected]}
                  onPress={() => togglePlaylistSelection(item.playlist_id)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                    {isSelected && <Ionicons name="checkmark" size={18} color="#fff" />}
                  </View>
                  <View style={styles.playlistInfo}>
                    <Text style={styles.playlistName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.playlistCount}>
                      {item.songs.length} {item.songs.length === 1 ? "song" : "songs"}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            }}
            ItemSeparatorComponent={() => <View style={styles.itemSeparator} />}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="musical-notes-outline" size={64} color="#444" />
                <Text style={styles.emptyText}>
                  {searchQuery ? "No playlists found" : "No playlists yet. Create one!"}
                </Text>
              </View>
            }
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}

        <View style={styles.bottomBar}>
          <Text style={styles.selectedCount}>
            {selectedPlaylists.size} selected
          </Text>
          <TouchableOpacity
            style={[styles.addButton, isAdding && styles.addButtonDisabled]}
            onPress={addToSelectedPlaylists}
            disabled={isAdding}
          >
            {isAdding ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.addButtonText}>Save</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#282828",
  },
  closeButton: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#fff" },
  placeholder: { width: 40 },
  songInfo: { paddingHorizontal: 16, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: "#282828" },
  songTitle: { fontSize: 16, fontWeight: "600", color: "#fff", marginBottom: 4 },
  songArtist: { fontSize: 14, color: "#888" },
  favoriteButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#282828",
  },
  favoriteIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#1a1a1a",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  favoriteIconActive: {
    backgroundColor: "#1DB954",
  },
  favoriteText: { flex: 1, fontSize: 16, fontWeight: "500", color: "#fff" },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: "#282828",
    borderRadius: 12,
    height: 48,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontSize: 16, color: "#fff" },
  newPlaylistButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#282828",
  },
  newPlaylistIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#1a1a1a",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  newPlaylistText: { flex: 1, fontSize: 16, fontWeight: "500", color: "#fff" },
  createForm: { paddingHorizontal: 16, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: "#282828" },
  createInput: {
    backgroundColor: "#282828",
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: "#fff",
    marginBottom: 12,
  },
  createButtons: { flexDirection: "row", justifyContent: "flex-end", gap: 12 },
  cancelButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, backgroundColor: "#282828" },
  cancelButtonText: { color: "#fff", fontSize: 14, fontWeight: "500" },
  createButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, backgroundColor: "#1DB954" },
  createButtonText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  playlistItem: { 
    flexDirection: "row", 
    alignItems: "center", 
    paddingHorizontal: 16, 
    paddingVertical: 16, 
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "transparent",
  },
  playlistItemSelected: { 
    backgroundColor: "rgba(29, 185, 84, 0.15)",
    borderColor: "rgba(29, 185, 84, 0.3)",
  },
  itemSeparator: {
    height: 0,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#666",
    marginRight: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  checkboxSelected: { 
    backgroundColor: "#1DB954", 
    borderColor: "#1DB954",
  },
  playlistInfo: { flex: 1 },
  playlistName: { fontSize: 16, fontWeight: "500", color: "#fff", marginBottom: 4 },
  playlistCount: { fontSize: 14, color: "#888" },
  loadingContainer: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 60 },
  emptyText: { fontSize: 16, color: "#888", marginTop: 16 },
  listContent: { flexGrow: 1, paddingBottom: 100, paddingTop: 8 },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: "#1a1a1a",
    borderTopWidth: 1,
    borderTopColor: "#282828",
  },
  selectedCount: { fontSize: 14, color: "#fff", fontWeight: "500" },
  addButton: {
    backgroundColor: "#1DB954",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    minWidth: 150,
    alignItems: "center",
  },
  addButtonDisabled: { opacity: 0.6 },
  addButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});

