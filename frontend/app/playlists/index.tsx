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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { API_URL } from "@/constants/Api";
import TabBar from "@/components/home/TabBar";
import NowPlayingBar from "@/components/home/NowPlayingBar";
import { useAuth } from "@/contexts/AuthContext";
import { useAudio } from "@/contexts/AudioContext";
import { useSongsCatalog } from "@/contexts/SongsCatalogContext";
import type { Song } from "@/types";

interface Playlist {
  playlist_id: number;
  name: string;
  description?: string;
  image_url?: string;
  created_at: Date;
  songs: any[];
}

interface FavoriteSong {
  song_id: string;
  title: string;
  image_url: string;
  artist: string;
  duration: number;
  audio_url: string;
}

export default function PlaylistsScreen() {
  const [activeTab, setActiveTab] = useState<"playlists" | "favorites">("playlists");
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [favorites, setFavorites] = useState<FavoriteSong[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const audio = useAudio();
  const { songsMap } = useSongsCatalog(); // Use shared catalog context

  useEffect(() => {
    if (user?.email && Object.keys(songsMap).length > 0) {
      loadData();
    }
  }, [user?.email, activeTab, songsMap]);

  const loadData = async () => {
    if (!user?.email) return;

    try {
      setLoading(true);
      if (activeTab === "playlists") {
        const response = await fetch(`${API_URL}/users/${encodeURIComponent(user.email)}/playlists`);
        if (response.ok) {
          const data = await response.json();
          console.log("Raw playlists data:", data);
          const rawPlaylists = Array.isArray(data) ? data : [];
          
          // Map playlists with song catalog data
          const mappedPlaylists = rawPlaylists.map((playlist) => {
            console.log("Processing playlist:", playlist.name, "Songs:", playlist.songs);
            const enrichedSongs = Array.isArray(playlist.songs)
              ? playlist.songs.map((song: any) => {
                  const songId = String(song.song_id ?? song.songId ?? "");
                  const catalogSong = songsMap[songId];
                  
                  console.log("Song mapping - ID:", songId, "Catalog found:", !!catalogSong, "Original image:", song.image_url, "Catalog image:", catalogSong?.image_url);
                  
                  return {
                    ...song,
                    song_id: song.song_id ?? catalogSong?.song_id ?? songId,
                    title: song.title || catalogSong?.title || "Unknown Song",
                    image_url: song.image_url || catalogSong?.image_url || "",
                    artist: song.artist || catalogSong?.artist?.name || catalogSong?.artist || "Unknown Artist",
                    duration: song.duration ?? catalogSong?.duration ?? 0,
                    audio_url: song.audio_url || catalogSong?.audio_url || "",
                  };
                })
              : [];
            
            return {
              ...playlist,
              songs: enrichedSongs,
            };
          });
          
          console.log("Mapped playlists:", mappedPlaylists);
          setPlaylists(mappedPlaylists);
        }
      } else {
        const response = await fetch(`${API_URL}/users/${encodeURIComponent(user.email)}/favorites`);
        if (response.ok) {
          const data = await response.json();
          console.log("Raw favorites data:", data);
          const rawFavorites = Array.isArray(data) ? data : [];
          
          // Map favorites with song catalog data
          const mappedFavorites = rawFavorites.map((fav: any) => {
            const songId = String(fav.song_id ?? fav.songId ?? "");
            const catalogSong = songsMap[songId];
            
            console.log("Favorite mapping - ID:", songId, "Catalog found:", !!catalogSong, "Original image:", fav.image_url, "Catalog image:", catalogSong?.image_url);
            
            return {
              ...fav,
              song_id: String(fav.song_id ?? catalogSong?.song_id ?? songId),
              title: fav.title || catalogSong?.title || "Unknown Song",
              image_url: fav.image_url || catalogSong?.image_url || "",
              artist: fav.artist || catalogSong?.artist?.name || catalogSong?.artist || "Unknown Artist",
              duration: fav.duration ?? catalogSong?.duration ?? 0,
              audio_url: fav.audio_url || catalogSong?.audio_url || "",
            };
          });
          
          console.log("Mapped favorites:", mappedFavorites);
          setFavorites(mappedFavorites);
        }
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePlaylist = async (playlistId: number) => {
    Alert.alert(
      "Delete Playlist",
      "Are you sure you want to delete this playlist?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const response = await fetch(
                `${API_URL}/users/${encodeURIComponent(user!.email)}/playlists/${playlistId}`,
                { method: "DELETE" }
              );
              if (response.ok) {
                loadData();
                Alert.alert("Success", "Playlist deleted!");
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

  const handleRemoveFavorite = async (songId: string) => {
    try {
      const response = await fetch(
        `${API_URL}/users/${encodeURIComponent(user!.email)}/favorites/${songId}`,
        { method: "DELETE" }
      );
      if (response.ok) {
        loadData();
      }
    } catch (error) {
      console.error("Error removing favorite:", error);
      Alert.alert("Error", "Failed to remove from favorites");
    }
  };

  const renderPlaylistItem = ({ item }: { item: Playlist }) => {
    // Get cover image from first song or use placeholder
    const firstSong = item.songs && item.songs.length > 0 ? item.songs[0] : null;
    const coverImage = firstSong?.image_url && firstSong.image_url.trim() !== "" 
      ? firstSong.image_url 
      : null;
    
    // Get unique artists
    const artists = [...new Set(item.songs.map(s => s.artist || "Unknown Artist"))];
    const artistText = artists.length > 3 
      ? `${artists.slice(0, 3).join(", ")}...` 
      : artists.join(", ");
    
    return (
      <TouchableOpacity
        style={styles.playlistCard}
        onPress={() => router.push(`/playlists/${item.playlist_id}` as any)}
      >
        <View style={styles.bookContainer}>
          {/* Book spine shadow effect */}
          <View style={styles.bookSpine} />
          <View style={styles.bookCover}>
            {coverImage ? (
              <View style={styles.imageWrapper}>
                <Image
                  source={{ uri: coverImage }}
                  style={styles.playlistImage}
                />
                {/* Overlay gradient for book effect */}
                <View style={styles.bookOverlay} />
              </View>
            ) : (
              <View style={[styles.playlistImage, styles.playlistPlaceholder]}>
                <Ionicons name="musical-notes" size={30} color="#1DB954" />
              </View>
            )}
          </View>
        </View>
        <View style={styles.playlistInfo}>
          <Text style={styles.playlistName} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.playlistArtists} numberOfLines={1}>
            {artistText || "No artists"}
          </Text>
          <Text style={styles.playlistCount}>
            {item.songs.length} song{item.songs.length !== 1 ? "s" : ""}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={(e) => {
            e.stopPropagation();
            handleDeletePlaylist(item.playlist_id);
          }}
        >
          <Ionicons name="trash-outline" size={20} color="#ff4444" />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const renderFavoriteItem = ({ item, index }: { item: FavoriteSong; index: number }) => {
    const imageUri = item.image_url && item.image_url.trim() !== "" ? item.image_url : null;
    
    // Get lyric from catalog
    const catalogSong = songsMap[String(item.song_id)];
    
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
      lyric: catalogSong?.lyric || [],
    };

    // Check if this song is currently playing
    const isCurrentSong = audio.currentSong?.song_id === songForAudio.song_id;
    
    return (
      <TouchableOpacity 
        style={[styles.favoriteItem, isCurrentSong && styles.selectedFavoriteItem]}
        onPress={async () => {
          try {
            // Convert all favorites to Song type with lyrics
            const allSongs: Song[] = favorites.map((song) => {
              const catalog = songsMap[String(song.song_id)];
              return {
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
                lyric: catalog?.lyric || [],
              };
            });
            await audio.playSong(songForAudio, index, allSongs);
          } catch (e) {
            console.error("Failed to play song from favorites", e);
          }
        }}
      >
        {imageUri ? (
          <Image 
            source={{ uri: imageUri }} 
            style={styles.favoriteImage}
          />
        ) : (
          <View style={[styles.favoriteImage, styles.favoritePlaceholder]}>
            <Ionicons name="musical-note" size={24} color="#1DB954" />
          </View>
        )}
        <View style={styles.favoriteInfo}>
          <Text style={styles.favoriteTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.favoriteArtist} numberOfLines={1}>
            {item.artist}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.favoriteHeart}
          onPress={(e) => {
            e.stopPropagation();
            handleRemoveFavorite(item.song_id);
          }}
        >
          <Ionicons name="heart" size={24} color="#1DB954" />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Your Library</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "playlists" && styles.activeTab]}
          onPress={() => setActiveTab("playlists")}
        >
          <Text style={[styles.tabText, activeTab === "playlists" && styles.activeTabText]}>
            Playlists
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "favorites" && styles.activeTab]}
          onPress={() => setActiveTab("favorites")}
        >
          <Text style={[styles.tabText, activeTab === "favorites" && styles.activeTabText]}>
            Favorites
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1DB954" />
        </View>
      ) : activeTab === "playlists" ? (
        <FlatList
          data={playlists}
          renderItem={renderPlaylistItem}
          keyExtractor={(item) => item.playlist_id.toString()}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="musical-notes-outline" size={80} color="#444" />
              <Text style={styles.emptyText}>No playlists yet</Text>
              <Text style={styles.emptySubtext}>
                Create your first playlist by adding songs!
              </Text>
            </View>
          }
        />
      ) : (
        <FlatList
          data={favorites}
          renderItem={({ item, index }) => renderFavoriteItem({ item, index })}
          keyExtractor={(item) => item.song_id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="heart-outline" size={80} color="#444" />
              <Text style={styles.emptyText}>No favorites yet</Text>
              <Text style={styles.emptySubtext}>
                Add songs to your favorites to see them here!
              </Text>
            </View>
          }
        />
      )}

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
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#282828",
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
  },
  tabContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 12,
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#282828",
  },
  activeTab: {
    backgroundColor: "#1DB954",
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#888",
  },
  activeTabText: {
    color: "#fff",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
    flexGrow: 1,
  },
  playlistCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  bookContainer: {
    position: "relative",
    marginRight: 12,
  },
  bookSpine: {
    position: "absolute",
    left: -4,
    top: 4,
    bottom: 4,
    width: 4,
    backgroundColor: "#0a0a0a",
    borderRadius: 2,
    shadowColor: "#000",
    shadowOffset: { width: -2, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 3,
    elevation: 5,
  },
  bookCover: {
    position: "relative",
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  imageWrapper: {
    position: "relative",
    width: 60,
    height: 60,
  },
  playlistImage: {
    width: 60,
    height: 60,
    borderRadius: 4,
    backgroundColor: "#282828",
  },
  playlistPlaceholder: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
  },
  bookOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 4,
    borderLeftWidth: 2,
    borderLeftColor: "rgba(255, 255, 255, 0.1)",
    borderRightWidth: 1,
    borderRightColor: "rgba(0, 0, 0, 0.3)",
    pointerEvents: "none",
  },
  playlistInfo: {
    flex: 1,
    marginLeft: 12,
  },
  playlistName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 4,
  },
  playlistArtists: {
    fontSize: 12,
    color: "#b3b3b3",
    marginBottom: 2,
  },
  playlistCount: {
    fontSize: 13,
    color: "#888",
  },
  deleteButton: {
    padding: 8,
  },
  favoriteItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#282828",
  },
  selectedFavoriteItem: {
    backgroundColor: "rgba(29, 185, 84, 0.15)",
    borderLeftWidth: 3,
    borderLeftColor: "#1DB954",
  },
  favoriteImage: {
    width: 50,
    height: 50,
    borderRadius: 6,
    backgroundColor: "#282828",
  },
  favoritePlaceholder: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
  },
  favoriteInfo: {
    flex: 1,
    marginLeft: 12,
  },
  favoriteTitle: {
    fontSize: 15,
    fontWeight: "500",
    color: "#fff",
    marginBottom: 4,
  },
  favoriteArtist: {
    fontSize: 13,
    color: "#888",
  },
  favoriteHeart: {
    padding: 8,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: "600",
    color: "#fff",
    marginTop: 20,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#888",
    marginTop: 8,
    textAlign: "center",
  },
});
