import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  TextInput,
  Animated,
  ScrollView,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { API_URL } from "@/constants/Api";
import { useAuth } from "@/contexts/AuthContext";
import { useAudio } from "@/contexts/AudioContext";
import { useSongsCatalog } from "@/contexts/SongsCatalogContext";
import type { Song } from "@/types";
import TabBar from "@/components/home/TabBar";
import NowPlayingBar from "@/components/home/NowPlayingBar";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const HEADER_HEIGHT = SCREEN_HEIGHT * 0.35;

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
  
  const scrollY = useRef(new Animated.Value(0)).current;
  const playButtonScale = useRef(new Animated.Value(1)).current;

  // Parallax effect for header
  const headerTranslateY = scrollY.interpolate({
    inputRange: [0, HEADER_HEIGHT],
    outputRange: [0, -HEADER_HEIGHT * 0.5],
    extrapolate: "clamp",
  });

  const headerScale = scrollY.interpolate({
    inputRange: [-100, 0, HEADER_HEIGHT],
    outputRange: [1.2, 1, 0.8],
    extrapolate: "clamp",
  });

  const contentOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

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

  const animatePlayButton = () => {
    Animated.sequence([
      Animated.timing(playButtonScale, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(playButtonScale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePlayAll = async () => {
    if (!playlist || playlist.songs.length === 0) return;
    
    // Convert PlaylistSong to Song type for AudioContext with lyric from catalog
    const songs: Song[] = playlist.songs.map((song) => {
      const catalogSong = songsMap[String(song.song_id)];
      return {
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
        lyric: catalogSong?.lyric || [],
      };
    });

    // Play first song with the entire playlist
    await audio.playSong(songs[0], 0, songs);
  };

  const renderSongItem = ({ item, index }: { item: PlaylistSong; index: number }) => {
    const imageUri = item.image_url && item.image_url.trim() !== "" ? item.image_url : null;
    
    // Format duration properly
    const minutes = Math.floor((item.duration || 0) / 60);
    const seconds = Math.floor((item.duration || 0) % 60);
    const formattedDuration = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    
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
        style={[
          styles.songItem,
          isCurrentSong && styles.selectedSongItem
        ]}
        onPress={async () => {
          try {
            // Convert all playlist songs to Song type with lyrics
            const allSongs: Song[] = playlist!.songs.map((song) => {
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
          <TouchableOpacity style={styles.goBackButton} onPress={() => router.back()}>
            <Text style={styles.goBackButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.container}>
        {/* Back Button - Fixed position */}
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>

        {/* Delete Button - Fixed position */}
        <TouchableOpacity style={styles.deleteButton} onPress={handleDeletePlaylist}>
          <Ionicons name="trash-outline" size={24} color="#ff4444" />
        </TouchableOpacity>

        <Animated.ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 160 }}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true }
          )}
          scrollEventThrottle={16}
        >
          {/* Playlist Header with Parallax */}
          <Animated.View
            style={{
              transform: [
                { translateY: headerTranslateY },
                { scale: headerScale },
              ],
            }}
          >
            <View style={styles.playlistHeader}>
              <View style={styles.playlistIconContainer}>
                <View style={styles.playlistIconBg}>
                  <Ionicons name="musical-notes" size={50} color="#1DB954" />
                </View>
              </View>

              <Animated.View style={{ opacity: contentOpacity }}>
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
                  <View style={styles.playlistNameSection}>
                    <TouchableOpacity 
                      style={styles.playlistNameContainer}
                      onPress={() => setEditMode(true)}
                    >
                      <Text style={styles.playlistName}>{playlist.name}</Text>
                      <Ionicons name="create-outline" size={20} color="#1DB954" />
                    </TouchableOpacity>
                  </View>
                )}

                <View style={styles.statsContainer}>
                  <View style={styles.statItem}>
                    <Ionicons name="musical-note" size={16} color="#1DB954" />
                    <Text style={styles.statText}>
                      {playlist.songs.length} song{playlist.songs.length !== 1 ? "s" : ""}
                    </Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statItem}>
                    <Ionicons name="time-outline" size={16} color="#1DB954" />
                    <Text style={styles.statText}>
                      {Math.floor(playlist.songs.reduce((acc, song) => acc + (song.duration || 0), 0) / 60)} min
                    </Text>
                  </View>
                </View>

                {/* Play Button */}
                {playlist.songs.length > 0 && (
                  <Animated.View style={{ transform: [{ scale: playButtonScale }] }}>
                    <TouchableOpacity 
                      activeOpacity={0.8}
                      onPress={() => {
                        animatePlayButton();
                        handlePlayAll();
                      }}
                    >
                      <LinearGradient
                        colors={['#1DB954', '#1ed760', '#1DB954']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.playButton}
                      >
                        <Ionicons name="play" size={24} color="#fff" />
                        <Text style={styles.playButtonText}>Play All</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </Animated.View>
                )}
              </Animated.View>
            </View>
          </Animated.View>

          {/* Songs Section */}
          <View style={styles.songsSection}>
            <View style={styles.songsSectionHeader}>
              <Text style={styles.songsSectionTitle}>Songs</Text>
              <Text style={styles.songsSectionCount}>{playlist.songs.length}</Text>
            </View>

            {playlist.songs.length === 0 ? (
              <View style={styles.emptyListContainer}>
                <Ionicons name="musical-note-outline" size={60} color="#444" />
                <Text style={styles.emptyListText}>No songs in this playlist</Text>
              </View>
            ) : (
              playlist.songs.map((item, index) => (
                <React.Fragment key={`song-${item.song_id}-${index}`}>
                  {renderSongItem({ item, index })}
                </React.Fragment>
              ))
            )}
          </View>
        </Animated.ScrollView>

        <View style={{ position: "absolute", bottom: 0, left: 0, right: 0 }}>
          <NowPlayingBar />
          <TabBar />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  scrollView: {
    flex: 1,
  },
  backButton: {
    position: "absolute",
    top: 16,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  deleteButton: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  playlistHeader: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 24,
    minHeight: HEADER_HEIGHT,
    justifyContent: "center",
  },
  playlistIconContainer: {
    width: 110,
    height: 110,
    borderRadius: 55,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 10,
  },
  playlistIconBg: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(29, 185, 84, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#1DB954",
  },
  playlistNameSection: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  playlistNameContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  playlistName: {
    fontSize: 26,
    fontWeight: "800",
    color: "#fff",
    textAlign: "center",
    letterSpacing: 0.3,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 12,
    gap: 16,
    width: "100%",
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
    fontSize: 13,
    color: "#b3b3b3",
    fontWeight: "500",
  },
  playButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 30,
    marginTop: 20,
    gap: 10,
    alignSelf: "center",
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
    minWidth: 160,
  },
  playButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 0.5,
  },
  editContainer: {
    width: "100%",
    alignItems: "center",
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  editInput: {
    backgroundColor: "#282828",
    borderRadius: 12,
    padding: 14,
    fontSize: 20,
    color: "#fff",
    marginBottom: 16,
    textAlign: "center",
    fontWeight: "600",
    width: "100%",
    borderWidth: 2,
    borderColor: "#1DB954",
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
  goBackButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: "#1DB954",
    borderRadius: 24,
  },
  goBackButtonText: {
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
