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
  const [initialIsFavorite, setInitialIsFavorite] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    if (visible && song) {
      loadPlaylistsAndFavorites();
    }
  }, [visible, userEmail, song]);

  const loadPlaylistsAndFavorites = async () => {
    if (!userEmail || !song) {
      console.error("No userEmail or song provided");
      Alert.alert("Error", "Please login to manage playlists");
      return;
    }

    try {
      setLoading(true);
      
      // Load playlists
      const playlistsUrl = `${API_URL}/users/${encodeURIComponent(userEmail)}/playlists`;
      console.log("Loading playlists from:", playlistsUrl);
      
      const playlistsResponse = await fetch(playlistsUrl);
      console.log("Playlists response status:", playlistsResponse.status);
      
      if (!playlistsResponse.ok) {
        const errorText = await playlistsResponse.text();
        console.error("Error response:", errorText);
        
        if (errorText.includes('<!DOCTYPE') || errorText.includes('<html')) {
          Alert.alert(
            "Feature Not Available", 
            "Playlist feature is being deployed. Please try again in a few minutes."
          );
          setPlaylists([]);
          return;
        }
        
        throw new Error(`HTTP error! status: ${playlistsResponse.status}`);
      }
      
      const playlistsData = await playlistsResponse.json();
      console.log("Playlists loaded:", playlistsData);
      const loadedPlaylists = Array.isArray(playlistsData) ? playlistsData : [];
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
      
      // Load favorites
      const favoritesUrl = `${API_URL}/users/${encodeURIComponent(userEmail)}/favorites`;
      console.log("Loading favorites from:", favoritesUrl);
      
      const favoritesResponse = await fetch(favoritesUrl);
      if (favoritesResponse.ok) {
        const favoritesData = await favoritesResponse.json();
        const isFav = favoritesData.some((s: any) => s.song_id === song.song_id);
        setIsFavorite(isFav);
        setInitialIsFavorite(isFav);
      }
    } catch (error) {
      console.error("Error loading playlists and favorites:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      
      if (errorMessage.includes('JSON Parse error')) {
        Alert.alert(
          "Feature Not Available",
          "Playlist feature is being deployed. Please check back soon!"
        );
      } else {
        Alert.alert("Error", `Failed to load data: ${errorMessage}`);
      }
      setPlaylists([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleFavorite = () => {
    setIsFavorite(!isFavorite);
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
    if (!song) return;

    try {
      setIsAdding(true);
      
      // Determine which playlists to add to and remove from
      const playlistIdsToAdd: number[] = [];
      const playlistIdsToRemove: number[] = [];
      
      selectedPlaylists.forEach((id) => {
        if (!initialPlaylists.has(id)) {
          playlistIdsToAdd.push(id);
        }
      });
      
      initialPlaylists.forEach((id) => {
        if (!selectedPlaylists.has(id)) {
          playlistIdsToRemove.push(id);
        }
      });
      
      // Handle favorites
      if (isFavorite !== initialIsFavorite) {
        const songData = {
          song_id: song.song_id,
          title: song.title,
          image_url: song.image_url,
          artist: song.artist.name,
          duration: song.duration,
          audio_url: song.audio_url,
        };
        
        if (isFavorite) {
          // Add to favorites
          await fetch(`${API_URL}/users/${encodeURIComponent(userEmail)}/favorites`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(songData),
          });
        } else {
          // Remove from favorites
          await fetch(`${API_URL}/users/${encodeURIComponent(userEmail)}/favorites/${song.song_id}`, {
            method: "DELETE",
          });
        }
      }
      
      // Batch update playlists if there are changes
      if (playlistIdsToAdd.length > 0 || playlistIdsToRemove.length > 0) {
        const songData = {
          song_id: song.song_id,
          title: song.title,
          image_url: song.image_url,
          artist: song.artist.name,
          duration: song.duration,
          audio_url: song.audio_url,
        };
        
        const response = await fetch(`${API_URL}/users/${encodeURIComponent(userEmail)}/playlists/batch-update`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            playlistIdsToAdd,
            playlistIdsToRemove,
            song: songData,
          }),
        });
        
        if (!response.ok) {
          throw new Error("Failed to update playlists");
        }
      }
      
      Alert.alert("Success", "Changes saved successfully!");
      onClose();
    } catch (error) {
      console.error("Error saving changes:", error);
      Alert.alert("Error", "Failed to save changes");
    } finally {
      setIsAdding(false);
    }
  };

  const createPlaylist = async () => {
    if (!newPlaylistName.trim()) {
      Alert.alert("Error", "Please enter a playlist name");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/users/${encodeURIComponent(userEmail)}/playlists`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newPlaylistName, songs: [] }),
      });

      if (response.ok) {
        Alert.alert("Success", "Playlist created!");
        setNewPlaylistName("");
        setIsCreating(false);
        loadPlaylistsAndFavorites();
      } else {
        const error = await response.json();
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
          <Text style={styles.headerTitle}>Add to Playlist</Text>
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
          <TouchableOpacity style={styles.favoriteButton} onPress={toggleFavorite}>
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
            <View style={[styles.checkbox, isFavorite && styles.checkboxSelected]}>
              {isFavorite && <Ionicons name="checkmark" size={18} color="#fff" />}
            </View>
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
                >
                  <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                    {isSelected && <Ionicons name="checkmark" size={18} color="#fff" />}
                  </View>
                  <View style={styles.playlistIcon}>
                    <Ionicons name="musical-notes" size={24} color="#1DB954" />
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
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="musical-notes-outline" size={64} color="#444" />
                <Text style={styles.emptyText}>
                  {searchQuery ? "No playlists found" : "No playlists yet. Create one!"}
                </Text>
              </View>
            }
            contentContainerStyle={styles.listContent}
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
              <Text style={styles.addButtonText}>Lưu</Text>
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
  songInfo: { padding: 16, borderBottomWidth: 1, borderBottomColor: "#282828" },
  songTitle: { fontSize: 16, fontWeight: "600", color: "#fff", marginBottom: 4 },
  songArtist: { fontSize: 14, color: "#888" },
  favoriteButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#282828",
  },
  favoriteIcon: {
    width: 48,
    height: 48,
    borderRadius: 8,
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
    margin: 16,
    paddingHorizontal: 12,
    backgroundColor: "#282828",
    borderRadius: 8,
    height: 48,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontSize: 16, color: "#fff" },
  newPlaylistButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#282828",
  },
  newPlaylistIcon: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: "#1a1a1a",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  newPlaylistText: { flex: 1, fontSize: 16, fontWeight: "500", color: "#fff" },
  createForm: { padding: 16, borderBottomWidth: 1, borderBottomColor: "#282828" },
  createInput: {
    backgroundColor: "#282828",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: "#fff",
    marginBottom: 12,
  },
  createButtons: { flexDirection: "row", justifyContent: "flex-end", gap: 12 },
  cancelButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, backgroundColor: "#282828" },
  cancelButtonText: { color: "#fff", fontSize: 14, fontWeight: "500" },
  createButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, backgroundColor: "#1DB954" },
  createButtonText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  playlistItem: { flexDirection: "row", alignItems: "center", padding: 16, marginHorizontal: 16, borderRadius: 8 },
  playlistItemSelected: { backgroundColor: "rgba(29, 185, 84, 0.1)" },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: "#888",
    marginRight: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxSelected: { backgroundColor: "#1DB954", borderColor: "#1DB954" },
  playlistIcon: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: "#1a1a1a",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  playlistInfo: { flex: 1 },
  playlistName: { fontSize: 16, fontWeight: "500", color: "#fff", marginBottom: 4 },
  playlistCount: { fontSize: 14, color: "#888" },
  loadingContainer: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 60 },
  emptyText: { fontSize: 16, color: "#888", marginTop: 16 },
  listContent: { flexGrow: 1, paddingBottom: 100 },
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
