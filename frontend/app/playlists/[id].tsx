import React, { useState, useEffect } from "react";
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
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { API_URL } from "@/constants/Api";
import { useAuth } from "@/contexts/AuthContext";
import { useAudio } from "@/contexts/AudioContext";
import { useSongsCatalog } from "@/contexts/SongsCatalogContext";
import type { Song } from "@/types";
import TabBar from "@/components/home/TabBar";
import NowPlayingBar from "@/components/home/NowPlayingBar";

interface PlaylistSong {
  song_id: string;
  title: string;
  image_url: string;
  artist: string;
  duration: number;
  audio_url: string;
}

interface Playlist {
  playlist_id: number;
  name: string;
  description?: string;
  image_url?: string;
  songs: PlaylistSong[];
}

export default function PlaylistDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [editName, setEditName] = useState("");
  const { user } = useAuth();
  const audio = useAudio();
  const { songsMap } = useSongsCatalog(); // Use shared catalog context

  useEffect(() => {
    if (user?.email && Object.keys(songsMap).length > 0) {
      loadPlaylist();
    }
  }, [id, user?.email, songsMap]);

  const enrichSongWithCatalog = (songEntry: any): PlaylistSong => {
    // Try to find song_id from various possible fields
    const songIdCandidate = songEntry?.song_id ?? songEntry?.songId ?? songEntry?._id ?? songEntry?.id;
    const normalizedId = songIdCandidate != null ? String(songIdCandidate) : null;
    const catalogSong = normalizedId ? songsMap[normalizedId] : undefined;

    console.log("Enriching song ID:", normalizedId, "Found in catalog:", !!catalogSong);

    // Extract artist name from catalog
    const catalogArtist = catalogSong?.artist
      ? typeof catalogSong.artist === "string"
        ? catalogSong.artist
        : catalogSong.artist?.name
      : undefined;

    // Determine final artist name
    const artistName = (() => {
      if (typeof songEntry?.artist === "string" && songEntry.artist.trim().length > 0) {
        return songEntry.artist;
      }
      if (songEntry?.artist && typeof songEntry.artist === "object" && songEntry.artist?.name) {
        return songEntry.artist.name;
      }
      return catalogArtist || "Unknown Artist";
    })();

    const enrichedSong: PlaylistSong = {
      song_id: String(songEntry?.song_id ?? catalogSong?.song_id ?? songIdCandidate ?? ""),
      title: songEntry?.title || catalogSong?.title || "Unknown Song",
      image_url: songEntry?.image_url || catalogSong?.image_url || "",
      artist: artistName,
      duration: songEntry?.duration ?? catalogSong?.duration ?? 0,
      audio_url: songEntry?.audio_url || catalogSong?.audio_url || "",
    };

    console.log("Enriched:", enrichedSong.title, "Artist:", enrichedSong.artist, "Duration:", enrichedSong.duration);
    return enrichedSong;
  };

  const loadPlaylist = async () => {
    if (!user?.email) return;
    if (Object.keys(songsMap).length === 0) {
      console.log("Songs catalog not loaded yet, waiting...");
      return;
    }

    try {
      setLoading(true);
      console.log("Loading playlist ID:", id);
      
      const response = await fetch(`${API_URL}/users/${encodeURIComponent(user.email)}/playlists`);
      if (response.ok) {
        const playlists = await response.json();
        console.log("All playlists:", playlists);
        
        const found = playlists.find((p: Playlist) => p.playlist_id === parseInt(id));
        if (found) {
          console.log("Found playlist:", found.name, "with", found.songs?.length || 0, "songs");
          console.log("Raw songs data:", found.songs);
          
          // Map songs with catalog data
          const enrichedSongs = Array.isArray(found.songs)
            ? found.songs.map((song: any) => enrichSongWithCatalog(song))
            : [];
          
          console.log("Final enriched songs:", enrichedSongs);
          
          setPlaylist({
            ...found,
            songs: enrichedSongs,
          });
          setEditName(found.name);
        } else {
          console.log("Playlist not found with ID:", id);
        }
      }
    } catch (error) {
      console.error("Error loading playlist:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePlaylistName = async () => {
    if (!editName.trim() || !user?.email || !playlist) return;

    try {
      const response = await fetch(
        `${API_URL}/users/${encodeURIComponent(user.email)}/playlists/${playlist.playlist_id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: editName }),
        }
      );

      if (response.ok) {
        setPlaylist({ ...playlist, name: editName });
        setEditMode(false);
        Alert.alert("Success", "Playlist name updated!");
      }
    } catch (error) {
      console.error("Error updating playlist:", error);
      Alert.alert("Error", "Failed to update playlist name");
    }
  };

  const handleRemoveSong = async (songId: string) => {
    if (!user?.email || !playlist) return;

    Alert.alert("Remove Song", "Remove this song from the playlist?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          try {
            const response = await fetch(
              `${API_URL}/users/${encodeURIComponent(user.email)}/playlists/${playlist.playlist_id}/songs/${songId}`,
              { method: "DELETE" }
            );

            if (response.ok) {
              loadPlaylist();
            }
          } catch (error) {
            console.error("Error removing song:", error);
            Alert.alert("Error", "Failed to remove song");
          }
        },
      },
    ]);
  };

  const handleDeletePlaylist = async () => {
    if (!user?.email || !playlist) return;

    Alert.alert(
      "Delete Playlist",
      "Are you sure? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const response = await fetch(
                `${API_URL}/users/${encodeURIComponent(user.email)}/playlists/${playlist.playlist_id}`,
                { method: "DELETE" }
              );

              if (response.ok) {
                Alert.alert("Success", "Playlist deleted!");
                router.back();
              }
            } catch (error) {
              console.error("Error deleting playlist:", error);
              Alert.alert("Error", "Failed to delete playlist");
            }
          },
        },
      ]
    );
  };

  const handlePlayAll = async () => {
    if (!playlist || playlist.songs.length === 0) return;
    
    // Convert PlaylistSong to Song type for AudioContext
    const songs: Song[] = playlist.songs.map((song) => ({
      _id: song.song_id,
      song_id: typeof song.song_id === 'string' ? parseInt(song.song_id) : song.song_id,
      title: song.title,
      image_url: song.image_url,
      artist: typeof song.artist === "string" 
        ? { artist_id: 0, name: song.artist } 
        : song.artist,
      duration: song.duration,
      audio_url: song.audio_url,
      album: { album_id: 0, title: "", release_date: "" },
      lyric: [],
    }));

    // Play first song with the entire playlist
    await audio.playSong(songs[0], 0, songs);
  };

  const renderSongItem = ({ item, index }: { item: PlaylistSong; index: number }) => {
    const imageUri = item.image_url && item.image_url.trim() !== "" ? item.image_url : null;
    
    // Format duration properly
    const minutes = Math.floor((item.duration || 0) / 60);
    const seconds = Math.floor((item.duration || 0) % 60);
    const formattedDuration = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    
    // Convert to Song type for audio context
    const songForAudio: Song = {
      _id: item.song_id,
      song_id: typeof item.song_id === 'string' ? parseInt(item.song_id) : item.song_id,
      title: item.title || "Unknown Song",
      image_url: item.image_url,
      artist: typeof item.artist === "string" 
        ? { artist_id: 0, name: item.artist } 
        : { artist_id: 0, name: item.artist || "Unknown Artist" },
      duration: item.duration || 0,
      audio_url: item.audio_url,
      album: { album_id: 0, title: "", release_date: "" },
      lyric: [],
    };

    // Check if this song is currently playing
    const isCurrentSong = audio.currentSong?.song_id === songForAudio.song_id;
    
    return (
      <TouchableOpacity 
        style={[
          styles.songItem,
          isCurrentSong && styles.selectedSongItem
        ]}
        onPress={async () => {
          try {
            // Convert all playlist songs to Song type
            const allSongs: Song[] = playlist!.songs.map((song) => ({
              _id: song.song_id,
              song_id: typeof song.song_id === 'string' ? parseInt(song.song_id) : song.song_id,
              title: song.title,
              image_url: song.image_url,
              artist: typeof song.artist === "string" 
                ? { artist_id: 0, name: song.artist } 
                : { artist_id: 0, name: song.artist },
              duration: song.duration,
              audio_url: song.audio_url,
              album: { album_id: 0, title: "", release_date: "" },
              lyric: [],
            }));
            await audio.playSong(songForAudio, index, allSongs);
          } catch (e) {
            console.error("Failed to play song from playlist", e);
          }
        }}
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
            {item.title || "Unknown Song"}
          </Text>
          <Text style={styles.songArtist} numberOfLines={1}>
            {item.artist || "Unknown Artist"}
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
            handleRemoveSong(item.song_id);
          }}
        >
          <Ionicons name="remove-circle-outline" size={24} color="#888" />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1DB954" />
        </View>
      </SafeAreaView>
    );
  }

  if (!playlist) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Playlist not found</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backIcon} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={28} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.moreIcon} onPress={handleDeletePlaylist}>
          <Ionicons name="trash-outline" size={24} color="#ff4444" />
        </TouchableOpacity>
      </View>

      {/* Playlist Header */}
      <View style={styles.playlistHeader}>
        <View style={styles.playlistIconContainer}>
          <View style={styles.playlistIconBg}>
            <Ionicons name="musical-notes" size={70} color="#1DB954" />
          </View>
        </View>
        {editMode ? (
          <View style={styles.editContainer}>
            <TextInput
              style={styles.editInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Playlist name"
              placeholderTextColor="#888"
              autoFocus
            />
            <View style={styles.editButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setEditMode(false);
                  setEditName(playlist.name);
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleUpdatePlaylistName}>
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity 
            style={styles.playlistNameContainer}
            onPress={() => setEditMode(true)}
          >
            <Text style={styles.playlistName}>{playlist.name}</Text>
            <Ionicons name="create-outline" size={24} color="#1DB954" style={styles.editIcon} />
          </TouchableOpacity>
        )}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Ionicons name="musical-note" size={20} color="#1DB954" />
            <Text style={styles.statText}>
              {playlist.songs.length} song{playlist.songs.length !== 1 ? "s" : ""}
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Ionicons name="time-outline" size={20} color="#1DB954" />
            <Text style={styles.statText}>
              {Math.floor(playlist.songs.reduce((acc, song) => acc + (song.duration || 0), 0) / 60)} min
            </Text>
          </View>
        </View>

        {/* Play Button */}
        {playlist.songs.length > 0 && (
          <TouchableOpacity 
            style={styles.playButton}
            onPress={() => handlePlayAll()}
          >
            <Ionicons name="play" size={28} color="#fff" />
            <Text style={styles.playButtonText}>Play All</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Songs List */}
      <View style={styles.songsSection}>
        <View style={styles.songsSectionHeader}>
          <Text style={styles.songsSectionTitle}>Songs</Text>
          <Text style={styles.songsSectionCount}>{playlist.songs.length}</Text>
        </View>
        <FlatList
          data={playlist.songs}
          renderItem={({ item, index }) => renderSongItem({ item, index })}
          keyExtractor={(item) => item.song_id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyListContainer}>
              <Ionicons name="musical-note-outline" size={60} color="#444" />
              <Text style={styles.emptyListText}>No songs in this playlist</Text>
            </View>
          }
        />
      </View>

      <View style={{ position: "absolute", bottom: 0, left: 0, right: 0 }}>
        <NowPlayingBar />
        <TabBar />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  backIcon: {
    padding: 4,
  },
  moreIcon: {
    padding: 4,
  },
  playlistHeader: {
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 24,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  playlistIconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 10,
  },
  playlistIconBg: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(29, 185, 84, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#1DB954",
  },
  playlistNameContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
  },
  playlistName: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
  },
  editIcon: {
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
    paddingTop: 16,
    gap: 16,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statDivider: {
    width: 1,
    height: 20,
    backgroundColor: "#333",
  },
  statText: {
    fontSize: 16,
    color: "#b3b3b3",
    fontWeight: "500",
  },
  playButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1DB954",
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 30,
    marginTop: 24,
    gap: 12,
    alignSelf: "center",
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  playButtonText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
  },
  editContainer: {
    width: "100%",
    marginBottom: 12,
  },
  editInput: {
    backgroundColor: "#282828",
    borderRadius: 8,
    padding: 12,
    fontSize: 18,
    color: "#fff",
    marginBottom: 12,
    textAlign: "center",
  },
  editButtons: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
  },
  cancelButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#282828",
  },
  cancelButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
  },
  saveButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#1DB954",
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  listContent: {
    paddingHorizontal: 0,
    paddingBottom: 100,
  },
  songsSection: {
    flex: 1,
    paddingTop: 12,
  },
  songsSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#282828",
  },
  songsSectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  songsSectionCount: {
    fontSize: 16,
    color: "#888",
    fontWeight: "600",
  },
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    fontSize: 18,
    color: "#888",
    marginBottom: 20,
  },
  backButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: "#1DB954",
    borderRadius: 24,
  },
  backButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  emptyListContainer: {
    alignItems: "center",
    paddingTop: 40,
  },
  emptyListText: {
    fontSize: 16,
    color: "#888",
    marginTop: 12,
  },
});
