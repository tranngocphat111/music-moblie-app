import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Easing,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { API_URL } from "@/constants/Api";
import { useAuth } from "@/contexts/AuthContext";
import { useAudio } from "@/contexts/AudioContext";
import { useSongsCatalog } from "@/contexts/SongsCatalogContext";
import type { Song } from "@/types";
import TabBar from "@/components/home/TabBar";
import NowPlayingBar from "@/components/home/NowPlayingBar";
import PlaylistHeader from "@/components/playlists/PlaylistHeader";
import PlaylistSongItem from "@/components/playlists/PlaylistSongItem";
import SongsSectionHeader, { EmptySongsList } from "@/components/playlists/SongsSectionHeader";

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
  
  // Animation values for buttons and UI elements
  const backButtonOpacity = useRef(new Animated.Value(0)).current;
  const backButtonScale = useRef(new Animated.Value(0.8)).current;
  const deleteButtonOpacity = useRef(new Animated.Value(0)).current;
  const deleteButtonScale = useRef(new Animated.Value(0.8)).current;
  const loadingRotation = useRef(new Animated.Value(0)).current;
  const loadingOpacity = useRef(new Animated.Value(0)).current;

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

  // Animated rotation for loading spinner
  const spin = loadingRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // Animate buttons on mount
  useEffect(() => {
    Animated.parallel([
      Animated.timing(backButtonOpacity, {
        toValue: 1,
        duration: 600,
        delay: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(backButtonScale, {
        toValue: 1,
        delay: 200,
        tension: 80,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(deleteButtonOpacity, {
        toValue: 1,
        duration: 600,
        delay: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(deleteButtonScale, {
        toValue: 1,
        delay: 300,
        tension: 80,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Loading spinner animation
  useEffect(() => {
    if (loading) {
      loadingOpacity.setValue(0);
      Animated.timing(loadingOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();

      Animated.loop(
        Animated.timing(loadingRotation, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    } else {
      Animated.timing(loadingOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
      loadingRotation.setValue(0);
    }
  }, [loading]);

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

  const handleSongPress = async (song: PlaylistSong, index: number) => {
    try {
      // Convert all playlist songs to Song type with lyrics
      const allSongs: Song[] = playlist!.songs.map((s) => {
        const catalog = songsMap[String(s.song_id)];
        return {
          _id: s.song_id,
          song_id: typeof s.song_id === 'string' ? parseInt(s.song_id) : s.song_id,
          title: s.title,
          image_url: s.image_url,
          artist: typeof s.artist === "string" 
            ? { artist_id: 0, name: s.artist } 
            : { artist_id: 0, name: s.artist },
          duration: s.duration,
          audio_url: s.audio_url,
          album: { album_id: 0, title: "", release_date: "" },
          lyric: catalog?.lyric || [],
        };
      });
      
      await audio.playSong(allSongs[index], index, allSongs);
    } catch (e) {
      console.error("Failed to play song from playlist", e);
    }
  };

  const renderSongItem = (song: PlaylistSong, index: number) => {
    const catalogSong = songsMap[String(song.song_id)];
    const songForAudio: Song = {
      _id: song.song_id,
      song_id: typeof song.song_id === 'string' ? parseInt(song.song_id) : song.song_id,
      title: song.title || "Unknown Song",
      image_url: song.image_url,
      artist: typeof song.artist === "string" 
        ? { artist_id: 0, name: song.artist } 
        : { artist_id: 0, name: song.artist || "Unknown Artist" },
      duration: song.duration || 0,
      audio_url: song.audio_url,
      album: { album_id: 0, title: "", release_date: "" },
      lyric: catalogSong?.lyric || [],
    };

    const isCurrentSong = audio.currentSong?.song_id === songForAudio.song_id;
    
    return (
      <PlaylistSongItem
        key={`song-${song.song_id}-${index}`}
        song={song}
        index={index}
        isCurrentSong={isCurrentSong}
        onPress={() => handleSongPress(song, index)}
        onRemove={handleRemoveSong}
      />
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={['#1a1a1a', '#121212', '#0a0a0a']}
          style={styles.loadingContainer}
        >
          <Animated.View
            style={{
              opacity: loadingOpacity,
              transform: [{ rotate: spin }],
            }}
          >
            <View style={styles.loadingSpinner}>
              <Ionicons name="disc" size={60} color="#1DB954" />
            </View>
          </Animated.View>
          <Animated.Text 
            style={[
              styles.loadingText,
              { opacity: loadingOpacity }
            ]}
          >
            Loading playlist...
          </Animated.Text>
        </LinearGradient>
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
        {/* Back Button - Animated */}
        <Animated.View
          style={{
            position: 'absolute',
            top: 16,
            left: 16,
            zIndex: 10,
            opacity: backButtonOpacity,
            transform: [{ scale: backButtonScale }],
          }}
        >
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['rgba(0,0,0,0.8)', 'rgba(0,0,0,0.6)']}
              style={styles.buttonGradient}
            >
              <Ionicons name="chevron-back" size={24} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* Delete Button - Animated */}
        <Animated.View
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            zIndex: 10,
            opacity: deleteButtonOpacity,
            transform: [{ scale: deleteButtonScale }],
          }}
        >
          <TouchableOpacity 
            style={styles.deleteButton} 
            onPress={handleDeletePlaylist}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['rgba(255,68,68,0.2)', 'rgba(255,68,68,0.1)']}
              style={styles.buttonGradient}
            >
              <Ionicons name="trash-outline" size={24} color="#ff4444" />
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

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
          <PlaylistHeader
            playlistName={playlist.name}
            songCount={playlist.songs.length}
            totalDuration={playlist.songs.reduce((acc, song) => acc + (song.duration || 0), 0)}
            editMode={editMode}
            editName={editName}
            headerTranslateY={headerTranslateY}
            headerScale={headerScale}
            contentOpacity={contentOpacity}
            playButtonScale={playButtonScale}
            onEditNameChange={setEditName}
            onEditModeToggle={(enabled) => {
              setEditMode(enabled);
              if (!enabled) setEditName(playlist.name);
            }}
            onSavePlaylistName={handleUpdatePlaylistName}
            onPlayAll={handlePlayAll}
            onAnimatePlayButton={animatePlayButton}
          />

          {/* Songs Section */}
          <View style={styles.songsSection}>
            <SongsSectionHeader songCount={playlist.songs.length} />

            {playlist.songs.length === 0 ? (
              <EmptySongsList />
            ) : (
              playlist.songs.map((item, index) => renderSongItem(item, index))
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
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  deleteButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: "#ff4444",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonGradient: {
    width: '100%',
    height: '100%',
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  songsSection: {
    flex: 1,
    paddingTop: 12,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingSpinner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(29, 185, 84, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 10,
  },
  loadingText: {
    fontSize: 16,
    color: "#b3b3b3",
    fontWeight: "600",
    marginTop: 8,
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
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  goBackButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
